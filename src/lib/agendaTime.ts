/** Regras de horário dos eventos da agenda (início e término no mesmo dia). */

function hhmm(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : "";
}

/** Mensagem de erro quando o término é inválido; null quando está tudo certo. */
export function eventTimeRangeError(start: string | null | undefined, end: string | null | undefined): string | null {
  const s = hhmm(start);
  const e = hhmm(end);
  if (!e) return null;
  if (!s) return "Informe o horário de início antes do término.";
  if (e <= s) return "O término precisa ser depois do início.";
  return null;
}

/** "09:00" ou "09:00–10:30" para exibição. */
export function formatEventTimeRange(start: string | null | undefined, end: string | null | undefined): string {
  const s = hhmm(start);
  if (!s) return "";
  const e = hhmm(end);
  return e && e > s ? `${s}–${e}` : s;
}
