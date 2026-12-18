/** Shared draft validation for client registration by chat: no writes, no stored documents. */
export const MAX_AI_CLIENTS = 10;
export const MAX_AI_TRAVELERS = 10;
export type ClientAiPerson = {
  id: string; name: string; birth_date: string; cpf: string; passport: string;
  passport_expiry: string; nationality: string; notes: string;
};
export type ClientAiClient = ClientAiPerson & { email: string; phone: string; city: string; travelers: ClientAiPerson[] };
export type ClientAiDraft = { clients: ClientAiClient[]; questions: string[] };

const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const text = (x: unknown, max: number) => typeof x === "string" ? x.trim().slice(0, max) : "";

export function validClientDate(x: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const [y, m, d] = x.split("-").map(Number), date = new Date(y, m - 1, d);
  return y >= 1900 && y <= 2100 && date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}
/** Accepts YYYY-MM-DD or DD/MM/YYYY; anything else is left blank rather than guessed. */
function dateText(x: unknown): string {
  const raw = text(x, 10), br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  const iso = br ? `${br[3]}-${br[2]}-${br[1]}` : raw;
  return validClientDate(iso) ? iso : "";
}
export function isValidCpf(value: string): boolean {
  const d = value.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}
function cpfText(x: unknown): string {
  const raw = text(x, 20), d = raw.replace(/\D/g, "");
  return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : raw;
}
export const isValidClientEmail = (x: string) => /^[^\s@"'(),<>]+@[^\s@"'(),<>]+\.[^\s@"'(),<>]{2,}$/.test(x);

function person(raw: unknown, fallbackId: string, ids: Set<string>): ClientAiPerson {
  if (!object(raw)) throw new Error("Pessoa inválida na prévia.");
  let id = text(raw.id, 60);
  if (!id || ids.has(id)) id = fallbackId;
  if (ids.has(id)) throw new Error("Há pessoas duplicadas na prévia.");
  ids.add(id);
  return {
    id, name: text(raw.name, 160), birth_date: dateText(raw.birth_date), cpf: cpfText(raw.cpf),
    passport: text(raw.passport, 30).toUpperCase(), passport_expiry: dateText(raw.passport_expiry),
    nationality: text(raw.nationality, 80), notes: text(raw.notes, 1000),
  };
}

export function validateClientAiDraft(raw: unknown): ClientAiDraft {
  if (!object(raw) || !Array.isArray(raw.clients)) throw new Error("Prévia de clientes inválida.");
  if (raw.clients.length > MAX_AI_CLIENTS) throw new Error(`Cadastre até ${MAX_AI_CLIENTS} clientes por conversa.`);
  const ids = new Set<string>();
  const clients = raw.clients.map((r: unknown, i): ClientAiClient => {
    if (!object(r)) throw new Error("Cliente inválido na prévia.");
    const base = person(r, `cliente-${i + 1}`, ids);
    const list = Array.isArray(r.travelers) ? r.travelers : [];
    if (list.length > MAX_AI_TRAVELERS) throw new Error(`Inclua até ${MAX_AI_TRAVELERS} acompanhantes por cliente.`);
    return {
      ...base, email: text(r.email, 160).toLowerCase(), phone: text(r.phone, 40), city: text(r.city, 120),
      travelers: list.map((t: unknown, j) => person(t, `${base.id}-acompanhante-${j + 1}`, ids)),
    };
  });
  return { clients, questions: Array.isArray(raw.questions) ? raw.questions.slice(0, 3).map(q => text(q, 300)).filter(Boolean) : [] };
}

/** What still blocks saving. Only the name is mandatory; a typed e-mail or CPF must be correct. */
export function clientAiIssues(draft: ClientAiDraft): string[] {
  const issues: string[] = [];
  if (!draft.clients.length) issues.push("Informe pelo menos um cliente.");
  const emails = new Set<string>();
  draft.clients.forEach((c, i) => {
    const who = c.name.trim() || `cliente ${i + 1}`;
    if (c.name.trim().length < 2) issues.push(`Informe o nome do cliente ${i + 1}.`);
    if (c.email) {
      if (!isValidClientEmail(c.email)) issues.push(`O e-mail de ${who} parece incorreto. Corrija ou apague.`);
      else if (emails.has(c.email)) issues.push(`Dois clientes da prévia usam o e-mail ${c.email}.`);
      emails.add(c.email);
    }
    for (const p of [c, ...c.travelers]) {
      const name = p.name.trim() || "acompanhante sem nome";
      if (p !== c && p.name.trim().length < 2) issues.push(`Informe o nome de cada acompanhante de ${who}.`);
      if (p.cpf && !isValidCpf(p.cpf)) issues.push(`O CPF de ${name} parece incorreto. Corrija ou apague.`);
    }
  });
  return [...new Set(issues)];
}
