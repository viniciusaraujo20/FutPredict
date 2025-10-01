import os
import argparse
import pandas as pd
from datetime import datetime, date
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from config import FOOTBALL_DATA_TOKEN, TIMEZONE, DEFAULT_COMPETITIONS
from football_data import FootballDataClient
from model import estimate_lambdas_from_standings_row, poisson_probs

def to_local(utc_iso: str, tz_name: str) -> str:
    # utcDate vem como ISO 8601 UTC. Converte para fuso local.
    dt = datetime.fromisoformat(utc_iso.replace("Z", "+00:00"))
    local = dt.astimezone(ZoneInfo(tz_name))
    return local.strftime("%Y-%m-%d %H:%M")

def build_standings_map(client: FootballDataClient, comp_code: str):
    """
    Retorna dict {teamId: row_com_home_away} das standings da competição.
    """
    data = client.standings(comp_code)
    # v4 costuma trazer "standings" como lista por tipo: TOTAL/HOME/AWAY
    # Vamos montar uma linha agregada por team com sub-blocos home/away.
    team_map = {}
    for table in data.get("standings", []):
        ttype = table.get("type")  # "TOTAL", "HOME", "AWAY"
        for r in table.get("table", []):
            team = r.get("team", {})
            tid = team.get("id")
            if not tid:
                continue
            if tid not in team_map:
                team_map[tid] = {"team": team, "home": {}, "away": {}}
            # Copiamos info relevante:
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
    return team_map

def suggest_combo(picks, top_n=5, min_conf=0.55):
    best = [p for p in picks if p["Confiança"] >= min_conf and p["Pick"] != "Sem valor claro"]
    best = sorted(best, key=lambda x: x["Confiança"], reverse=True)[:top_n]
    # odd "justa" aproximada: 1/prob
    combo = 1.0
    for p in best:
        combo *= (1.0 / max(p["Confiança"], 1e-6))
    return best, combo

def main():
    load_dotenv()
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", help="Data (YYYY-MM-DD). Padrão: hoje no fuso local.", default=None)
    parser.add_argument("--competitions", nargs="*", help="Lista de códigos (ex.: BSA PL PD SA BL1)", default=None)
    args = parser.parse_args()

    token = FOOTBALL_DATA_TOKEN
    tz = TIMEZONE
    if not token:
        raise SystemExit("FOOTBALL_DATA_TOKEN ausente. Preencha seu .env")

    comps = args.competitions or DEFAULT_COMPETITIONS
    # “Hoje” (mesma data em from/to)
    if args.date:
        date_str = args.date
    else:
        today = datetime.now(ZoneInfo(tz)).date()
        date_str = today.strftime("%Y-%m-%d")

    client = FootballDataClient(token)
    matches = client.matches_by_date(date_str, date_str, competitions=comps).get("matches", [])

    # Pré-carrega standings por competição para estimar lambdas
    standings_cache = {code: build_standings_map(client, code) for code in comps}

    rows = []
    picks = []
    for m in matches:
        comp = m.get("competition", {})
        comp_code = comp.get("code") or comp.get("id") or ""
        home = m.get("homeTeam", {})
        away = m.get("awayTeam", {})
        h_id, a_id = home.get("id"), away.get("id")

        # Alguns campos úteis
        h_name = home.get("name")
        a_name = away.get("name")
        h_crest = home.get("crest")  # v4
        a_crest = away.get("crest")
        utc_date = m.get("utcDate")
        status = m.get("status")

        # Estima lambdas a partir das standings (home vs away)
        home_row = standings_cache.get(comp_code, {}).get(h_id, {})
        away_row = standings_cache.get(comp_code, {}).get(a_id, {})
        lam_h, lam_a = 1.3, 1.1  # defaults
        if home_row and away_row:
            lam_h, lam_a = estimate_lambdas_from_standings_row(home_row, away_row)
        p1, px, p2, totals = poisson_probs(lam_h, lam_a)

        # Heurística de pick
        if p1 >= max(px, p2) and p1 > 0.50:
            pick = "1 (Casa)"; conf = float(p1)
        elif p2 >= max(px, p1) and p2 > 0.50:
            pick = "2 (Fora)"; conf = float(p2)
        elif totals["over_2.5"] > 0.55:
            pick = "Over 2.5"; conf = float(totals["over_2.5"])
        else:
            pick = "Sem valor claro"; conf = 0.0

        rows.append({
            "Liga": comp.get("name"),
            "Código": comp_code,
            "Jogo": f"{h_name} vs {a_name}",
            "Hora (local)": to_local(utc_date, tz) if utc_date else None,
            "Escudo Casa": h_crest,
            "Escudo Fora": a_crest,
            "Status": status,
            "λ(H)": round(lam_h, 2),
            "λ(A)": round(lam_a, 2),
            "P(1)": round(p1, 3),
            "P(X)": round(px, 3),
            "P(2)": round(p2, 3),
            "Over2.5": round(totals["over_2.5"], 3),
            "Under2.5": round(totals["under_2.5"], 3),
        })
        picks.append({
            "Liga": comp.get("name"),
            "Jogo": f"{h_name} vs {a_name}",
            "Hora (local)": to_local(utc_date, tz) if utc_date else None,
            "Pick": pick,
            "Confiança": round(conf, 3),
        })

    df = pd.DataFrame(rows).sort_values(by=["Liga", "Hora (local)", "Jogo"]) if rows else pd.DataFrame()
    best, combo = suggest_combo(picks)

    # Saída
    print("\n=== Jogos do dia ===")
    if not df.empty:
        print(df[["Liga","Jogo","Hora (local)","P(1)","P(X)","P(2)","Over2.5"]].to_string(index=False))
    else:
        print("Sem jogos encontrados para as competições selecionadas.")

    print("\n=== Sugestão de múltipla (heurística) ===")
    if best:
        for p in best:
            print(f"[{p['Liga']}] {p['Jogo']} @ {p['Hora (local)']} -> {p['Pick']} (conf {p['Confiança']:.2f})")
        print(f"Odd combinada (justa, sem margem): ~{combo:.2f}")
    else:
        print("Sem picks de alto valor.")

if __name__ == "__main__":
    main()
