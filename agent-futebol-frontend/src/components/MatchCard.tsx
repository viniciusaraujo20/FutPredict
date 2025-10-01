import { Badge } from "@/components/ui/badge";

interface MatchCardProps {
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo: string;
  awayTeamLogo: string;
  league: string;
  date: string;
  time: string;
  homeOdds: { p1: number; x: number; p2: number; over25: number; under25: number };
  awayOdds: { p1: number; x: number; p2: number; over25: number; under25: number };
  suggestion: string;
}

const StatBar = ({ label, percentage }: { label: string; percentage: number }) => (
  <div className="flex items-center justify-between text-xs mb-1.5">
    <span className="text-muted-foreground min-w-[70px]">{label}</span>
    <span className="font-medium ml-2">{percentage}%</span>
    <div className="stat-bar flex-1 ml-3 max-w-[200px]">
      <div 
        className="stat-bar-fill" 
        style={{ width: `${percentage}%` }}
      />
    </div>
  </div>
);

export const MatchCard = ({
  homeTeam,
  awayTeam,
  homeTeamLogo,
  awayTeamLogo,
  league,
  date,
  time,
  homeOdds,
  awayOdds,
  suggestion,
}: MatchCardProps) => {
  return (
    <div className="match-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-14 h-14 bg-secondary/50 rounded-lg flex items-center justify-center p-2 border border-border">
            <img src={homeTeamLogo} alt={homeTeam} className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="font-semibold">{homeTeam}</div>
            <div className="text-xs text-muted-foreground">{league}</div>
          </div>
        </div>
        
        <div className="text-center mx-6">
          <div className="text-sm font-semibold">{date}</div>
          <div className="text-xs text-muted-foreground">{time}</div>
          <Badge variant="outline" className="mt-1 text-xs">AGENDADO</Badge>
        </div>
        
        <div className="flex items-center gap-3 flex-1 justify-end">
          <div className="text-right">
            <div className="font-semibold">{awayTeam}</div>
            <div className="text-xs text-muted-foreground">{league}</div>
          </div>
          <div className="w-14 h-14 bg-secondary/50 rounded-lg flex items-center justify-center p-2 border border-border">
            <img src={awayTeamLogo} alt={awayTeam} className="w-full h-full object-contain" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-4">
        <div className="space-y-2">
          <div className="flex gap-2 text-xs font-medium mb-3">
            <div className="flex-1 text-center">
              <div className="text-muted-foreground mb-1">P(1)</div>
              <div>{homeOdds.p1}%</div>
            </div>
            <div className="flex-1 text-center">
              <div className="text-muted-foreground mb-1">X(0)</div>
              <div>{homeOdds.x}%</div>
            </div>
            <div className="flex-1 text-center">
              <div className="text-muted-foreground mb-1">P(2)</div>
              <div>{homeOdds.p2}%</div>
            </div>
          </div>
          <StatBar label="Mais de 2.5" percentage={homeOdds.over25} />
          <StatBar label="Menos de 2.5" percentage={homeOdds.under25} />
        </div>

        <div className="space-y-2">
          <div className="flex gap-2 text-xs font-medium mb-3">
            <div className="flex-1 text-center">
              <div className="text-muted-foreground mb-1">P(1)</div>
              <div>{awayOdds.p1}%</div>
            </div>
            <div className="flex-1 text-center">
              <div className="text-muted-foreground mb-1">X(0)</div>
              <div>{awayOdds.x}%</div>
            </div>
            <div className="flex-1 text-center">
              <div className="text-muted-foreground mb-1">P(2)</div>
              <div>{awayOdds.p2}%</div>
            </div>
          </div>
          <StatBar label="Mais de 2.5" percentage={awayOdds.over25} />
          <StatBar label="Menos de 2.5" percentage={awayOdds.under25} />
        </div>
      </div>

      <div className="pt-3 border-t border-border">
        <div className="text-xs text-primary font-medium">{suggestion}</div>
      </div>
    </div>
  );
};
