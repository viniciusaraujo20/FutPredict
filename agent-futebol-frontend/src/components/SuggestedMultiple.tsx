import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Pick {
  Liga: string;
  Jogo: string;
  Pick: string;
  Confianca: number;
  HoraLocal?: string | null;
}

export const SuggestedMultiple = ({ picks, oddJusta }: { picks: Pick[]; oddJusta: number }) => {
  return (
    <section className="bg-background/50 border-t border-border">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/60 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
            <TrendingUp className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Múltipla sugerida</h2>
            <p className="text-xs text-muted-foreground">Baseada nas probabilidades do dia</p>
          </div>
        </div>

        {(!picks || picks.length === 0) ? (
          <div className="text-sm text-muted-foreground">Sem picks de alto valor no momento.</div>
        ) : (
          <div className="space-y-3">
            {picks.map((p, i) => (
              <div key={i} className="flex items-center justify-between bg-card border border-border rounded-xl p-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant="secondary" className="text-[11px]">{p.Liga}</Badge>
                  <div className="text-sm font-medium">{p.Jogo}</div>
                  {p.HoraLocal && <div className="text-xs text-muted-foreground">@ {p.HoraLocal}</div>}
                </div>
                <div className="flex items-center gap-3">
                  <Badge>{p.Pick}</Badge>
                  <div className="text-xs text-muted-foreground">conf {(p.Confianca*100).toFixed(0)}%</div>
                </div>
              </div>
            ))}
            <div className="text-sm mt-2">
              Odd combinada (justa): <b>~{oddJusta}</b>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};