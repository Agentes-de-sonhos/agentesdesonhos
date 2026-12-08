/**
 * Resumo semanal (aniversários + documentos a vencer), exibido no primeiro
 * acesso da semana. Datas sempre no fuso local, normalizadas à meia-noite.
 */
import { daysUntil } from "@/lib/documentExpiry";

/** Aniversariantes dos próximos 7 dias (hoje incluso). */
export const BIRTHDAY_WINDOW_DAYS = 7;
/** Documentos que vencem nos próximos 15 dias (hoje incluso). */
export const DOCUMENT_WINDOW_DAYS = 15;

function localMidnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Segunda-feira da semana de `now`, em "YYYY-MM-DD". */
export function weekStartIso(now: Date = new Date()): string {
  const today = localMidnight(now);
  const sinceMonday = (today.getDay() + 6) % 7;
  return toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - sinceMonday));
}

/** Meses (1-12) tocados pela janela de aniversários, para filtrar a consulta. */
export function birthdayWindowMonths(now: Date = new Date(), windowDays = BIRTHDAY_WINDOW_DAYS): number[] {
  const today = localMidnight(now);
  const months = new Set<number>();
  for (let i = 0; i <= windowDays; i++) {
    months.add(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i).getMonth() + 1);
  }
  return [...months];
}

export interface BirthdayClient {
  id: string;
  name: string;
  phone: string | null;
  birthday_day: number | null;
  birthday_month: number | null;
  birthday_year: number | null;
}

export interface UpcomingBirthday {
  id: string;
  name: string;
  phone: string | null;
  /** Data do aniversário nesta ocorrência. */
  date: Date;
  daysAway: number;
  /** Idade que a pessoa completa; null quando o ano não foi informado. */
  turning: number | null;
}

export function upcomingBirthdays(
  clients: BirthdayClient[],
  now: Date = new Date(),
  windowDays = BIRTHDAY_WINDOW_DAYS,
): UpcomingBirthday[] {
  const today = localMidnight(now);
  const result: UpcomingBirthday[] = [];
  for (const c of clients) {
    if (!c.birthday_day || !c.birthday_month) continue;
    let date = new Date(today.getFullYear(), c.birthday_month - 1, c.birthday_day);
    if (date.getTime() < today.getTime()) {
      date = new Date(today.getFullYear() + 1, c.birthday_month - 1, c.birthday_day);
    }
    const daysAway = Math.round((date.getTime() - today.getTime()) / 86_400_000);
    if (daysAway > windowDays) continue;
    result.push({
      id: c.id,
      name: c.name,
      phone: c.phone,
      date,
      daysAway,
      turning: c.birthday_year ? date.getFullYear() - c.birthday_year : null,
    });
  }
  return result.sort((a, b) => a.daysAway - b.daysAway || a.name.localeCompare(b.name));
}

/** Documentos que vencem de hoje até o fim da janela (vencidos ficam fora). */
export function documentsExpiringSoon<T extends { data_vencimento: string }>(
  docs: T[],
  windowDays = DOCUMENT_WINDOW_DAYS,
): T[] {
  return docs.filter((d) => {
    const days = daysUntil(d.data_vencimento);
    return days !== null && days >= 0 && days <= windowDays;
  });
}

export function daysAwayLabel(days: number): string {
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";
  return `em ${days} dias`;
}

export function birthdayWhatsappMessage(name: string): string {
  const first = name.trim().split(/\s+/)[0] || name;
  return `Olá, ${first}! Feliz aniversário! 🎉 Desejamos um novo ano cheio de saúde, alegrias e muitas viagens inesquecíveis.`;
}
