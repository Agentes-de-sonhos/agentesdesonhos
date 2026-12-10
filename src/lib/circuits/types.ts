/** Modelo declarativo único para circuitos pela Europa. Cadastre um novo circuito
 * criando um arquivo de dados e registrando-o em `src/lib/circuits/index.ts`. */
import type { GroupCircuitContent } from "./groupContent";
export type CircuitInclusionIcon = "hotel" | "tours" | "meals" | "bus" | "transfer" | "guide" | "boat" | "flight" | "shield" | "sim" | "gift" | "doc";

export interface CircuitDay {
  day: number;
  weekday: string;
  title: string;
  meals?: string[];
  description: string;
  /** City where this day ends with accommodation; absent on the final day. */
  overnightCity?: string;
}

export interface CircuitTour {
  /** Literal operator material; opt-in only, leaving existing tours unchanged. */
  groupContent?: GroupCircuitContent;
  priceOnRequest?: boolean;
  /** Literal operator price lines (e.g. land + air), shown instead of the computed price. */
  priceLines?: { label: string; installments: number; amount: number; note: string }[];
  /** Opt-in: derive USD reference from the supplied BRL flyer, never alter legacy prices. */
  priceFx?: { currency: "USD"; baseRate: number; baseDate: string; markup: number };
  /** Opt-in: literal USD flyer amounts, shown in BRL with the daily rate plus markup. */
  priceUsd?: { markup: number; boardingFeeUsd?: number; financedLabel: string; accommodationSelector?: boolean; lines: { label: string; note: string; cashUsd: number; financedUsd: number }[] };
  /** Opt-in: no dated departure yet; label of the expected period used in the quote request. */
  departureOnRequest?: string;
  /** Opt-in: every section of the page sits on a plain white background. */
  allSectionsWhite?: boolean;
  /** Explicit nights per city when the itinerary cannot derive them. */
  cityNights?: Record<string, number>;
  slug: string;
  /** Perfis de site que podem abrir o circuito; ausente = todos. */
  profiles?: string[];
  /** Opt-in to the enhanced presentation and existing agency request flow. */
  enhancedPresentation?: boolean;
  badge: string;
  title: string;
  code?: string;
  operator?: string;
  duration: string;
  countries: string[];
  cities: string[];
  heroImage: string;
  heroMobileImage?: string;
  heroImageSize?: { width: number; height: number };
  heroAlt: string;
  heroCaption?: string;
  pdfUrl?: string;
  summary: string;
  currency: "EUR" | "USD" | "BRL";
  fromPrice: number;
  /** Estimativa de parcelas exibida quando há conversão válida em reais. */
  brlInstallments?: number;
  /** Entrada separada, como porcentagem do total em reais, antes de parcelar o saldo. */
  brlDownPaymentPercent?: number;
  singleSupplement?: number;
  priceNote: string;
  inclusions: { icon: CircuitInclusionIcon; title: string; text: string }[];
  /** Observação exibida separadamente, abaixo dos serviços incluídos. */
  inclusionsNote?: string;
  highlights: string[];
  hotels: { city: string; overnightCity?: string; options: string[] }[];
  hotelsNote?: string;
  itinerary: CircuitDay[];
  /** ISO dates (YYYY-MM-DD) of departures with an exclusive Brazilian guide. */
  brazilianGuideDepartures?: string[];
  departures: { month: string; days: number[] }[];
  departuresNote?: string;
  departuresTitle?: string;
  departurePrompt?: string;
  notes?: { title: string; text: string }[];
  faq: { q: string; a: string }[];
}
