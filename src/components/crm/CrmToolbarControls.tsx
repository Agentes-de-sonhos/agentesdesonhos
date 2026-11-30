import { Maximize2, Minimize2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export const crmCreateButtonClass = "h-[38px] shrink-0 gap-1.5 px-3 text-sm";

export function CrmSearchField({ value, onChange, label, placeholder = "Buscar" }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <div className="relative w-full min-w-0 sm:w-60 sm:shrink-0">
      <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input aria-label={label} placeholder={placeholder} value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Escape") onChange(""); }}
        className="h-[38px] pl-8 text-sm" />
    </div>
  );
}

export function CrmMaximizeButton({ isMaximized, onClick }: { isMaximized: boolean; onClick: () => void }) {
  const label = isMaximized ? "Minimizar" : "Maximizar";
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" className="h-[38px] w-[38px] shrink-0" aria-label={label} onClick={onClick}>
            {isMaximized ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}