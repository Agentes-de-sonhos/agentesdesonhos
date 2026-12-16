/** Shared conversation draft for "Criar roteiro com IA": pure validation, no writes. */
export const ITINERARY_AI = {
  transports: ["aviao", "carro", "trem", "onibus", "transfer", "cruzeiro", "outro", "a_definir"],
  lodging: ["definido", "sugestoes", "a_definir"],
  paces: ["tranquilo", "equilibrado", "intenso"],
  investments: ["economico", "conforto", "premium", "a_definir"],
  interests: ["cultura", "natureza", "parques", "compras", "shows", "esportes", "gastronomia", "outro"],
  timeModes: ["horario", "periodo", "a_definir"],
  periods: ["manha", "tarde", "noite"],
} as const;

type Of<K extends keyof typeof ITINERARY_AI> = (typeof ITINERARY_AI)[K][number];
export type ItineraryAiJourney = { mode: Of<"timeModes">; time: string; period: Of<"periods"> | ""; place: string };
export type ItineraryAiStage = { city: string; nights: number; transport: Of<"transports">; lodging: Of<"lodging">; hotel: string; why: string };
export type ItineraryAiDraft = {
  origin: string; start_date: string; end_date: string; adults: number; children_ages: (number | null)[];
  stages: ItineraryAiStage[];
  must_include: string; avoid: string; essential_request: string;
  commitments: { description: string; date: string; time: string }[];
  pace: Of<"paces">; investment: Of<"investments">; interests: Of<"interests">[]; other_interest: string;
  occasion: string; accessibility: string; breaks: string; notes: string;
  arrival: ItineraryAiJourney; departure: ItineraryAiJourney;
  outline: { title: string; detail: string }[]; insights: string[]; questions: string[];
};

/** 30 calendar days, counting both ends. */
export const MAX_ITINERARY_NIGHTS = 29;
export const MAX_ITINERARY_TRAVELERS = 50;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {});
const list = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? v as T : fallback);

/** A real calendar day in YYYY-MM-DD, otherwise empty. */
export function validDay(v: unknown): string {
  if (typeof v !== "string") return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? v : "";
}

/** Nights between two valid days; negative when the return precedes the departure. */
export function draftNights(start: string, end: string): number {
  if (!validDay(start) || !validDay(end)) return 0;
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000);
}

function journey(v: unknown): ItineraryAiJourney {
  const j = obj(v), time = typeof j.time === "string" && TIME.test(j.time) ? j.time : "";
  const period = pick(j.period, ITINERARY_AI.periods, "" as Of<"periods">) as Of<"periods"> | "";
  let mode = pick(j.mode, ITINERARY_AI.timeModes, "a_definir");
  // A mode without its value would block the generator: fall back to "open".
  if ((mode === "horario" && !time) || (mode === "periodo" && !period)) mode = "a_definir";
  return { mode, time: mode === "horario" ? time : "", period: mode === "periodo" ? period : "", place: str(j.place, 120) };
}

export function validateItineraryDraft(input: unknown): ItineraryAiDraft {
  const r = obj(input);
  const start_date = validDay(r.start_date), end_date = validDay(r.end_date);
  const stages = list(r.stages, 8).map((raw): ItineraryAiStage => {
    const s = obj(raw), hotel = str(s.hotel, 200);
    const lodging = pick(s.lodging, ITINERARY_AI.lodging, "a_definir");
    return {
      city: str(s.city, 200),
      nights: typeof s.nights === "number" && Number.isFinite(s.nights) ? Math.min(60, Math.max(0, Math.floor(s.nights))) : 0,
      transport: pick(s.transport, ITINERARY_AI.transports, "a_definir"),
      // "definido" only with a named hotel; never keep a hotel under another mode.
      lodging: lodging === "definido" && !hotel ? "a_definir" : lodging,
      hotel: lodging === "definido" ? hotel : "",
      why: str(s.why, 400),
    };
  }).filter(s => s.city);
  // A single base receives every night of the period.
  if (stages.length === 1 && draftNights(start_date, end_date) > 0) stages[0].nights = draftNights(start_date, end_date);
  const adults = typeof r.adults === "number" && Number.isFinite(r.adults) ? Math.min(50, Math.max(0, Math.floor(r.adults))) : 0;
  return {
    origin: str(r.origin, 200), start_date, end_date, adults,
    children_ages: list(r.children_ages, 20).map(a => (typeof a === "number" && a >= 0 && a <= 17 ? Math.floor(a) : null)),
    stages,
    must_include: text(r.must_include, 1500), avoid: text(r.avoid, 1500), essential_request: str(r.essential_request, 300),
    commitments: list(r.commitments, 10).map(raw => {
      const c = obj(raw);
      return { description: str(c.description, 300), date: validDay(c.date), time: typeof c.time === "string" && TIME.test(c.time) ? c.time : "" };
    }).filter(c => c.description),
    pace: pick(r.pace, ITINERARY_AI.paces, "equilibrado"),
    investment: pick(r.investment, ITINERARY_AI.investments, "a_definir"),
    interests: [...new Set(list(r.interests, 8).filter((i): i is Of<"interests"> => ITINERARY_AI.interests.includes(i as Of<"interests">)))],
    other_interest: str(r.other_interest, 200),
    occasion: str(r.occasion, 300), accessibility: str(r.accessibility, 500), breaks: str(r.breaks, 500), notes: text(r.notes, 600),
    arrival: journey(r.arrival), departure: journey(r.departure),
    outline: list(r.outline, 20).map(raw => { const o = obj(raw); return { title: str(o.title, 120), detail: str(o.detail, 500) }; }).filter(o => o.title),
    insights: list(r.insights, 8).map(i => str(i, 400)).filter(Boolean),
    questions: list(r.questions, 4).map(q => str(q, 300)).filter(Boolean),
  };
}

/** What still blocks the generation, in the agent's words. */
export function itineraryAiMissing(d: ItineraryAiDraft, clientId?: string | null): string[] {
  const out: string[] = [];
  if (!clientId) out.push("Selecione o cliente do roteiro.");
  if (!d.stages.length) out.push("Falta definir ao menos uma cidade.");
  if (!d.start_date || !d.end_date) out.push("Faltam as datas de ida e volta.");
  else if (draftNights(d.start_date, d.end_date) < 1) out.push("A volta precisa ser depois da ida.");
  // Same ceilings as the itinerary generator, so a confirmed preview is never refused there.
  else if (draftNights(d.start_date, d.end_date) > MAX_ITINERARY_NIGHTS) out.push("O roteiro aceita viagens de até 30 dias. Divida a viagem em dois roteiros.");
  else if (d.stages.length > 1) {
    const balance = draftNights(d.start_date, d.end_date) - d.stages.reduce((n, s) => n + s.nights, 0);
    if (balance > 0) out.push(`Falta distribuir ${balance} ${balance === 1 ? "noite" : "noites"} entre as cidades.`);
    if (balance < 0) out.push(`Há ${-balance} ${balance === -1 ? "noite" : "noites"} a mais que o período.`);
  }
  if (d.adults < 1) out.push("Informe quantos adultos viajam.");
  if (d.adults + d.children_ages.length > MAX_ITINERARY_TRAVELERS) out.push("O roteiro aceita até 50 viajantes.");
  return out;
}
