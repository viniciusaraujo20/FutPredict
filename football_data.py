# football_data.py
from typing import Dict, Any, List, Optional
import requests

BASE = "https://api.football-data.org/v4"


class RateLimitError(Exception):
    """Erro específico para 429 do provider."""
    def __init__(self, retry_after: int | None = None):
        super().__init__("Rate limited")
        self.retry_after = retry_after


class FootballDataClient:
    def __init__(self, token: str):
        if not token:
            raise RuntimeError("Defina FOOTBALL_DATA_TOKEN no ambiente/.env")
        self.headers = {"X-Auth-Token": token}

    # -------------- internals --------------

    def _get(self, path: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """
        GET com tratamento de rate limit (429) e raise_for_status para demais erros.
        Retorna o JSON (dict).
        """
        url = f"{BASE}{path}"
        r = requests.get(url, headers=self.headers, params=params, timeout=20)
        if r.status_code == 429:
            # Football-Data costuma devolver Retry-After (segundos)
            retry_after = None
            try:
                retry_after = int(r.headers.get("Retry-After", "0")) or None
            except Exception:
                pass
            raise RateLimitError(retry_after)
        r.raise_for_status()
        return r.json()

    # -------------- endpoints usados pelo server --------------

    def matches_by_date_for_competition(
        self, code: str, date_from: str, date_to: str
    ) -> List[Dict[str, Any]]:
        """
        Partidas de uma competição (code ex.: PL, PD, SA, BL1, BSA) no intervalo informado.
        """
        data = self._get(
            f"/competitions/{code}/matches",
            {"dateFrom": date_from, "dateTo": date_to},
        )
        return data.get("matches", [])

    def matches_by_date(
        self, date_from: str, date_to: str, competitions: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Endpoint global /matches com filtro de datas e (opcional) lista de competições.
        Retorna o JSON completo do provider (contendo "matches": [...]).
        """
        params: Dict[str, Any] = {"dateFrom": date_from, "dateTo": date_to}
        if competitions:
            params["competitions"] = ",".join(competitions)
        return self._get("/matches", params)

    def standings(
        self, competition_code: str, season: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Standings (tabelas) por competição. Usado para estimar lambdas.
        """
        params: Dict[str, Any] = {}
        if season:
            params["season"] = season
        return self._get(f"/competitions/{competition_code}/standings", params)
