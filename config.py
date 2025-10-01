# config.py
from dotenv import load_dotenv
load_dotenv()  # garante leitura do .env mesmo que importado de qualquer lugar

import os

FOOTBALL_DATA_TOKEN = os.getenv("FOOTBALL_DATA_TOKEN", "")
TIMEZONE = os.getenv("TIMEZONE", "America/Sao_Paulo")

# Competitions codes (Football-Data v4)
# Referência comum:
#  - PL  = Premier League
#  - PD  = La Liga
#  - SA  = Serie A (Itália)
#  - BL1 = Bundesliga
#  - BSA = Brasileirão Série A
DEFAULT_COMPETITIONS = ["BSA", "PL", "PD", "SA", "BL1"]
