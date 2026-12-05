import { Coffee, Utensils } from "lucide-react";
import type { CircuitDay } from "@/lib/circuits/types";
import { GroupDayText } from "./GroupTourDetails";

export function CircuitTimeline({ days, breakfastCup = false, groupEditorial = false }: { days: CircuitDay[]; breakfastCup?: boolean; groupEditorial?: boolean }) {
  return <ol className="mt-8">
    {days.map((day, index) => <li key={day.day} className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-3 pb-4 last:pb-0 sm:grid-cols-[90px_minmax(0,1fr)] sm:gap-5">
      {index < days.length - 1 && <span aria-hidden="true" className="circuit-timeline-line absolute -bottom-9 left-[51px] top-9 w-px bg-primary/25 sm:left-[69px]" />}
      <div className="relative z-10 flex items-start justify-end gap-2 pt-4"><span className="circuit-timeline-prefix pt-2 text-xs font-medium text-muted-foreground sm:text-sm">Dia</span><span className="circuit-timeline-number flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{day.day}</span></div>
      <article className="rounded-lg border border-border bg-card p-4 sm:p-6" aria-label={`Dia ${day.day}`}>{groupEditorial ? <GroupDayText day={day} collapsible /> : <><p className="text-xs font-medium uppercase text-muted-foreground">{day.weekday}</p><h3 className="mt-1 text-lg font-semibold">{day.title}</h3><p className="mt-3 whitespace-pre-line leading-7 text-muted-foreground">{day.description}</p>{day.meals?.length ? <p className="mt-3 inline-flex items-center gap-2 text-sm text-primary circuit-timeline-meals">{breakfastCup ? <Coffee aria-hidden="true" className="h-4 w-4 shrink-0" /> : <Utensils aria-hidden="true" className="h-4 w-4 shrink-0" />}{day.meals.join(" · ")}</p> : null}</>}</article>
    </li>)}
  </ol>;
}