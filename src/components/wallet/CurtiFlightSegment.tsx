import { Clock3 } from "lucide-react";
import { AirlineLogo } from "@/components/shared/AirlineLogo";
import { createTranslator, formatPublicDate, type PublicLocale } from "@/i18n/publicMaterials/locale";
import type { TripFlightSegment } from "@/types/trip";

type Segment = Partial<TripFlightSegment>;
const tSegment = createTranslator({
  "pt-BR": {
    segment: "Trecho {n} · conexão", departure: "Saída", arrival: "Chegada",
    dateMissing: "Data não informada", oneDay: "+1 dia", days: "+{n} dias",
    connection: "Conexão em {place}",
  },
  "it-IT": {
    segment: "Tratta {n} · coincidenza", departure: "Partenza", arrival: "Arrivo",
    dateMissing: "Data non indicata", oneDay: "+1 giorno", days: "+{n} giorni",
    connection: "Coincidenza a {place}",
  },
  "en-US": {
    segment: "Leg {n} · connection", departure: "Departure", arrival: "Arrival",
    dateMissing: "Date not provided", oneDay: "+1 day", days: "+{n} days",
    connection: "Connection in {place}",
  },
});

/** Days are airport-local calendar values, not timestamps in the browser's zone. */
function calendarDay(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) return null;
  return parsed.valueOf() / 86_400_000;
}

function clockMinutes(value?: string) {
  const m = /^(\d{1,2}):(\d{2})(?::[0-5]\d)?$/.exec(value?.trim() ?? "");
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}

function endpointDate(value: string | undefined, locale: PublicLocale) {
  if (calendarDay(value) === null || !value) return "";
  // Preserve the same calendar day no matter where the traveler opens the wallet.
  return formatPublicDate(value, locale);
}

function layoverMinutes(previous: Segment, current: Segment) {
  const a = calendarDay(previous.arrival_date), b = calendarDay(current.flight_date);
  const arr = clockMinutes(previous.arrival_time), dep = clockMinutes(current.departure_time);
  // Both readings are local to the same airport; don't invent a missing arrival date.
  return a === null || b === null || arr === null || dep === null ? null : (b - a) * 1440 + dep - arr;
}

export function CurtiFlightConnection({ previous, current, locale }: { previous?: Segment; current: Segment; locale: PublicLocale }) {
  if (!previous || current.segment_type !== "conexao") return null;
  const airport = previous.destination_airport?.trim().toUpperCase();
  if (!airport || airport !== current.origin_airport?.trim().toUpperCase()) return null;
  const minutes = layoverMinutes(previous, current);
  if (minutes !== null && (minutes <= 0 || minutes > 36 * 60)) return null;
  const place = current.origin_city || previous.destination_city || airport;
  const duration = minutes !== null && (minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}min` : ""}` : `${minutes}min`);
  return <div data-testid="curti-flight-connection" className="flex items-center justify-center gap-2 rounded-xl bg-primary/5 px-3 py-2 text-center text-xs font-medium text-foreground/90">
    <Clock3 className="size-4 shrink-0 text-primary" aria-hidden="true" />
    <span>{tSegment(locale)("connection", { place })}{duration ? ` · ${duration}` : ""}</span>
  </div>;
}

function airportLabel(code?: string, city?: string) {
  return code
    ? <><span className="font-bold">{code}</span>{city && <> · {city}</>}</>
    : city || "—";
}

export function CurtiFlightSegment({ segment: seg, connectionLeg, label, fallbackAirline, locale }: {
  segment: Segment; connectionLeg?: number; label: string; fallbackAirline?: string; locale: PublicLocale;
}) {
  const t = tSegment(locale);
  const airline = seg.airline || fallbackAirline;
  const departureDay = calendarDay(seg.flight_date);
  const arrivalDay = calendarDay(seg.arrival_date);
  const days = departureDay !== null && arrivalDay !== null ? arrivalDay - departureDay : 0;
  const depDate = endpointDate(seg.flight_date, locale), arrDate = endpointDate(seg.arrival_date, locale);

  return <>
    <div className="mb-3 flex min-h-9 items-center justify-between gap-2 border-b border-border pb-3 sm:mb-4 sm:pb-4">
      <span className="min-w-0 rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
        <span className="uppercase">{label}</span>
        {connectionLeg && <span className="block text-[0.6875rem] font-medium">{t("segment", { n: connectionLeg })}</span>}
      </span>
      {(airline || seg.flight_number) && <div className="flex min-w-0 items-center justify-end gap-1.5 text-right text-xs font-semibold sm:gap-2 sm:text-sm">
        <AirlineLogo airline={airline} flightNumber={seg.flight_number} size={30} className="rounded-none border-0 bg-transparent" />
        <span className="min-w-0 [overflow-wrap:anywhere]">{airline}{airline && seg.flight_number && " · "}{seg.flight_number}</span>
      </div>}
    </div>
    <div className="grid min-w-0 grid-cols-2 items-start gap-x-2 gap-y-1 sm:gap-x-4">
      <div className="col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4">
        <p data-testid="curti-flight-departure" className="text-[1.65rem] font-bold leading-none tabular-nums sm:text-4xl"><span className="sr-only">{t("departure")}: </span>{seg.departure_time || "—"}</p>
        <div data-testid="flight-route-track" className="flex w-full min-w-0 items-center gap-1.5 text-primary sm:gap-3" aria-hidden="true">
          <span className="flex-1 border-t border-primary/35" />
          <svg viewBox="0 0 32 32" className="size-5 shrink-0 fill-current sm:size-6" focusable="false"><path d="M29 14.5 20 13 11 3H7l6 10-7 .5-3-4H1l2 6.5L1 22h2l3-4 7 .5L7 29h4l9-11 9-1.5c2-.3 2-1.7 0-2Z" /></svg>
          <span className="flex-1 border-t border-primary/35" />
        </div>
        <p data-testid="curti-flight-arrival" className="text-right text-[1.65rem] font-bold leading-none tabular-nums sm:text-4xl"><span className="sr-only">{t("arrival")}: </span>{seg.arrival_time || "—"}</p>
      </div>
      <p className="min-w-0 text-xs font-medium sm:text-sm">{airportLabel(seg.origin_airport, seg.origin_city)}</p>
      <p className="min-w-0 text-right text-xs font-medium sm:text-sm">{airportLabel(seg.destination_airport, seg.destination_city)}</p>
      <p className="self-start text-[0.6875rem] leading-5 text-muted-foreground sm:text-sm" data-testid="curti-flight-departure-date">
        {depDate ? <time dateTime={seg.flight_date}>{depDate}</time> : <><span className="sr-only">{t("dateMissing")}</span><span aria-hidden="true">—</span></>}
      </p>
      <div className="flex flex-wrap justify-end gap-x-1 gap-y-0.5 text-right text-[0.6875rem] leading-5 text-muted-foreground sm:gap-x-2 sm:text-sm" data-testid="curti-flight-arrival-date">
        {arrDate ? <time className="whitespace-nowrap" dateTime={seg.arrival_date}>{arrDate}</time> : <><span className="sr-only">{t("dateMissing")}</span><span aria-hidden="true">—</span></>}
        {days > 0 && <span className="whitespace-nowrap rounded-full bg-primary/10 px-1.5 font-bold text-primary">{days === 1 ? t("oneDay") : t("days", { n: days })}</span>}
      </div>
    </div>
  </>;
}
