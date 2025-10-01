# Agent Futebol (Football-Data.org)

Agent que responde “jogos de hoje” nas principais ligas (Brasileirão, Premier League, La Liga, Serie A, Bundesliga), mostrando:
- times, **escudos** (quando fornecidos pela API),
- horário do jogo no fuso **America/Sao_Paulo**,
- **probabilidades** (1X2) e **Over/Under** via Poisson (a partir de standings).

> Plano grátis do Football-Data.org: foco em competições topo; estatísticas avançadas in-play podem não estar disponíveis.

## Setup

1. Crie uma conta em https://www.football-data.org/ e gere seu **X-Auth-Token**.
2. Python 3.10+  
   ```bash
   pip install -r requirements.txt
   cp .env.example .env
   # edite .env e coloque seu token
