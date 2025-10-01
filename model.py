import math
import numpy as np
from typing import Dict, Tuple

def poisson_probs(lambda_home: float, lambda_away: float, max_goals: int = 6):
    """
    Retorna: (P(Home), P(Draw), P(Away), dict_overs)
    """
    p = np.zeros((max_goals+1, max_goals+1))
    for i in range(max_goals+1):
        for j in range(max_goals+1):
            p[i, j] = (math.exp(-lambda_home) * (lambda_home**i) / math.factorial(i)) * \
                      (math.exp(-lambda_away) * (lambda_away**j) / math.factorial(j))
    p_home = np.tril(p, -1).sum()
    p_draw = np.trace(p)
    p_away = np.triu(p, 1).sum()

    totals = {}
    for line in [1.5, 2.5, 3.5]:
        over = 0.0
        for i in range(max_goals+1):
            for j in range(max_goals+1):
                if (i + j) > line:
                    over += p[i, j]
        totals[f"over_{line}"] = over
        totals[f"under_{line}"] = 1 - over

    return p_home, p_draw, p_away, totals

def clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))

def estimate_lambdas_from_standings_row(home_row: Dict, away_row: Dict) -> Tuple[float, float]:
    """
    Recebe duas linhas de standings (home team e away team) e estima lambdas.
    Espera chaves no formato v4:
      row["home"]["goalsFor"], row["home"]["goalsAgainst"], row["home"]["playedGames"]
      row["away"]["goalsFor"], row["away"]["goalsAgainst"], row["away"]["playedGames"]
    Fallbacks razoáveis se houver dados faltantes.
    """
    def avg(goals: int, played: int, default: float) -> float:
        if played and played > 0:
            return float(goals) / float(played)
        return default

    h_for   = avg(home_row.get("home", {}).get("goalsFor", 0),   home_row.get("home", {}).get("playedGames", 0),   1.3)
    h_again = avg(home_row.get("home", {}).get("goalsAgainst", 0), home_row.get("home", {}).get("playedGames", 0), 1.2)

    a_for   = avg(away_row.get("away", {}).get("goalsFor", 0),   away_row.get("away", {}).get("playedGames", 0),   1.1)
    a_again = avg(away_row.get("away", {}).get("goalsAgainst", 0), away_row.get("away", {}).get("playedGames", 0), 1.2)

    lam_h = (h_for + a_again) / 2.0
    lam_a = (a_for + h_again) / 2.0

    return clamp(lam_h, 0.3, 2.8), clamp(lam_a, 0.3, 2.8)
