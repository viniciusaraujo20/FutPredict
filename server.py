# server.py
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

import os
import time
from zoneinfo import ZoneInfo

from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# ---- Config -----------------------------------------------------------------
from config import FOOTBALL_DATA_TOKEN, TIMEZONE, DEFAULT_COMPETITIONS
try:
    from config import USE_STANDINGS as CFG_USE_STANDINGS  # opcional
except Exception:
    CFG_USE_STANDINGS = None

from football_data import FootballDataClient, RateLimitError
from model import estimate_lambdas_from_standings_row, poisson_probs

load_dotenv()

TOKEN: str = FOOTBALL_DATA_TOKEN
TZ: str = TIMEZONE or "America/Sao_Paulo"
USE_STANDINGS: bool = (
    CFG_USE_STANDINGS
    if CFG_USE_STANDINGS is not None
    else (os.getenv("USE_STANDINGS", "true").lower() == "true")
)

# ---- FastAPI + CORS ---------------------------------------------------------
app = FastAPI(title="Agent Futebol — Football-Data.org")

ALLOWED_ORIGINS = [
    "http://195.88.87.243:5173",
    "http://195.88.87.243:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8080",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Cache simples em memória ----------------------------------------------
MATCH_CACHE: Dict[Tuple[str, str, str], Tuple[float, Any]] = {}
STAND_CACHE: Dict[str, Tuple[float, Any]] = {}

MATCH_TTL = 300.0   # 5 min
STAND_TTL = 900.0   # 15 min

def cache_get(store, key, ttl):
    v = store.get(key)
    if not v:
        return None
    ts, data = v
    if time.time() - ts > ttl:
        return None
    return data

def cache_set(store, key, data):
    store[key] = (time.time(), data)

# ---- Helpers ----------------------------------------------------------------
def to_local_str(utc_iso: str, tz_name: str) -> str:
    dt = datetime.fromisoformat(utc_iso.replace("Z", "+00:00"))
    local = dt.astimezone(ZoneInfo(tz_name))
    return local.strftime("%Y-%m-%d %H:%M")

def local_date(utc_iso: str, tz_name: str) -> str:
    dt = datetime.fromisoformat(utc_iso.replace("Z", "+00:00"))
    return dt.astimezone(ZoneInfo(tz_name)).strftime("%Y-%m-%d")

def _build_standings_map(client: FootballDataClient, comp_code: str) -> Dict[str, Any]:
    if not USE_STANDINGS:
        return {}
    ck = f"STAND:{comp_code}"
    cached = cache_get(STAND_CACHE, ck, STAND_TTL)
    if cached is not None:
        return cached

    data = client.standings(comp_code)
    team_map: Dict[str, Any] = {}
    for table in data.get("standings", []):
        ttype = table.get("type")  # TOTAL / HOME / AWAY
        for r in table.get("table", []):
            team = r.get("team", {}) or {}
            tid = team.get("id")
            if not tid:
                continue
            if tid not in team_map:
                team_map[tid] = {"team": team, "home": {}, "away": {}, "total": {}}
            entry = {
                "playedGames": r.get("playedGames"),
                "goalsFor": r.get("goalsFor"),
                "goalsAgainst": r.get("goalsAgainst"),
                "points": r.get("points"),
            }
            if ttype == "HOME":
                team_map[tid]["home"] = entry
            elif ttype == "AWAY":
                team_map[tid]["away"] = entry
            elif ttype == "TOTAL":
                team_map[tid]["total"] = entry

    cache_set(STAND_CACHE, ck, team_map)
    return team_map

# ---- Endpoint ---------------------------------------------------------------
@app.get("/jogos")
def jogos(
    request: Request,
    date: Optional[str] = Query(None),
    competitions: Optional[List[str]] = Query(None),
    debug: Optional[int] = 0,
):
    if not TOKEN:
        return {"error": "FOOTBALL_DATA_TOKEN ausente"}

    comps = competitions or DEFAULT_COMPETITIONS
    if date is None:
        date = datetime.now(ZoneInfo(TZ)).date().strftime("%Y-%m-%d")

    # Janela ampla (D-1 .. D+1) em UTC para não perder por fuso
    d = datetime.fromisoformat(date)
    date_from = (d - timedelta(days=1)).strftime("%Y-%m-%d")
    date_to   = (d + timedelta(days=1)).strftime("%Y-%m-%d")

    client = FootballDataClient(TOKEN)

    # Busca global /matches com todas as ligas
    comps_key = ",".join(sorted(comps))
    cache_key = (date_from, date_to, comps_key)
    matches_data = cache_get(MATCH_CACHE, cache_key, MATCH_TTL)

    rate_limited = False
    retry_after = None

    if matches_data is None:
        try:
            raw = client.matches_by_date(date_from, date_to, competitions=comps)
            matches_data = raw.get("matches", [])
            cache_set(MATCH_CACHE, cache_key, matches_data)
        except RateLimitError as e:
            rate_limited = True
            retry_after = e.retry_after
            matches_data = []
        except Exception:
            matches_data = []

    if rate_limited:
        return {
            "data": date,
            "competitions": comps,
            "jogos": [],
            "multipla": {"picks": [], "odd_justa_aprox": 1.0},
            "rate_limited": True,
            "retry_after": retry_after,
            "hint": "Limite ao consultar /matches (janela D-1..D+1).",
        }

    # Filtra para a data local exata
    filtered: List[Dict[str, Any]] = []
    for m in matches_data:
        utcDate = m.get("utcDate")
        if not utcDate:
            continue
        if local_date(utcDate, TZ) != date:
            continue
        filtered.append(m)

    # Carrega standings só das ligas que realmente apareceram (se habilitado)
    standings_cache: Dict[str, Any] = {}
    if USE_STANDINGS and filtered:
        seen = set()
        for m in filtered:
            comp_code = (m.get("competition") or {}).get("code") or ""
            if comp_code and comp_code not in seen:
                seen.add(comp_code)
                try:
                    standings_cache[comp_code] = _build_standings_map(client, comp_code)
                except Exception:
                    pass

    # Monta linhas usando Poisson
    rows: List[Dict[str, Any]] = []
    for m in filtered:
        comp = m.get("competition", {}) or {}
        comp_code = comp.get("code") or ""
        comp_name = comp.get("name") or ""

        home = m.get("homeTeam", {}) or {}
        away = m.get("awayTeam", {}) or {}
        h_id, a_id = home.get("id"), away.get("id")
        h_name, a_name = home.get("name"), away.get("name")
        h_crest, a_crest = home.get("crest"), away.get("crest")

        utc_date = m.get("utcDate")
        status = m.get("status")

        # default lambdas
        lam_h, lam_a = 1.3, 1.1

        if USE_STANDINGS and comp_code in standings_cache:
            home_row = standings_cache[comp_code].get(h_id, {}) or {}
            away_row = standings_cache[comp_code].get(a_id, {}) or {}

            # Fallback: se não vier HOME/AWAY, use TOTAL como proxy
            def fill_home_away_if_missing(row: dict) -> dict:
                if not row:
                    return row
                has_home = bool(row.get("home"))
                has_away = bool(row.get("away"))
                total = row.get("total") or {}
                if total and not has_home:
                    row["home"] = {
                        "playedGames": total.get("playedGames"),
                        "goalsFor": total.get("goalsFor"),
                        "goalsAgainst": total.get("goalsAgainst"),
                        "points": total.get("points"),
                    }
                if total and not has_away:
                    row["away"] = {
                        "playedGames": total.get("playedGames"),
                        "goalsFor": total.get("goalsFor"),
                        "goalsAgainst": total.get("goalsAgainst"),
                        "points": total.get("points"),
                    }
                return row

            home_row = fill_home_away_if_missing(home_row)
            away_row = fill_home_away_if_missing(away_row)

            try:
                lam_h, lam_a = estimate_lambdas_from_standings_row(home_row, away_row)
            except Exception:
                lam_h, lam_a = 1.3, 1.1

        # Probabilidades com fallback seguro
        try:
            p1, px, p2, totals = poisson_probs(lam_h, lam_a)
            totals = totals or {}
        except Exception:
            p1, px, p2 = 0.33, 0.34, 0.33
            totals = {"over_2.5": 0.50, "under_2.5": 0.50}

        over = float(totals.get("over_2.5", 0.0))
        under = float(totals.get("under_2.5", 0.0))

        # ---- SUGESTÕES (mais permissivas) --------------------------------
        cands: List[Tuple[str, float]] = []
        if p1 >= 0.50:         # antes 0.52
            cands.append(("1 (Casa)", p1))
        if p2 >= 0.50:
            cands.append(("2 (Fora)", p2))
        if over >= 0.55:       # antes 0.60
            cands.append(("Over 2.5", over))
        if under >= 0.55:
            cands.append(("Under 2.5", under))

        if cands:
            best_pick, best_prob = max(cands, key=lambda x: x[1])
        else:
            # fallback: escolhe o melhor de tudo para nunca ficar vazio
            fallback_map = {
                "1 (Casa)": p1,
                "X (Empate)": px,
                "2 (Fora)": p2,
                "Over 2.5": over,
                "Under 2.5": under,
            }
            best_pick, best_prob = max(fallback_map.items(), key=lambda x: x[1])

        rows.append({
            "Liga": comp_name,
            "Código": comp_code,
            "Jogo": f"{h_name} vs {a_name}",
            "HoraLocal": to_local_str(utc_date, TZ) if utc_date else None,
            "EscudoCasa": h_crest,
            "EscudoFora": a_crest,
            "Status": status,
            "LambdaH": round(lam_h, 2),
            "LambdaA": round(lam_a, 2),
            "P1": round(p1, 3),
            "PX": round(px, 3),
            "P2": round(p2, 3),
            "Over25": round(over, 3),
            "Under25": round(under, 3),
            "Pick": best_pick,
            "Confianca": round(best_prob, 3),
        })

    # ===================== MÚLTIPLAS =====================
    ordered = sorted(rows, key=lambda x: x["Confianca"], reverse=True)

    def monta_combo(picks: List[Dict[str, Any]]) -> Dict[str, Any]:
        odd = 1.0
        for r in picks:
            prob = max(float(r.get("Confianca") or 0.000001), 1e-6)
            odd *= (1.0 / prob)
        return {"picks": picks, "odd_justa_aprox": round(odd, 2)}

    cons  = [r for r in ordered if r["Confianca"] >= 0.60][:3]  # fortes
    equil = [r for r in ordered if r["Confianca"] >= 0.55][:5]  # meio termo
    ousa  = ordered[:8]                                         # top 8

    if not cons:  cons  = ordered[:3]
    if not equil: equil = ordered[:5]

    multiplas = [
        {"nome": "Conservadora", **monta_combo(cons)},
        {"nome": "Equilibrada",  **monta_combo(equil)},
        {"nome": "Ousada",       **monta_combo(ousa)},
    ]

    payload: Dict[str, Any] = {
        "data": date,
        "competitions": comps,
        "jogos": rows,
        "multipla": {"picks": multiplas[1]["picks"], "odd_justa_aprox": multiplas[1]["odd_justa_aprox"]},
        "multiplas": multiplas,
        "standings_partial": USE_STANDINGS and not bool(standings_cache),
    }

    if debug:
        payload["__debug__"] = {
            "date_from": date_from,
            "date_to": date_to,
            "requested_comps": comps_key,
            "matches_total_api": len(matches_data),
            "matches_after_local_filter": len(filtered),
            "use_standings": USE_STANDINGS,
        }

    return payload
