export const TRAVEL_INSURANCE_PATH = "/seguro-viagem";

const ENABLED_INSURANCE_AGENCIES = new Set<string>();
const hostKey = (host: string) => host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");

export function travelInsurancePageMode(agencyHost: string, browserHost: string) {
  const host = hostKey(browserHost);
  if (/^id-preview--[a-f0-9-]+\.lovable\.app$/.test(host) || host === "localhost" || host === "127.0.0.1") return "preview";
  return ENABLED_INSURANCE_AGENCIES.has(host) && hostKey(agencyHost) === host ? "live" : null;
}

export const initialInsuranceQuote = { destination: "", start: "", end: "", market: "Internacional", purpose: "Lazer", ages: "", sport: "", name: "", phone: "", email: "", consent: false };
export type InsuranceQuote = typeof initialInsuranceQuote;

export function insuranceValidation(q: InsuranceQuote, step: number, today: string): string | null {
  if (step === 1) {
    if (!q.destination.trim() || !q.start || !q.end) return "Informe o destino e as datas da viagem.";
    if (q.start < today || q.end < q.start) return "Confira as datas: a partida não pode estar no passado e o retorno não pode anteceder a partida.";
  }
  if (step === 2) {
    if (!/^\s*\d{1,3}(?:\s*,\s*\d{1,3}){0,19}\s*$/.test(q.ages) || q.ages.split(",").some((age) => Number(age) > 120)) return "Informe as idades dos viajantes separadas por vírgula (ex.: 35, 32, 8).";
    if (q.purpose === "Esportes" && !q.sport.trim()) return "Informe a atividade ou modalidade.";
  }
  if (step === 3) {
    if (q.name.trim().length < 2 || !/^\+?[\d\s().-]+$/.test(q.phone) || !/^\d{10,15}$/.test(q.phone.replace(/\D/g, ""))) return "Informe seu nome e um WhatsApp válido.";
    if (q.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q.email.trim())) return "Confira o e-mail informado.";
    if (!q.consent) return "Confirme a autorização de contato para receber sua cotação.";
  }
  return null;
}

export function insurancePayload(q: InsuranceQuote) {
  const ages = q.ages.split(",").map((v) => Number(v));
  return {
    service_key: "seguro", service_label: "Seguro viagem", destination: q.destination.trim(),
    summary: `${q.market} • ${q.destination.trim()} • ${q.start} a ${q.end} • ${ages.length} viajante(s) • ${q.purpose}`,
    details: { destino: q.destination.trim(), inicio: q.start, fim: q.end, modalidade: q.market, tipo_viagem: q.purpose, idades: ages.join(", "), ...(q.purpose === "Esportes" ? { atividade: q.sport.trim() } : {}) },
    lead_name: q.name.trim(), lead_phone: q.phone.trim(), lead_email: q.email.trim() || undefined, preferred_channel: "WhatsApp", consent: q.consent, consent_version: "v1",
  };
}
