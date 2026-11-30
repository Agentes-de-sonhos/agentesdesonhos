import { differenceInCalendarDays } from "date-fns";
import type {
  ExtraDestination,
  ItineraryFormData,
  JourneyPeriod,
  TransportMode,
  TravelInterest,
  TripProfile,
} from "@/types/itinerary";

/** Briefing estruturado do novo assistente de roteiros (versão 1). */
export type BriefingPace = "tranquilo" | "equilibrado" | "intenso";
export type BriefingInvestment = "economico" | "conforto" | "premium" | "a_definir";
export type BriefingInterest =
  | "cultura" | "natureza" | "parques" | "compras" | "shows" | "esportes" | "gastronomia" | "outro";
export type BriefingTransport = TransportMode | "a_definir";
export type LodgingMode = "definido" | "sugestoes" | "a_definir";
export type TimeKnowledge = "horario" | "periodo" | "a_definir";

export interface BriefingStage {
  city: string;
  nights: number;
  /** Transporte vindo da etapa anterior (ignorado na primeira). */
  transportFromPrevious: BriefingTransport;
  transferTime?: string;
  lodging: { mode: LodgingMode; hotel?: string };
}

export interface BriefingJourney {
  mode: TimeKnowledge;
  time?: string;
  period?: "manha" | "tarde" | "noite";
  place?: string;
}

export interface BriefingCommitment {
  description: string;
  date?: string;
  time?: string;
}

export interface ItineraryBriefing {
  version: 1;
  client: { id: string; name: string } | null;
  origin: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  adults: number;
  children: { age: number | null }[];
  stages: BriefingStage[];
  mustInclude: string;
  avoid: string;
  essentialRequest: string;
  commitments: BriefingCommitment[];
  pace: BriefingPace;
  investment: {
    level: BriefingInvestment;
    amount?: number;
    currency?: "BRL" | "USD" | "EUR";
    per?: "pessoa" | "grupo";
    covers?: string;
  };
  interests: BriefingInterest[];
  otherInterest?: string;
  details: { occasion?: string; accessibility?: string; breaks?: string; notes?: string };
  arrival: BriefingJourney;
  departure: BriefingJourney;
}

export const PACE_OPTIONS: { value: BriefingPace; label: string; hint: string }[] = [
  { value: "tranquilo", label: "Tranquilo", hint: "Poucas atividades e tempo livre" },
  { value: "equilibrado", label: "Equilibrado", hint: "Passeios com pausas" },
  { value: "intenso", label: "Intenso", hint: "Aproveitar cada período" },
];

export const INVESTMENT_OPTIONS: { value: BriefingInvestment; label: string }[] = [
  { value: "economico", label: "Econômico" },
  { value: "conforto", label: "Conforto" },
  { value: "premium", label: "Premium" },
  { value: "a_definir", label: "A definir" },
];

export const INTEREST_OPTIONS: { value: BriefingInterest; label: string }[] = [
  { value: "cultura", label: "Cultura e museus" },
  { value: "natureza", label: "Natureza" },
  { value: "parques", label: "Parques" },
  { value: "compras", label: "Compras" },
  { value: "shows", label: "Shows e espetáculos" },
  { value: "esportes", label: "Esportes" },
  { value: "gastronomia", label: "Gastronomia" },
  { value: "outro", label: "Outro" },
];

export function parseYmd(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Noites do período (ida → volta). */
export function tripNights(startDate: string, endDate: string): number {
  const s = parseYmd(startDate);
  const e = parseYmd(endDate);
  if (!s || !e) return 0;
  return Math.max(0, differenceInCalendarDays(e, s));
}

/**
 * Diferença entre as noites do período e as distribuídas nas etapas.
 * Positivo = noites a distribuir; negativo = noites a mais.
 * Com uma única etapa, ela recebe todas as noites automaticamente.
 */
export function nightsBalance(b: Pick<ItineraryBriefing, "startDate" | "endDate" | "stages">): number {
  const total = tripNights(b.startDate, b.endDate);
  if (b.stages.length <= 1) return 0;
  const used = b.stages.reduce((sum, s) => sum + (Number.isFinite(s.nights) ? s.nights : 0), 0);
  return total - used;
}

export function nightsBalanceMessage(balance: number): string | null {
  if (balance === 0) return null;
  const n = Math.abs(balance);
  const word = n === 1 ? "noite" : "noites";
  return balance > 0 ? `Falta distribuir ${n} ${word}` : `Há ${n} ${word} a mais que o período`;
}

const PACE_TO_LEGACY = { tranquilo: "leve", equilibrado: "moderado", intenso: "intenso" } as const;
const INVESTMENT_TO_LEGACY = { economico: "economico", conforto: "conforto", premium: "luxo", a_definir: "conforto" } as const;
const INTEREST_TO_LEGACY: Partial<Record<BriefingInterest, TravelInterest>> = {
  cultura: "cultura_historia",
  natureza: "natureza",
  parques: "parques_tematicos",
  compras: "compras",
  shows: "vida_noturna",
  esportes: "esportes",
  gastronomia: "gastronomia",
};

export function deriveTripType(adults: number, children: { age: number | null }[]): TripProfile {
  if (children.length > 0) {
    return children.some((c) => c.age !== null && c.age <= 5) ? "familia_crianca_pequena" : "familia";
  }
  if (adults === 1) return "solo";
  if (adults === 2) return "casal";
  return "grupo_amigos";
}

function journeyPeriod(j: BriefingJourney): JourneyPeriod | undefined {
  if (j.mode === "periodo") return j.period;
  if (j.mode === "horario" && j.time) {
    const h = Number(j.time.split(":")[0]);
    if (!Number.isFinite(h)) return undefined;
    if (h < 6) return "madrugada";
    if (h < 12) return "manha";
    if (h < 18) return "tarde";
    return "noite";
  }
  return undefined;
}

/** Converte o briefing no formato aceito pela geração atual (compatível com roteiros antigos). */
export function briefingToFormData(b: ItineraryBriefing): ItineraryFormData {
  const start = parseYmd(b.startDate)!;
  const end = parseYmd(b.endDate)!;
  const [first, ...rest] = b.stages;
  const extraDestinations: ExtraDestination[] = rest.map((s) => ({
    city: s.city,
    kind: "extensao",
    nights: s.nights,
    transportFromPrevious: s.transportFromPrevious === "a_definir" ? "outro" : s.transportFromPrevious,
  })) as ExtraDestination[];
  const interests = Array.from(
    new Set(b.interests.map((i) => INTEREST_TO_LEGACY[i]).filter(Boolean) as TravelInterest[]),
  );
  const arrivalPeriod = journeyPeriod(b.arrival);
  const departurePeriod = journeyPeriod(b.departure);
  return {
    clientId: b.client?.id,
    clientName: b.client?.name,
    origin: b.origin || undefined,
    destination: first?.city ?? "",
    startDate: start,
    endDate: end,
    travelersCount: b.adults + b.children.length,
    adultsCount: b.adults,
    childrenCount: b.children.length,
    tripType: deriveTripType(b.adults, b.children),
    budgetLevel: INVESTMENT_TO_LEGACY[b.investment.level],
    interests,
    travelPace: PACE_TO_LEGACY[b.pace],
    arrivalInfo: arrivalPeriod ? { transport: "aviao", period: arrivalPeriod } : undefined,
    departureInfo: departurePeriod ? { transport: "aviao", period: departurePeriod } : undefined,
    extraDestinations: extraDestinations.length ? extraDestinations : undefined,
    briefing: b,
  };
}

/** Consequências das informações em aberto, em linguagem simples. */
export function openLogisticsNotes(b: ItineraryBriefing): string[] {
  const notes: string[] = [];
  if (b.arrival.mode === "a_definir") notes.push("Como o horário de chegada está em aberto, o primeiro dia ficará flexível.");
  if (b.departure.mode === "a_definir") notes.push("Como o retorno está em aberto, o último dia terá atividades leves e próximas.");
  b.stages.forEach((s) => {
    if (s.lodging.mode === "a_definir" && s.city)
      notes.push(`Sem hotel em ${s.city}, os passeios serão organizados por regiões convenientes.`);
  });
  b.stages.slice(1).forEach((s) => {
    if (s.transportFromPrevious === "a_definir" && s.city)
      notes.push(`O transporte até ${s.city} está a definir; o dia da troca terá programação leve.`);
  });
  if (b.children.some((c) => c.age === null))
    notes.push("Com idade de criança a definir, atividades com restrição etária ficarão condicionais.");
  return notes;
}

export function emptyBriefing(): ItineraryBriefing {
  return {
    version: 1,
    client: null,
    origin: "",
    startDate: "",
    endDate: "",
    adults: 2,
    children: [],
    stages: [{ city: "", nights: 0, transportFromPrevious: "a_definir", lodging: { mode: "a_definir" } }],
    mustInclude: "",
    avoid: "",
    essentialRequest: "",
    commitments: [],
    pace: "equilibrado",
    investment: { level: "a_definir" },
    interests: [],
    details: {},
    arrival: { mode: "a_definir" },
    departure: { mode: "a_definir" },
  };
}

export type BriefingStep = 0 | 1 | 2;

/** Erros por campo para a etapa indicada. */
export function validateBriefingStep(b: ItineraryBriefing, step: BriefingStep): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0) {
    if (b.adults < 1) e.adults = "Informe ao menos 1 adulto";
    if (!b.startDate || !b.endDate) e.dates = "Selecione ida e volta";
    else if (tripNights(b.startDate, b.endDate) < 1) e.dates = "A volta deve ser depois da ida";
    b.stages.forEach((s, i) => {
      if (!s.city.trim()) e[`stage-${i}`] = "Informe a cidade";
    });
    if (!e.dates && nightsBalance(b) !== 0) e.nights = nightsBalanceMessage(nightsBalance(b))!;
  }
  if (step === 2) {
    if (b.arrival.mode === "horario" && !b.arrival.time) e.arrival = "Informe o horário";
    if (b.arrival.mode === "periodo" && !b.arrival.period) e.arrival = "Escolha o período";
    if (b.departure.mode === "horario" && !b.departure.time) e.departure = "Informe o horário";
    if (b.departure.mode === "periodo" && !b.departure.period) e.departure = "Escolha o período";
  }
  return e;
}
