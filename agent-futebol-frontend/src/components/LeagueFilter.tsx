import { Check } from "lucide-react";

export interface LeagueOption {
  code: string;   // e.g., BSA, PL, PD, SA, BL1
  label: string;  // e.g., Brasileirão, Premier League
}

const LEAGUES: LeagueOption[] = [
  { code: "BSA", label: "Brasileirão" },
  { code: "PL",  label: "Premier League" },
  { code: "PD",  label: "La Liga" },
  { code: "SA",  label: "Serie A (Itália)" },
  { code: "BL1", label: "Bundesliga" },
];

export const LeagueFilter = ({
  selected,
  onToggle
}: {
  selected: string[];
  onToggle: (code: string) => void;
}) => {
  const isActive = (code: string) => selected.includes(code);

  return (
    <div className="border-b border-border bg-background/60">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <span>Competições</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {LEAGUES.map((l) => (
            <button
              key={l.code}
              onClick={() => onToggle(l.code)}
              className={`league-chip ${isActive(l.code) ? 'active' : ''}`}
            >
              {isActive(l.code) && <Check className="w-4 h-4" />}
              {l.label} <span className="text-xs opacity-70 ml-1">({l.code})</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};