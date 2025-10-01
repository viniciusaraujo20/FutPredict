import React, { useEffect, useMemo, useState } from "react";

// ===== UI helpers (no external CSS needed; Tailwind expected) =====
const Badge = ({ children, className = "" }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 ${className}`}>{children}</span>
);

const Card = ({ children, className = "" }) => (
  <div className={`rounded-2xl shadow-md bg-white p-4 ${className}`}>{children}</div>
);

const ProbBar = ({ label, value }) => (
  <div className="w-full">
    <div className="flex justify-between text-xs mb-1"><span>{label}</span><span>{(value * 100).toFixed(0)}%</span></div>
    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
      <div className="h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: "#4b9ce2" }} />
    </div>
  </div>
);

// ===== Types =====
/** @typedef {import('./types').Jogo} Jogo */

// ===== Main Component =====
export default function App() {
  const [apiBase, setApiBase] = useState("http://localhost:8000");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [competitions, setCompetitions] = useState(["BSA", "PL", "PD", "SA", "BL1"]);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({ jogos: [], multipla: { picks: [], odd_justa_aprox: 0 }, competitions: [], data: "" });
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (competitions?.length) competitions.forEach(c => params.append("competitions", c));
    return `${apiBase.replace(/\/$/, "")}/jogos?${params.toString()}`;
  }, [apiBase, date, competitions]);

  useEffect(() => {
    const ctrl = new AbortController();
    const fetchData = async () => {
      try {
        setLoading(true); setError("");
        const res = await fetch(query, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setData(json);
      } catch (e) {
        if (e.name !== 'AbortError') setError(e.message || String(e));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    return () => ctrl.abort();
  }, [query]);

  const compOptions = [
    { code: "BSA", name: "Brasileirão" },
    { code: "PL",  name: "Premier League" },
    { code: "PD",  name: "La Liga" },
    { code: "SA",  name: "Serie A (Itália)" },
    { code: "BL1", name: "Bundesliga" },
  ];

  const toggleComp = (code) => {
    setCompetitions((prev) => prev.includes(code) ? prev.filter(x => x !== code) : [...prev, code]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 backdrop-blur bg-white/80 border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">⚽ Agent Futebol — Football-Data.org</h1>
          <div className="flex items-center gap-2">
            <input
              type="date"
              className="border rounded-xl px-3 py-2 text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <input
              type="url"
              className="border rounded-xl px-3 py-2 text-sm w-72"
              value={apiBase}
              onChange={(e) => setApiBase(e.target.value)}
              title="URL do backend (server.py)"
            />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <section className="mb-6">
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-gray-700">Competições:</span>
              {compOptions.map((c) => (
                <label key={c.code} className="flex items-center gap-2 text-sm select-none">
                  <input
                    type="checkbox"
                    checked={competitions.includes(c.code)}
                    onChange={() => toggleComp(c.code)}
                  />
                  <span>{c.name}</span>
                  <Badge className="bg-blue-50 text-blue-700">{c.code}</Badge>
                </label>
              ))}
            </div>
          </Card>
        </section>

        <section className="mb-8">
          <div className="flex items-end justify-between mb-3">
            <h2 className="text-xl font-semibold">Jogos do dia</h2>
            {loading && <span className="text-sm text-gray-500 animate-pulse">carregando…</span>}
          </div>

          {error && (
            <Card className="border border-red-200 bg-red-50">
              <div className="text-red-700 text-sm">Erro: {error}
                <div className="mt-2 text-xs text-red-600/80">Verifique se o backend está rodando em {apiBase} e se o CORS está habilitado.</div>
              </div>
            </Card>
          )}

          {Array.isArray(data.jogos) && data.jogos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.jogos.map((j, idx) => (
                <Card key={idx}>
                  <div className="flex items-start gap-4">
                    {/* Home */}
                    <div className="flex-1 flex items-center gap-2">
                      <img src={j.EscudoCasa} alt={j.Jogo} className="w-10 h-10 object-contain" />
                      <div className="font-medium leading-tight">{j.Jogo?.split(" vs ")[0]}</div>
                    </div>
                    {/* Info */}
                    <div className="min-w-[160px] text-right">
                      <div className="text-xs text-gray-500">{j.Liga}</div>
                      <div className="text-sm font-semibold">{j.HoraLocal}</div>
                      <div className="mt-1">
                        <Badge className="bg-gray-100 text-gray-700">{j.Status}</Badge>
                      </div>
                    </div>
                    {/* Away */}
                    <div className="flex-1 flex items-center gap-2 justify-end">
                      <div className="font-medium leading-tight text-right">{j.Jogo?.split(" vs ")[1]}</div>
                      <img src={j.EscudoFora} alt={j.Jogo} className="w-10 h-10 object-contain" />
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <ProbBar label="P(1)" value={j.P1 ?? 0} />
                    <ProbBar label="P(X)" value={j.PX ?? 0} />
                    <ProbBar label="P(2)" value={j.P2 ?? 0} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <ProbBar label="Over 2.5" value={j.Over25 ?? 0} />
                    <ProbBar label="Under 2.5" value={j.Under25 ?? 0} />
                  </div>
                  <div className="mt-4">
                    <Badge className={`text-white ${j.Pick === '1 (Casa)' ? 'bg-green-600' : j.Pick === '2 (Fora)' ? 'bg-purple-600' : j.Pick?.startsWith('Over') ? 'bg-blue-600' : 'bg-gray-500' }`}>
                      Sugestão: {j.Pick} {j.Confianca ? `(${(j.Confianca*100).toFixed(0)}%)` : ''}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            !loading && !error && (
              <Card>
                <div className="text-sm text-gray-600">Sem jogos para as competições selecionadas nesta data.</div>
              </Card>
            )
          )}
        </section>

        <section className="mb-16">
          <h2 className="text-xl font-semibold mb-3">Múltipla sugerida</h2>
          {data?.multipla?.picks?.length ? (
            <Card>
              <div className="flex flex-col gap-2">
                {data.multipla.picks.map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-blue-50 text-blue-700">{p.Liga}</Badge>
                      <span className="font-medium">{p.Jogo}</span>
                      <span className="text-gray-500">@ {p.HoraLocal}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`text-white ${p.Pick === '1 (Casa)' ? 'bg-green-600' : p.Pick === '2 (Fora)' ? 'bg-purple-600' : p.Pick?.startsWith('Over') ? 'bg-blue-600' : 'bg-gray-500' }`}>{p.Pick}</Badge>
                      <span className="text-gray-700">conf {(p.Confianca*100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 text-sm text-gray-700">Odd combinada (justa, sem margem): <span className="font-semibold">~{data.multipla.odd_justa_aprox}</span></div>
            </Card>
          ) : (
            <Card>
              <div className="text-sm text-gray-600">Sem picks de alto valor.</div>
            </Card>
          )}
        </section>

        <footer className="pb-10 text-xs text-gray-500">
          <p>
            Dica: se receber erro de CORS, habilite no <code>server.py</code> (FastAPI) com CORSMiddleware permitindo <code>{apiBase}</code>.
          </p>
        </footer>
      </main>
    </div>
  );
}

// Optional: rough types for reference (not used at runtime)
export const __types = `
export type Jogo = {
  Liga: string; Codigo: string; Jogo: string; HoraLocal: string; EscudoCasa?: string; EscudoFora?: string; Status?: string;
  LambdaH: number; LambdaA: number; P1: number; PX: number; P2: number; Over25: number; Under25: number; Pick: string; Confianca: number;
};
`;
