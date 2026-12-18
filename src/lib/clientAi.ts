import { supabase } from "@/integrations/supabase/client";
import type { ClientAiClient, ClientAiDraft, ClientAiPerson } from "../../supabase/functions/client-ai-compose/draft";
export { validateClientAiDraft, clientAiIssues, isValidCpf, MAX_AI_CLIENTS } from "../../supabase/functions/client-ai-compose/draft";
export type { ClientAiClient, ClientAiDraft, ClientAiPerson } from "../../supabase/functions/client-ai-compose/draft";

export type ExistingClientMatch = { clientId: string; existingName: string; by: "email" | "phone" };

const digits = (s: string) => s.replace(/\D/g, "");
/** Same number with and without the Brazilian country code. */
function phoneVariants(phone: string): string[] {
  const d = digits(phone);
  if (d.length < 10) return [];
  return d.startsWith("55") && d.length > 11 ? [d, d.slice(2)] : [d, `55${d}`];
}

/** Clients of this agency that already use an e-mail or phone from the preview (read only). */
export async function findExistingClients(draft: ClientAiDraft, ownerId: string): Promise<ExistingClientMatch[]> {
  const emails = [...new Set(draft.clients.map(c => c.email).filter(Boolean))];
  const phones = [...new Set(draft.clients.flatMap(c => phoneVariants(c.phone)))];
  const found: ExistingClientMatch[] = [];
  if (emails.length) {
    const { data, error } = await supabase.from("clients").select("name,email").eq("user_id", ownerId).in("email", emails);
    if (error) throw error;
    for (const row of data || []) for (const c of draft.clients) if (c.email && c.email === row.email) found.push({ clientId: c.id, existingName: row.name, by: "email" });
  }
  if (phones.length) {
    const { data, error } = await supabase.from("clients").select("name,phone_normalized").eq("user_id", ownerId).in("phone_normalized", phones);
    if (error) throw error;
    for (const row of data || []) for (const c of draft.clients) {
      if (phoneVariants(c.phone).includes(row.phone_normalized || "") && !found.some(f => f.clientId === c.id)) found.push({ clientId: c.id, existingName: row.name, by: "phone" });
    }
  }
  return found;
}

export type ClientSavePlan = { ids: Record<string, string>; created: Set<string> };
export function newClientSavePlan(): ClientSavePlan { return { ids: {}, created: new Set() }; }

const birthParts = (date: string) => date ? date.split("-").map(Number) : [null, null, null];
const hasDocs = (p: ClientAiPerson) => !!(p.cpf || p.passport || p.passport_expiry || p.birth_date);

/** Next birthday as an Agenda event, the same rule as the manual form. */
export function birthdayEventDate(day: number, month: number, now = new Date()): string {
  const year = new Date(now.getFullYear(), month - 1, day) < now ? now.getFullYear() + 1 : now.getFullYear();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function travelerRow(plan: ClientSavePlan, p: ClientAiPerson, c: ClientAiClient, userId: string, holder: boolean) {
  plan.ids[`t:${p.id}`] ||= crypto.randomUUID();
  return {
    id: plan.ids[`t:${p.id}`], client_id: plan.ids[c.id], user_id: userId, nome_completo: p.name, is_responsavel: holder,
    data_nascimento: p.birth_date || null, cpf: p.cpf || null, passaporte: p.passport || null,
    validade_passaporte: p.passport_expiry || null, nacionalidade: p.nationality || null, observacoes: holder ? null : p.notes || null,
  };
}

/**
 * Saves the reviewed preview. Every record gets a stable id kept in `plan`, so an explicit retry
 * continues from where it stopped and never creates the same client twice.
 */
export async function saveClientAiDraft(plan: ClientSavePlan, draft: ClientAiDraft, ownerId: string, userId: string): Promise<number> {
  for (const c of draft.clients) {
    plan.ids[c.id] ||= crypto.randomUUID();
    const [year, month, day] = birthParts(c.birth_date);
    if (!plan.created.has(c.id)) {
      const { error } = await supabase.from("clients").insert({
        id: plan.ids[c.id], user_id: ownerId, name: c.name, email: c.email || null, phone: c.phone || null, city: c.city || null,
        nationality: c.nationality || null, notes: c.notes || null, status: "lead",
        birthday_day: day, birthday_month: month, birthday_year: year,
      });
      if (error) {
        const own = error.code === "23505" && /clients_pkey/.test(`${error.message} ${error.details ?? ""}`);
        if (error.code === "23505" && !own) throw new Error(`Já existe um cliente com o e-mail ${c.email}. Remova-o da prévia ou troque o e-mail.`);
        if (!own) throw error;
      }
      plan.created.add(c.id);
    }
    const travelers = [...(hasDocs(c) ? [travelerRow(plan, c, c, userId, true)] : []), ...c.travelers.map(t => travelerRow(plan, t, c, userId, false))];
    if (travelers.length) {
      const { error } = await supabase.from("travelers").upsert(travelers, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
    }
    if (day && month) {
      plan.ids[`e:${c.id}`] ||= crypto.randomUUID();
      const { error } = await supabase.from("agency_events").upsert({
        id: plan.ids[`e:${c.id}`], user_id: userId, client_id: plan.ids[c.id], title: `🎂 Aniversário: ${c.name}`,
        event_type: "aniversario", event_date: birthdayEventDate(day, month), color: "#ec4899",
      }, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
    }
  }
  return draft.clients.length;
}
