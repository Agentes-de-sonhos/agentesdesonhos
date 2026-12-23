/**
 * Itens da Agenda calculados a partir de outros cadastros (clientes, carteiras
 * e documentos), sem gravar nada: valem para qualquer ano consultado.
 * Datas sempre em "YYYY-MM-DD", montadas no fuso local.
 */
import { eventTypeColors, type CalendarEvent } from "@/types/agenda";
import { formatBrDate, parseLocalDate, reminderDates, type DocumentKind } from "@/lib/documentExpiry";

export interface AgendaWindow {
  start: string;
  end: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const isoOf = (d: Date) => iso(d.getFullYear(), d.getMonth() + 1, d.getDate());

/**
 * Período carregado para um ano: o ano inteiro mais dezembro anterior e o
 * primeiro trimestre seguinte, para que a virada do ano não esconda o que
 * está por vir (semana de 28/12 a 03/01, próximos compromissos em dezembro).
 */
export function agendaWindow(year: number): AgendaWindow {
  return { start: `${year - 1}-12-01`, end: `${year + 1}-03-31` };
}

export const inAgendaWindow = (date: string, w: AgendaWindow) => date >= w.start && date <= w.end;

/** Dia do aniversário em um ano; 29/02 cai em 28/02 nos anos não bissextos. */
export function birthdayDate(day: number, month: number, year: number): string | null {
  if (!Number.isInteger(day) || !Number.isInteger(month) || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const lastDay = new Date(year, month, 0).getDate();
  return iso(year, month, Math.min(day, lastDay));
}

export interface AgendaBirthdayClient {
  id: string;
  name: string;
  birthday_day: number | null;
  birthday_month: number | null;
  birthday_year?: number | null;
}

/**
 * Aniversários de todos os clientes com dia e mês, em cada ano do período.
 * Um aniversário já gravado na agenda para o mesmo cliente e ano não se repete.
 */
export function birthdayEvents(
  clients: AgendaBirthdayClient[],
  window: AgendaWindow,
  stored: { client_id?: string | null; event_date: string }[] = [],
): CalendarEvent[] {
  const taken = new Set(stored.filter((s) => s.client_id).map((s) => `${s.client_id}:${s.event_date.slice(0, 4)}`));
  const firstYear = Number(window.start.slice(0, 4));
  const lastYear = Number(window.end.slice(0, 4));
  const events: CalendarEvent[] = [];
  for (const c of clients) {
    if (!c.birthday_day || !c.birthday_month) continue;
    for (let year = firstYear; year <= lastYear; year++) {
      const date = birthdayDate(c.birthday_day, c.birthday_month, year);
      if (!date || !inAgendaWindow(date, window) || taken.has(`${c.id}:${year}`)) continue;
      const age = c.birthday_year && year > c.birthday_year ? year - c.birthday_year : null;
      events.push({
        id: `birthday_${c.id}_${year}`,
        title: `🎂 Aniversário: ${c.name}`,
        description: age ? `Completa ${age} anos.` : null,
        event_type: "aniversario",
        event_date: date,
        event_time: null,
        color: eventTypeColors.aniversario,
        isPreset: false,
        client_id: c.id,
      });
    }
  }
  return events;
}

export interface AgendaTrip {
  id: string;
  client_name: string | null;
  destination: string | null;
  start_date: string;
  end_date: string | null;
}

/** Apenas o embarque aparece na agenda; o período completo fica na descrição. */
export function tripEvents(trips: AgendaTrip[], window: AgendaWindow): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const trip of trips) {
    const start = parseLocalDate(trip.start_date);
    if (!start) continue;
    const startIso = isoOf(start);
    if (!inAgendaWindow(startIso, window)) continue;
    const endParsed = trip.end_date ? parseLocalDate(trip.end_date) : null;
    const end = endParsed && endParsed.getTime() > start.getTime() ? endParsed : start;
    const period = end === start ? formatBrDate(startIso) : `${formatBrDate(startIso)} a ${formatBrDate(isoOf(end))}`;
      events.push({
        id: `trip_${trip.id}`,
        title: `✈️ ${trip.client_name || "Cliente"} — ${trip.destination || "Viagem"}`,
        description: `Viagem: ${trip.destination || "destino a definir"} (${period})`,
        event_type: "viagem",
        event_date: startIso,
        event_time: null,
        color: eventTypeColors.viagem || "#14b8a6",
        isPreset: false,
        isContinuation: false,
      });
  }
  return events;
}

/** Horários marcados têm prioridade sobre eventos de dia inteiro. */
export function agendaEventOrder(a: CalendarEvent, b: CalendarEvent): number {
  return a.event_date.localeCompare(b.event_date)
    || Number(!a.event_time) - Number(!b.event_time)
    || (a.event_time || "").localeCompare(b.event_time || "");
}

export interface AgendaExpiringDocument {
  id: string;
  kind: DocumentKind;
  documentLabel: string;
  data_vencimento: string;
  travelerName: string;
  clientId: string | null;
  clientName: string;
}

/** Avisos antecipados de cada documento e um marcador no próprio dia do vencimento. */
export function documentExpiryEvents(docs: AgendaExpiringDocument[], window: AgendaWindow): CalendarEvent[] {
  const base = (doc: AgendaExpiringDocument) => ({
    event_type: "vencimento_documento",
    event_time: null,
    color: eventTypeColors.vencimento_documento,
    isPreset: false,
    client_id: doc.clientId,
  });
  return docs.flatMap((doc): CalendarEvent[] => {
    const expiry = doc.data_vencimento.slice(0, 10);
    const reminders = reminderDates(doc.data_vencimento, doc.kind)
      .filter((r) => inAgendaWindow(r.date, window))
      .map((r) => ({
        ...base(doc),
        id: `docexp_${doc.id}_${r.label}`,
        title: `🛂 ${doc.documentLabel} de ${doc.travelerName} vence em ${formatBrDate(doc.data_vencimento)}`,
        description: `Avisar ${doc.clientName} com ${r.label} de antecedência sobre a renovação.`,
        event_date: r.date,
      }));
    if (!parseLocalDate(expiry) || !inAgendaWindow(expiry, window)) return reminders;
    return [
      ...reminders,
      {
        ...base(doc),
        id: `docexp_${doc.id}_vencimento`,
        title: `🛂 Vence hoje: ${doc.documentLabel} de ${doc.travelerName}`,
        description: `Último dia de validade do documento (cliente ${doc.clientName}).`,
        event_date: expiry,
      },
    ];
  });
}

/** Itens calculados não são registros da agenda: abrem só para leitura. */
export const isProjectedAgendaEvent = (id: string) => /^(trip|docexp|birthday)_/.test(id);
