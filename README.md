# ⚽ FutPredict Pro

Aplicação de previsão de jogos de futebol utilizando **[Football-Data.org](https://www.football-data.org/)** como fonte de dados.  
Projeto dividido em duas partes:

- **Backend** → FastAPI (Python) que consulta a API do Football-Data e aplica modelos probabilísticos.
- **Frontend** → React + Vite + Tailwind para exibir os jogos do dia, estatísticas e múltiplas sugeridas.

---

## 🚀 Pré-requisitos

Antes de rodar o projeto, instale:

- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js 18+](https://nodejs.org/)
- [npm](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm) (vem com o Node)
- [Git](https://git-scm.com/)

---

## 📥 Clonar o repositório

```bash
git clone https://github.com/viniciusaraujo20/FutPredict.git
cd FutPredict
```

---

## ⚙️ Configuração do Backend

1. Crie um ambiente virtual (opcional, mas recomendado):

```bash
python3 -m venv venv
source venv/bin/activate   # Linux/macOS
venv\Scripts\activate      # Windows
```

2. Instale as dependências:

```bash
pip install -r requirements.txt
```

3. Crie um arquivo `.env` na raiz do projeto e configure:

```env
FOOTBALL_DATA_TOKEN=seu_token_aqui
TIMEZONE=America/Sao_Paulo
USE_STANDINGS=true
```

> 🔑 O token você consegue em [Football-Data.org → My API Token](https://www.football-data.org/client/register).

4. Suba o servidor backend:

```bash
uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```

O backend ficará disponível em:  
👉 `http://localhost:8000/jogos`

---

## 🎨 Configuração do Frontend

1. Entre na pasta do frontend:

```bash
cd agent-futebol-frontend
```

2. Instale as dependências:

```bash
npm install
```

3. Rode em modo desenvolvimento:

```bash
npm run dev
```

Por padrão vai subir em:  
👉 `http://localhost:5173`

4. Para **build de produção**:

```bash
npm run build
npm run preview
```

---

## 🖥️ Como usar

- Abra o frontend (`http://localhost:5173`)
- Informe o endereço do backend na caixa `API Base` (ex: `http://localhost:8000`)
- Selecione a data e ligas desejadas
- Veja os **jogos do dia**, probabilidades e múltiplas sugeridas

---

## 📂 Estrutura do projeto

```
FutPredict/
├── agent-futebol-frontend/     # Frontend (React + Vite)
├── config.py                   # Configurações do backend
├── football_data.py             # Cliente API Football-Data
├── model.py                     # Modelos probabilísticos (Poisson)
├── server.py                    # Backend FastAPI
├── requirements.txt             # Dependências Python
└── README.md
```

---

## 🛠️ Tecnologias

- **Backend**: FastAPI, Python, Uvicorn
- **Frontend**: React, Vite, Tailwind, Shadcn
- **API Externa**: [Football-Data.org](https://www.football-data.org/)

---

## 📝 TODO

- Melhorar diversidade de picks (não só "Under 2.5")
- Implementar histórico de resultados
- Criar página para estatísticas de times e jogadores

---

## 👨‍💻 Autor

- **Vinicius Araújo**  
  [github.com/viniciusaraujo20](https://github.com/viniciusaraujo20)
