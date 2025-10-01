import { TrendingUp } from "lucide-react";
import { DatePicker } from "./DatePicker";

interface HeaderProps {
  selectedDate: Date;
  onDateChange: (date: Date | undefined) => void;
}

export const Header = ({ selectedDate, onDateChange }: HeaderProps) => {
  return (
    <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/70 rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
            <TrendingUp className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              FutPredict Pro
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <DatePicker date={selectedDate} onDateChange={onDateChange} />
        </div>
      </div>
    </header>
  );
};
