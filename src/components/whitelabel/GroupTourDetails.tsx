import { useState } from "react";
import { ArrowRight, Coffee, Plane, Utensils } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CircuitDay, CircuitTour } from "@/lib/circuits/types";
import { groupDayPresentation, groupFlights, groupInvestment, usdToBrl } from "@/lib/circuits/groupTourEditorial";
import { circuitMoney } from "@/lib/circuits/presentation";

export function GroupInvestments({ circuit, rate, date }: { circuit: CircuitTour; rate?: number; date?: string }) {
  const config = circuit.priceFx;
  if (!config) return null;
  return <div className="mt-3 space-y-5">
    {circuit.priceLines?.map(line => {
      const value = groupInvestment(line, config, rate);
      return <div key={line.label} className="border-b border-border pb-4 last:border-0 last:pb-0">
        <p className="text-sm font-semibold">{line.label}</p>
        <p className="mt-1 text-3xl font-semibold leading-tight text-primary">{line.installments}x de <span className="whitespace-nowrap">{circuitMoney(value.installment ?? value.usdTotal / line.installments, value.installment === undefined ? "USD" : "BRL")}</span></p>
        <p className="mt-2 text-sm font-semibold">Valor total: <span className="whitespace-nowrap">{circuitMoney(value.total ?? value.usdTotal, value.total === undefined ? "USD" : "BRL")}</span></p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{line.note}</p>
        {value.total !== undefined && <p className="mt-1 text-xs text-muted-foreground">Valor em dólar: {circuitMoney(value.usdTotal, "USD")}</p>}
      </div>;
    })}
    <div className="text-xs leading-5 text-muted-foreground">
      {rate ? <><p>Câmbio{date ? ` de ${date.split("-").reverse().join("/")}` : " disponível"}: US$ 1 = {circuitMoney(rate * (1 + config.markup), "BRL")}</p></> : <p>Cotação em reais indisponível no momento. Valor em dólar exibido até a atualização.</p>}
    </div>
  </div>;
}

export function UsdGroupInvestments({ circuit, rate, date }: { circuit: CircuitTour; rate?: number; date?: string }) {
  const config = circuit.priceUsd;
  if (!config) return null;
  return <UsdInvestmentOptions key={circuit.slug} config={config} rate={rate} date={date} />;
}

function UsdInvestmentOptions({ config, rate, date }: { config: NonNullable<CircuitTour["priceUsd"]>; rate?: number; date?: string }) {
  // Operator order starts with the cheapest adult room, not the cheaper child fare.
  const [selected, setSelected] = useState(config.lines[0]?.label ?? "");
  const selectable = config.accommodationSelector && config.lines.length > 1;
  const selectedLine = config.lines.find(line => line.label === selected) ?? config.lines[0];
  const lines = selectable ? (selectedLine ? [selectedLine] : []) : config.lines;
  const money = (usd: number) => { const brl = usdToBrl(usd, config.markup, rate); return circuitMoney(brl ?? usd, brl === undefined ? "USD" : "BRL"); };
  return <div className="mt-3 space-y-5">
    {selectable && <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Escolha sua acomodação</p>
      <Select value={selectedLine?.label} onValueChange={setSelected}>
        <SelectTrigger aria-label="Escolha sua acomodação" className="h-12 rounded-xl border-primary/25 bg-primary/5 px-4 text-left font-semibold shadow-sm transition-colors hover:border-primary/50 focus:ring-primary/30 [&>span]:line-clamp-none [&>span]:min-w-0 [&>span]:whitespace-normal [&>svg]:shrink-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl border-border bg-card text-foreground shadow-xl">
          {config.lines.map(line => <SelectItem key={line.label} value={line.label} className="cursor-pointer rounded-lg py-3 pr-4 font-medium focus:bg-muted focus:text-foreground">{line.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>}
    <div aria-live={selectable ? "polite" : undefined} aria-atomic={selectable ? true : undefined} className="space-y-5">
    {lines.map(line => <div key={line.label} className="border-b border-border pb-4">
      <p className="text-sm font-semibold">{line.label} <span className="font-normal text-muted-foreground">· {line.note}</span></p>
      <p className="mt-1 text-3xl font-semibold leading-tight text-primary"><span className="whitespace-nowrap">{money(line.cashUsd)}</span> <span className="text-sm font-semibold text-foreground">à vista</span></p>
      <p className="mt-2 text-sm font-semibold">{config.financedLabel}: <span className="whitespace-nowrap">{money(line.financedUsd)}</span></p>
      {rate && <p className="mt-1 text-xs text-muted-foreground">Valor em dólar: {circuitMoney(line.cashUsd, "USD")} à vista · {circuitMoney(line.financedUsd, "USD")} parcelado</p>}
    </div>)}
    </div>
    {config.boardingFeeUsd != null && <p className="text-sm font-semibold">+ Taxa de embarque: <span className="whitespace-nowrap">{money(config.boardingFeeUsd)}</span>{rate && <span className="font-normal text-muted-foreground"> ({circuitMoney(config.boardingFeeUsd, "USD")})</span>}</p>}
    <div className="text-xs leading-5 text-muted-foreground">
      {rate ? <p>Câmbio{date ? ` de ${date.split("-").reverse().join("/")}` : " disponível"}: US$ 1 = {circuitMoney(rate * (1 + config.markup), "BRL")}</p> : <p>Cotação em reais indisponível no momento. Valor em dólar exibido até a atualização.</p>}
    </div>
  </div>;
}

export function GroupDayText({ day, collapsible = false }: { day: CircuitDay; collapsible?: boolean }) {
  const content = groupDayPresentation(day);
  const header = <><p className="text-xs font-medium text-muted-foreground">{content.weekday}</p>
    <h3 className="mt-1 text-lg font-semibold">{content.title}</h3></>;
  if (collapsible) return <details className="group/day">
    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden"><span>{header}</span><span className="mt-1 shrink-0 text-xs font-semibold text-primary"><span className="group-open/day:hidden">Ver detalhes</span><span className="hidden group-open/day:inline">Recolher</span></span></summary>
    <GroupDayBody content={content} />
  </details>;
  return <>
    {header}
    <GroupDayBody content={content} />
  </>;
}

function GroupDayBody({ content }: { content: ReturnType<typeof groupDayPresentation> }) {
  return <>
    <div className="mt-4 space-y-4 leading-7 text-muted-foreground">{content.paragraphs.map((paragraph, i) => <p key={i}>{paragraph.split(/(\b\d{1,2}(?:h\d{2}|:\d{2})\b|[^.!?]*?opcional[^.!?]*|Café da manhã|pensão completa|(?:Pirâmide|Templo|Museu|Vale|Palácio|Necrópole|Mesquita|Estância|Bodega)\s+[\p{L}\s]+?(?=[,.()]|$))/giu).map((part, j) => j % 2 ? <strong key={j} className="font-semibold text-foreground">{part}</strong> : part)}</p>)}</div>
    {content.meals.length > 0 && <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-primary/20 pt-3 text-sm font-semibold text-primary">{content.meals.map(meal => <span key={meal} className="inline-flex items-center gap-2">{meal.startsWith("Café") ? <Coffee className="h-4 w-4 shrink-0" /> : <Utensils className="h-4 w-4 shrink-0" />}{meal}</span>)}</div>}
  </>;
}

export function GroupFlights({ text, plans = [] }: { text?: string; plans?: CircuitTour["inclusions"] }) {
  const flights = groupFlights(text ?? "");
  if (!flights.length) return <><div className="mt-6 grid gap-4 md:grid-cols-2">{plans.map(plan => <article key={plan.title} className="rounded-lg border border-border bg-card p-5"><Plane className="h-5 w-5 text-primary" /><h3 className="mt-3 font-semibold">{plan.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{plan.text}</p></article>)}</div><p className="mt-4 text-xs text-muted-foreground">Datas, números dos voos e horários a confirmar com a agência.</p></>;
  return <>
    <div className="mt-6 grid gap-4 md:grid-cols-2">{flights.map((flight, i) => <article key={i} className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-primary">{flight.date} · 2027</span><span className="inline-flex items-center gap-2 text-muted-foreground"><Plane className="h-4 w-4" />{flight.code}</span></div>
      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3"><div><p className="text-xl font-semibold">{flight.departure}</p><p className="mt-1 text-sm">{flight.origin}</p><p className="mt-1 text-xs text-muted-foreground">Saída</p></div><ArrowRight className="h-5 w-5 text-primary" /><div className="text-right"><p className="text-xl font-semibold">{flight.arrival}</p><p className="mt-1 text-sm">{flight.destination}</p><p className="mt-1 text-xs text-muted-foreground">Chegada</p></div></div>
    </article>)}</div>
    <p className="mt-4 text-xs leading-5 text-muted-foreground">Datas e horários previstos, sujeitos a reconfirmação pela companhia aérea. Confirme com a agência as datas de conexão e chegada de cada trecho.</p>
  </>;
}