import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { LeagueFilter } from "@/components/LeagueFilter";
import { MatchCard } from "@/components/MatchCard";
import { SuggestedMultiple } from "@/components/SuggestedMultiple";

type ApiRow = {
  Liga: string;
  Código: string;
  Jogo: string;
  HoraLocal: string | null;
  EscudoCasa: string | null;
  EscudoFora: string | null;
  Status: string;
  P1: number;
  PX: number;
  P2: number;
  Over25: number;
  Under25: number;
  Pick: string;
  Confianca: number;
};

type ApiMultiple = {
  nome: string;
  picks: ApiRow[];
  odd_justa_aprox: number;
};

type ApiResponse = {
  data: string;
  competitions: string[];
  jogos: ApiRow[];
  multipla: { picks: ApiRow[]; odd_justa_aprox: number };
  multiplas?: ApiMultiple[];           // <--- NOVO
  rate_limited?: boolean;
  standings_partial?: boolean;
  retry_after?: number | null;
};

const API_BASE_DEFAULT = "http://195.88.87.243:8000";

const Index = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [apiBase, setApiBase] = useState<string>(API_BASE_DEFAULT);
  const [leagues, setLeagues] = useState<string[]>(["BSA", "PL", "PD", "SA", "BL1"]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [resp, setResp] = useState<ApiResponse | null>(null);

  const dateISO = useMemo(() => selectedDate.toISOString().slice(0, 10), [selectedDate]);

  const buildUrl = () => {
    const u = new URL(apiBase.replace(/\/$/, "") + "/jogos");
    u.searchParams.set("date", dateISO);
    leagues.forEach((c) => u.searchParams.append("competitions", c));
    return u.toString();
  };

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const r = await fetch(buildUrl());
      const j: ApiResponse = await r.json();
      if (!r.ok) throw new Error((j as any)?.error || `HTTP ${r.status}`);
      if (j.rate_limited) {
        setError(`Limite de requisições. ${j.retry_after ? `Tente em ~${j.retry_after}s.` : ""}`);
      }
      setResp(j);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  // carrega uma vez ao abrir
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleLeague = (code: string) => {
    setLeagues((prev) => (prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]));
  };

  return (
    <div className="min-h-screen bg-background">
      <Header selectedDate={selectedDate} onDateChange={(d) => d && setSelectedDate(d)} />
      <LeagueFilter selected={leagues} onToggle={toggleLeague} />

      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
          <h2 className="text-3xl font-bold">Jogos do dia</h2>
          <div className="flex items-center gap-2">
            <input
              className="px-2 py-1 text-sm bg-card border border-border rounded-md w-[320px]"
              placeholder="http://host:8000 (API Base)"
              value={apiBase}
              onChange={(e) => setApiBase(e.target.value)}
            />
            <button
              onClick={load}
              disabled={loading}
              className="px-3 py-1.5 text-sm rounded-md bg-primary text-primary-foreground disabled:opacity-60"
            >
              {loading ? "Carregando..." : "Atualizar"}
            </button>
          </div>
        </div>

        {/* mensagens de status */}
        {loading && <div className="text-sm text-muted-foreground">carregando…</div>}
        {error && <div className="text-sm text-red-400 mb-3">Erro: {error}</div>}

        {/* mensagem quando não há jogos */}
        {!loading && !error && (resp?.jogos?.length ?? 0) === 0 && (
          <div className="text-sm text-muted-foreground mb-12">
            Sem jogos para as competições selecionadas nesta data.
          </div>
        )}

        {/* grid de jogos quando houver */}
        {(resp?.jogos?.length ?? 0) > 0 && (
          <div className="grid gap-6 md:grid-cols-2 mb-12">
            {resp!.jogos.map((m, idx) => {
              const [homeName, awayName] = (m.Jogo || "").split(" vs ");
              return (
                <MatchCard
                  key={idx}
                  homeTeam={homeName || "—"}
                  awayTeam={awayName || "—"}
                  homeTeamLogo={m.EscudoCasa || ""}
                  awayTeamLogo={m.EscudoFora || ""}
                  league={m.Liga}
                  date={m.HoraLocal ? m.HoraLocal.split(" ")[0] : ""}
                  time={m.HoraLocal ? m.HoraLocal.split(" ")[1] : ""}
                  homeOdds={{
                    p1: Math.round((m.P1 || 0) * 100),
                    x: Math.round((m.PX || 0) * 100),
                    p2: Math.round((m.P2 || 0) * 100),
                    over25: Math.round((m.Over25 || 0) * 100),
                    under25: Math.round((m.Under25 || 0) * 100),
                  }}
                  awayOdds={{
                    p1: Math.round((m.P1 || 0) * 100),
                    x: Math.round((m.PX || 0) * 100),
                    p2: Math.round((m.P2 || 0) * 100),
                    over25: Math.round((m.Over25 || 0) * 100),
                    under25: Math.round((m.Under25 || 0) * 100),
                  }}
                  suggestion={
                    m.Pick !== "Sem valor claro"
                      ? `Sugestão: ${m.Pick} (${Math.round((m.Confianca || 0) * 100)}%)`
                      : "Sem valor sugerido"
                  }
                />
              );
            })}
          </div>
        )}

        {/* Múltiplas (novo) */}
        {resp?.multiplas?.length ? (
          <div className="space-y-6">
            {resp.multiplas.map((m, i) => (
              <SuggestedMultiple
                key={i}
                titulo={`Múltipla sugerida — ${m.nome}`}
                picks={m.picks}
                oddJusta={m.odd_justa_aprox}
              />
            ))}
          </div>
        ) : (
          // fallback: usa o campo legado
          <SuggestedMultiple
            picks={resp?.multipla?.picks || []}
            oddJusta={resp?.multipla?.odd_justa_aprox || 0}
          />
        )}
      </main>
    </div>
  );
};

export default Index;
