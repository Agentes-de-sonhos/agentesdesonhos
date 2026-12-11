import { Fragment, useState, type ReactNode } from "react";
import { CalendarDays, Copy, Check, Users, UserRound, Luggage, Briefcase, AlertTriangle, ChevronDown, CheckCircle2, ArrowUpRight, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FormattedText } from "@/components/ui/formatted-text";
import { ServiceImageCarousel } from "@/components/quote/ServiceImageCarousel";
import { FlightStatusBadge } from "@/components/trip/FlightStatusBadge";
import { ServiceDocumentsCard, type ServiceDocumentsAccess } from "./ServiceDocumentsCard";
import { publicFlightRoute, publicFlightSegments } from "@/lib/publicWalletFlight";
import { resolveServicePlaceId } from "@/lib/serviceImages";
import { publicAirportText } from "@/lib/airportDisplay";
import { CurtiFlightConnection, CurtiFlightSegment } from "./CurtiFlightSegment";
import { AirlineLogo } from "@/components/shared/AirlineLogo";
import { tWallet } from "@/i18n/publicMaterials/wallet";
import { tPublicFlight } from "@/i18n/publicMaterials/flights";
import { formatPublicShortDate, type PublicLocale } from "@/i18n/publicMaterials/locale";
import type { TripService, TripFlightData, TripFlightSegment } from "@/types/trip";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const detailIconTile = "grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary [&>svg]:size-[18px]";

function DetailIcon({ styled, children }: { styled: boolean; children: ReactNode }) {
  return styled ? <span className={detailIconTile} aria-hidden="true">{children}</span> : <>{children}</>;
}

function Section({ title, icon, styled = false, children }: { title: string; icon: ReactNode; styled?: boolean; children: ReactNode }) {
  return <section className={cn("rounded-2xl border border-border bg-card p-4 sm:p-5", styled && "shadow-sm")}>
    <h3 className={cn("mb-4 flex items-center gap-2 text-base font-bold", styled && "gap-2.5 tracking-tight")}><DetailIcon styled={styled}>{icon}</DetailIcon>{title}</h3>{children}
  </section>;
}

export function resolveArrivalDate(seg: { flight_date?: string; arrival_date?: string; departure_time?: string; arrival_time?: string }): string | undefined {
  if (seg.arrival_date) return seg.arrival_date;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(seg.flight_date || "");
  const toMin = (v?: string) => { const t = /^(\d{1,2}):(\d{2})/.exec(v || ""); return t ? +t[1] * 60 + +t[2] : null; };
  const dep = toMin(seg.departure_time), arr = toMin(seg.arrival_time);
  if (!m || dep === null || arr === null || arr >= dep) return undefined;
  const d = new Date(+m[1], +m[2] - 1, +m[3] + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function PublicFlightCard({ service, access, locale = "pt-BR", layout = "modern" }: { service: TripService; access: ServiceDocumentsAccess; locale?: PublicLocale; layout?: "classic" | "modern" }) {
  const data = service.service_data as Partial<TripFlightData>;
  const styled = layout === "modern";
  const t = tWallet(locale);
  const tf = tPublicFlight(locale);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [boardingOpen, setBoardingOpen] = useState(false);
  const route = publicFlightRoute(data);
  const segments = publicFlightSegments(data);
  // Each explicitly selected non-connection type starts its own group.
  let group: Partial<TripFlightSegment>["segment_type"];
  let leg = 0;
  const labels = segments.map((segment) => {
    if (segment.segment_type !== "conexao") {
      group = segment.segment_type;
      leg = 1;
      return { label: t(group === "volta" ? "segVolta" : group === "interno" ? "segInterno" : "fldIda") };
    }
    leg += 1;
    return { label: t(group === "ida" ? "fldIda" : group === "volta" ? "segVolta" : group === "interno" ? "segInterno" : "segConexao"), connectionLeg: group ? leg : undefined };
  });
  const date = (value?: string) => value ? formatPublicShortDate(value, locale) || value : "";
  const dates = Array.from(new Set(segments.map((s) => date(s.flight_date)).filter(Boolean)));
  const images = service.image_urls?.length ? service.image_urls : service.image_url ? [service.image_url] : [];
  const copy = async () => {
    if (!data.locator_code) return;
    try { await navigator.clipboard.writeText(data.locator_code); setCopiedCode(data.locator_code); toast.success(tf("copied")); }
    catch { toast.error(tf("copyError")); }
  };
  const boardingFields = [
    [t("fldAntecedencia"), data.recommended_arrival], [t("fldTerminal"), data.boarding_terminal],
    [t("fldDocumentosField"), data.required_documents], [t("fldImigracao"), data.immigration_rules],
    [t("fldObservacoes"), data.boarding_notes], [t("fldObservacoes"), data.notes && data.notes !== data.boarding_notes ? data.notes : ""],
  ].filter(([, value]) => value);
  const baggageFields = [[t("fldExtra"), data.extra_baggage], [t("fldObservacoes"), data.baggage_notes], ["", data.baggage_rules]].filter(([, value]) => value);

  return <article id={`service-${service.id}`} data-testid="public-flight-card" className="wallet-flight-theme min-w-0 space-y-4 text-sm leading-relaxed text-foreground [overflow-wrap:anywhere] sm:space-y-5">
    {images.length > 0 && <div className="wallet-flight-banner overflow-hidden rounded-2xl"><ServiceImageCarousel images={images} alt={data.main_airline || data.airline || t("svcSectionFlight")} placeId={resolveServicePlaceId(service)} hideFallback /></div>}
    <header className="space-y-3 py-1">
      <div className="flex items-start justify-between gap-3">
      <h2 className="min-w-0 flex-1 text-xl font-bold leading-snug sm:text-2xl">{route.origin || "—"} <span className="text-primary">{route.roundTrip ? "⇄" : "→"}</span> {route.destination || "—"}</h2>
      {data.flight_status && <span className={data.flight_status === "emitido" ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-sm font-semibold text-success" : "inline-flex shrink-0 rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground"}>
        {data.flight_status === "emitido" && <CheckCircle2 className="h-4 w-4" />}
        {data.flight_status === "emitido" ? t("stEmitido") : data.flight_status === "confirmado" ? t("stConfirmado") : data.flight_status === "pendente" ? t("stPendente") : data.flight_status}
      </span>}
      </div>
      {dates.length > 0 && <p className="flex items-start gap-2 text-muted-foreground"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0" /><span>{dates.join(" · ")}</span></p>}
    </header>
    <section className="flex items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-4 sm:p-5" aria-label={t("fldLocalizador")}>
      <div className="min-w-0"><h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{t("fldLocalizador")}</h3><p className="select-all text-2xl font-bold sm:text-3xl">{data.locator_code || "—"}</p></div>
      {data.locator_code && <Button variant="outline" size="icon" className="h-11 w-11 shrink-0 rounded-xl border-primary/20 bg-card text-primary" onClick={() => void copy()} aria-label={tf("copy")} title={tf("copy")}>{copiedCode === data.locator_code ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}</Button>}
      <span className="sr-only" role="status">{copiedCode && copiedCode === data.locator_code ? tf("copied") : ""}</span>
    </section>
    <div className="space-y-4">
      {segments.map((seg, i) => <Fragment key={i}>
        {layout === "modern" && <CurtiFlightConnection previous={segments[i - 1]} current={seg} locale={locale} />}
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5" aria-label={`${t("fldVoo")} ${i + 1}`}>
        {layout === "modern" ? <CurtiFlightSegment segment={seg} label={labels[i].label} connectionLeg={labels[i].connectionLeg} fallbackAirline={data.main_airline || data.airline} locale={locale} /> : <>
        {(() => {
          const label = <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold uppercase text-primary">{seg.segment_type === "conexao" ? t("segConexao") : labels[i].label}{seg.flight_date ? ` · ${date(seg.flight_date)}` : ""}</span>;
          const airline = <span className="inline-flex items-center gap-2 text-sm font-semibold"><AirlineLogo airline={seg.airline || data.main_airline || data.airline} flightNumber={seg.flight_number} />{seg.airline || data.main_airline || data.airline}{seg.flight_number ? ` · ${seg.flight_number}` : ""}</span>;
          const arrivalDate = resolveArrivalDate(seg);
          const nextDay = !!arrivalDate && arrivalDate !== seg.flight_date;
          return nextDay ? <div data-testid="flight-next-day-header" className="mb-4 grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
            <div className="justify-self-start">{label}</div>
            <div className="justify-self-start sm:justify-self-center">{airline}</div>
            <span className="justify-self-start rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold uppercase text-primary sm:justify-self-end">{locale === "pt-BR" ? "Chegada" : locale.startsWith("es") ? "Llegada" : "Arrival"} · {date(arrivalDate)}</span>
          </div> : <div className="mb-4 flex flex-wrap items-center justify-between gap-2">{label}{airline}</div>;
        })()}
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 sm:gap-4">
          <div className="min-w-0 max-w-[5.5rem] sm:w-32 sm:max-w-[9rem]"><p className="text-2xl font-bold leading-none sm:text-3xl">{seg.departure_time || "—"}</p><p className="mt-2 text-base font-bold">{seg.origin_airport || "—"}</p><p className="text-sm text-muted-foreground">{seg.origin_city || ""}</p></div>
          <div data-testid="flight-route-track" className="flex h-7 w-full min-w-0 items-center sm:h-8" aria-hidden="true">
            <span className="h-2 w-2 shrink-0 rounded-full border-2 border-muted-foreground/50 bg-card sm:h-2.5 sm:w-2.5" />
            <span className="min-w-0 flex-1 border-t border-dashed border-muted-foreground/40" />
            <svg viewBox="0 0 32 32" className="mx-1 h-7 w-7 shrink-0 fill-current text-primary sm:h-8 sm:w-8" focusable="false">
              <path d="M29 14.5 20 13 11 3H7l6 10-7 .5-3-4H1l2 6.5L1 22h2l3-4 7 .5L7 29h4l9-11 9-1.5c2-.3 2-1.7 0-2Z" />
            </svg>
            <span className="min-w-0 flex-1 border-t border-dashed border-muted-foreground/40" />
            <span className="h-2 w-2 shrink-0 rounded-full border-2 border-muted-foreground/50 bg-card sm:h-2.5 sm:w-2.5" />
          </div>
          <div className="min-w-0 max-w-[5.5rem] text-right sm:w-32 sm:max-w-[9rem]"><p className="text-2xl font-bold leading-none sm:text-3xl">{seg.arrival_time || "—"}</p><p className="mt-2 text-base font-bold">{seg.destination_airport || "—"}</p><p className="text-sm text-muted-foreground">{seg.destination_city || ""}</p></div>
        </div>
        </>}
        {(seg.origin_airport_name || seg.destination_airport_name) && <p className="mt-3 text-sm text-muted-foreground">{publicAirportText({ code: seg.origin_airport, customName: seg.origin_airport_name, city: seg.origin_city })} → {publicAirportText({ code: seg.destination_airport, customName: seg.destination_airport_name, city: seg.destination_city })}</p>}
        {(seg.terminal || seg.gate) && <p className="mt-3 text-sm text-muted-foreground">{[seg.terminal ? `${t("fldTerminal")}: ${seg.terminal}` : "", seg.gate ? `${t("fldPortao")}: ${seg.gate}` : ""].filter(Boolean).join(" · ")}</p>}
        {seg.flight_number && seg.flight_date && <div className="mt-3"><FlightStatusBadge tripServiceId={service.id} flightNumber={seg.flight_number} flightDate={seg.flight_date} locale={locale} /></div>}
      </section></Fragment>)}
      {!segments.length && <p className="text-muted-foreground">{tf("noSegments")}</p>}
    </div>
    <div className="space-y-4 sm:space-y-5" data-flight-details={styled ? "modern" : undefined}>
      {!!data.passengers?.length && <Section styled={styled} title={t("fldPassageiros")} icon={<Users className="h-5 w-5 text-primary" />}>
        <ul className={styled ? "grid gap-2.5" : "divide-y divide-border"}>
          {data.passengers.map((p, i) => {
            const category = p.passenger_type && (p.passenger_type === "adulto" ? t("paxAdulto") : p.passenger_type === "crianca" ? t("paxCrianca") : p.passenger_type === "bebe" ? t("paxBebe") : p.passenger_type);
            return <li key={i} className={cn("flex min-w-0 gap-3", styled ? "rounded-xl border border-border/60 bg-muted/30 p-3" : "py-3 first:pt-0 last:pb-0")}>
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground", styled && "rounded-lg bg-background text-primary")} aria-hidden="true"><UserRound className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <div className={cn(styled && "flex flex-wrap items-baseline gap-x-2 gap-y-1")}>
                  <p className={cn("text-base font-bold", styled && "leading-snug")}>{p.name || "—"}</p>
                  {category && <p className={styled ? "rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground" : "text-sm text-muted-foreground"}>{category}</p>}
                </div>
                <div className={cn(styled && "mt-1.5 text-sm text-muted-foreground empty:hidden")}>
                  {p.seat && <p className="text-sm text-muted-foreground">{t("fldAssento")}: {p.seat}</p>}
                  {p.document && <p className="text-sm text-muted-foreground">{tf("ticket")}: {p.document}</p>}
                  {p.notes && <FormattedText>{p.notes}</FormattedText>}
                </div>
              </div>
            </li>;
          })}
        </ul>
      </Section>}
      <Section styled={styled} title={tf("baggage")} icon={<Luggage className="h-5 w-5 text-primary" />}>
        <div className={cn("grid grid-cols-2 gap-4", styled && "grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5")}>
          <div className={cn(styled && "min-w-0 rounded-xl border border-border/60 bg-muted/30 p-2.5 sm:p-3")}><Briefcase className={cn("mb-2 h-5 w-5 text-muted-foreground", styled && "text-primary")} aria-hidden="true" /><h4 className="font-semibold">{t("fldMao")}</h4><p className="mt-1 text-muted-foreground">{data.carry_on || t("fldNaoInformado")}</p></div>
          <div className={cn(styled && "min-w-0 rounded-xl border border-border/60 bg-muted/30 p-2.5 sm:p-3")}><Luggage className={cn("mb-2 h-5 w-5 text-muted-foreground", styled && "text-primary")} aria-hidden="true" /><h4 className="font-semibold">{t("fldDespachada")}</h4><p className="mt-1 text-muted-foreground">{data.checked_baggage || t("fldNaoInformado")}</p></div>
        </div>
        {baggageFields.map(([label, value], i) => <div key={i} className="mt-3 border-t border-border pt-3 text-muted-foreground">{label && <span className={cn("font-semibold", styled && "text-foreground")}>{label}: </span>}<FormattedText>{String(value)}</FormattedText></div>)}
      </Section>
      {boardingFields.length > 0 && <Collapsible open={boardingOpen} onOpenChange={setBoardingOpen} className={cn("rounded-2xl border border-border bg-card", styled && "shadow-sm")}>
        <CollapsibleTrigger asChild><Button variant="ghost" className="h-auto min-h-14 w-full justify-start gap-3 whitespace-normal rounded-2xl p-4 text-left text-base font-semibold hover:bg-muted hover:text-foreground">
          <DetailIcon styled={styled}><AlertTriangle className="h-5 w-5 shrink-0 text-warning" /></DetailIcon>
          <span className="min-w-0 flex-1">{t("sectionOrientacoesEmbarquePlain")}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 transition-transform motion-reduce:transition-none ${boardingOpen ? "rotate-180" : ""}`} aria-hidden="true" />
        </Button></CollapsibleTrigger>
        <CollapsibleContent><div className={cn("space-y-3 border-t border-border p-4 text-sm", styled && "sm:p-5")}>
          {boardingFields.map(([label, value], i) => <div key={i} className={cn(styled && "rounded-xl bg-muted/30 px-3 py-2.5")}><p className="font-semibold">{label}</p><FormattedText>{String(value)}</FormattedText></div>)}
        </div></CollapsibleContent>
      </Collapsible>}
      {(data.checkin_url || data.checkin_notes || data.checkin_open_date || data.checkin_status) && <Section styled={styled} title={t("fldCheckin")} icon={<CheckCircle2 className="h-5 w-5 text-primary" />}>
        <div className={cn(styled && "flex flex-wrap items-center gap-3")}>
          {data.checkin_status && <p className={styled ? cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", data.checkin_status === "realizado" ? "bg-success/10 text-success" : "bg-muted text-foreground") : "mb-2"}>
            {styled && (data.checkin_status === "realizado" ? <CheckCircle2 className="size-3.5" aria-hidden /> : <Clock3 className="size-3.5" aria-hidden />)}
            {data.checkin_status === "realizado" ? t("stRealizado") : t("stPendente")}
          </p>}
          {data.checkin_url && /^https?:\/\//i.test(data.checkin_url) && <Button asChild className={cn("h-11 w-full rounded-xl", styled && "min-w-0 gap-2 whitespace-normal sm:ml-auto sm:w-auto")}>
            <a href={data.checkin_url} target="_blank" rel="noopener noreferrer">{styled ? t("ctaCheckinOnline").replace(/^✅\s*/u, "") : t("ctaCheckinOnline")}{styled && <ArrowUpRight className="size-4 shrink-0" aria-hidden />}</a>
          </Button>}
        </div>
        {data.checkin_open_date && <p className="mt-2 text-muted-foreground">{t("fldAbertura")}: {data.checkin_open_date}</p>}
        {data.checkin_notes && <div className={styled ? "mt-3 rounded-xl bg-muted/30 p-3" : undefined}><FormattedText>{data.checkin_notes}</FormattedText></div>}
      </Section>}
      <ServiceDocumentsCard service={service} access={access} locale={locale} variant="flight" detailStyle={styled ? "modern" : undefined} />
    </div>
  </article>;
}