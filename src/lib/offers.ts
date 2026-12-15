import { parseDestinationParts } from "./destination-parts";
import type { OfferDestinationPhoto } from "./offerDestinationPhotos";

/**
 * Regras puras do módulo Ofertas (sem rede) — usadas pelo painel e pelo site.
 * O banco continua sendo a fonte de verdade de estados, preço e isolamento.
 */

export type OfferStatus = "draft" | "scheduled" | "published" | "paused" | "expired" | "ended";
export type OfferPriceMode = "fixed" | "on_request";

export interface OfferIncludedService {
  type: string;
  name?: string | null;
  detail?: string | null;
}

/** Cópia pública sanitizada devolvida pelas funções públicas. */
export interface PublicOffer {
  slug: string;
  status: "published" | "expired" | "ended" | "paused" | "not_found";
  title?: string;
  description?: string | null;
  cover_url?: string | null;
  gallery?: string[];
  destination_photos?: OfferDestinationPhoto[];
  destination?: string | null;
  category?: string;
  service_types?: string[];
  included_services?: OfferIncludedService[];
  travel_start?: string | null;
  travel_end?: string | null;
  nights?: number | null;
  price_mode?: OfferPriceMode;
  price_from?: number | null;
  currency?: string;
  price_note?: string | null;
  base_pax?: number | null;
  max_installments?: number | null;
  installment_amount?: number | null;
  price_is_cash?: boolean | null;
  installments_use_cash_price?: boolean | null;
  compare_at_price?: number | null;
  payment_conditions?: string | null;
  publish_at?: string | null;
  expires_at?: string | null;
  channels?: string[] | null;
  image_only?: boolean;
  cta_url?: string | null;
  campaign_category?: string | null;
}

/** Campos estruturais sincronizados com o orçamento (podem ser personalizados). */
export const STRUCTURAL_FIELDS = [
  "destination",
  "travel_start",
  "travel_end",
  "nights",
  "included_services",
  "service_types",
  "price_from",
  "currency",
  "base_pax",
  "max_installments",
  "payment_conditions",
] as const;

export const STRUCTURAL_FIELD_LABELS: Record<string, string> = {
  destination: "Destino",
  travel_start: "Data de ida",
  travel_end: "Data de volta",
  nights: "Noites",
  included_services: "Serviços inclusos",
  service_types: "Tipos de serviço",
  price_from: "Preço",
  currency: "Moeda",
  base_pax: "Passageiros do valor total",
  max_installments: "Parcelas máximas",
  payment_conditions: "Condições de pagamento",
};

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  draft: "Rascunho",
  scheduled: "Agendada",
  published: "Ativa",
  paused: "Pausada",
  expired: "Expirada",
  ended: "Encerrada",
};

export const OFFER_CATEGORIES = ["Pacotes", "Pacote nacional", "Pacote internacional", "Cruzeiros", "Resorts", "Hospedagem", "Aéreo", "Ingressos", "Experiências"];

const NATIONAL_PACKAGE = "Pacote nacional";
const INTERNATIONAL_PACKAGE = "Pacote internacional";
const BRAZIL_STATES = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO";
const BRAZIL_LOCALITIES = new Set([
  "brasil", "brazil", "nordeste", "sudeste", "centro oeste",
  "rio de janeiro", "sao paulo", "brasilia", "belo horizonte", "vitoria",
  "florianopolis", "balneario camboriu", "curitiba", "foz do iguacu",
  "porto alegre", "gramado", "canela", "bonito", "caldas novas", "manaus",
  "belem", "palmas", "joao pessoa", "maceio", "maragogi", "recife", "fernando de noronha",
  "porto de galinhas", "natal", "pipa", "fortaleza", "aquiraz", "jericoacoara",
  "salvador", "praia do forte", "porto seguro", "trancoso", "arraial d ajuda",
  "ilheus", "itacare", "lencois maranhenses", "sao luis", "teresina", "aracaju",
]);
const FOREIGN_LOCALITIES = new Set([
  "angola", "argentina", "aruba", "australia", "alemanha", "austria", "bahamas", "belgica",
  "bermudas", "bolivia", "canada", "chile", "china", "colombia", "coreia do sul",
  "costa rica", "croacia", "cuba", "egito", "emirados arabes unidos", "equador",
  "espanha", "estados unidos", "eua", "franca", "grecia", "holanda", "india", "indonesia",
  "inglaterra", "irlanda", "islandia", "italia", "jamaica", "japao", "maldivas", "marrocos",
  "mexico", "noruega", "nova zelandia", "panama", "paraguai", "peru", "portugal",
  "reino unido", "republica dominicana", "singapura", "suecia", "suica", "tailandia",
  "tunisia", "turquia", "uruguai", "vietna", "africa do sul",
  "europa", "caribe", "barcelona", "madri", "madrid", "lisboa", "porto portugal",
  "paris", "londres", "mendoza", "buenos aires", "bariloche", "ushuaia", "valle nevado",
  "orlando", "miami", "nova york", "new york", "las vegas", "cancun", "punta cana",
  "machu picchu", "tokyo", "toquio", "kyoto", "osaka", "dubai", "xcaret",
]);

function normalizePackageLocation(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/['’.-]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Classify only from explicit category or destination. Neither currency, title,
 * pickup location nor photo metadata proves the scope of a package.
 */
export function publicOfferCoverBadge({ category, destination }: Pick<PublicOffer, "category" | "destination">): string | null {
  const label = category?.trim();
  if (!label) return null;
  const normalized = normalizePackageLocation(label);
  if (/^pacotes? naciona(?:l|is)$/.test(normalized)) return NATIONAL_PACKAGE;
  if (/^pacotes? internaciona(?:l|is)$/.test(normalized)) return INTERNATIONAL_PACKAGE;
  if (!/^pacotes?$/.test(normalized)) return label;

  const parts = parseDestinationParts(destination?.replace(/\(([^)]+)\)/g, ", $1"));
  const qualifiers = new Set(BRAZIL_STATES.split(" "));
  const hasBrazilianCity = parts.some(part => BRAZIL_LOCALITIES.has(normalizePackageLocation(part)));
  const scopes = parts.map(part => {
    const place = normalizePackageLocation(part);
    if (FOREIGN_LOCALITIES.has(place)) return "international";
    if (BRAZIL_LOCALITIES.has(place)) return "national";
    if (hasBrazilianCity && qualifiers.has(part)) return "national";
    // Accept compact Brazilian qualifiers like “Recife-PE” or “Natal RN”.
    const qualified = /^(.+?)[\s-]+([A-Z]{2})$/.exec(part);
    if (qualified && qualifiers.has(qualified[2]) && BRAZIL_LOCALITIES.has(normalizePackageLocation(qualified[1]))) return "national";
    return null;
  });
  // Um destino estrangeiro confirmado torna o pacote internacional, mesmo
  // se também houver trechos domésticos. Brasil explícito pode qualificar um
  // destino fora da lista, mas não pode sobrescrever um sinal contraditório.
  const explicitlyBrazil = parts.some(part => /^(brasil|brazil)$/.test(normalizePackageLocation(part)));
  if (scopes.includes("international")) return explicitlyBrazil ? null : INTERNATIONAL_PACKAGE;
  if (explicitlyBrazil && !/[+;|/]|\s+e\s+/i.test(destination ?? "")) return NATIONAL_PACKAGE;
  if (!scopes.length || scopes.includes(null)) return null;
  return NATIONAL_PACKAGE;
}

export const OFFER_CONSENT_VERSION = "oferta-v1";

export const OFFER_PRICE_NOTICE =
  "Os valores e a disponibilidade dos serviços desta oferta podem sofrer variações até a confirmação da reserva. Nossa equipe analisará sua solicitação e retornará com as condições atualizadas.";

/** Estado efetivo para exibição: publicada vencida conta como expirada antes do job. */
export function effectiveOfferStatus(
  o: { status: OfferStatus; publish_at?: string | null; expires_at?: string | null },
  now: Date = new Date(),
): OfferStatus {
  const exp = o.expires_at ? new Date(o.expires_at) : null;
  const pub = o.publish_at ? new Date(o.publish_at) : null;
  if ((o.status === "published" || o.status === "scheduled") && exp && exp < now) return "expired";
  if (o.status === "scheduled" && pub && pub <= now) return "published";
  return o.status;
}

export type OfferPanelFilter = "active" | "scheduled" | "paused" | "draft" | "history";

export function offerMatchesPanelFilter(status: OfferStatus, filter: OfferPanelFilter): boolean {
  switch (filter) {
    case "active":
      return status === "published";
    case "scheduled":
      return status === "scheduled";
    case "paused":
      return status === "paused";
    case "draft":
      return status === "draft";
    case "history":
      return status === "expired" || status === "ended";
  }
}

/** Nunca devolve "R$ 0,00": sem preço válido vira "Consulte". */
export function formatOfferPrice(price: number | null | undefined, currency = "BRL", mode: OfferPriceMode = "fixed"): string {
  if (mode === "on_request" || price == null || !Number.isFinite(Number(price)) || Number(price) <= 0) {
    return "Consulte";
  }
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: currency || "BRL" }).format(Number(price));
  } catch {
    return `${currency} ${Number(price).toFixed(2)}`;
  }
}

/** "Promoção" só aparece com valor anterior comprovadamente maior. */
export function isProvenPromotion(o: Pick<PublicOffer, "price_mode" | "price_from" | "compare_at_price">): boolean {
  return (
    o.price_mode !== "on_request" &&
    Number(o.price_from) > 0 &&
    Number(o.compare_at_price) > Number(o.price_from)
  );
}

type PricingSource = Pick<PublicOffer,
  "price_mode" | "price_from" | "currency" | "base_pax" | "price_note" | "max_installments" |
  "installment_amount" | "installments_use_cash_price" | "price_is_cash" | "payment_conditions">;

export interface OfferPricing {
  mode: OfferPriceMode;
  total: number | null;
  pax: number | null;
  perPerson: number | null;
  totalLabel: string;
  perPersonLabel: string | null;
  totalNote: string | null;
  installmentsLabel: string | null;
  headline: string | null;
  cashLine: string | null;
  basis: string | null;
  priceNote: string | null;
}

const positive = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const installmentCount = (value: unknown) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 2 && n <= 48 ? n : null;
};
const normalizePricingNote = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const cashAmountPattern = "(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{2})?|\\d+(?:[,.]\\d{2})?)(?![\\d,.]\\d)";
const moneyPattern = "(R\\$|US\\$|USD|BRL|EUR|€)\\s*" + cashAmountPattern;
function parseWrittenAmount(rawCurrency: string, amount: string, currency: string) {
  const codes: Record<string, string> = { "R$": "BRL", "US$": "USD", "€": "EUR" };
  if ((codes[rawCurrency.toUpperCase()] ?? rawCurrency.toUpperCase()) !== currency) return null;
  const parsed = amount.includes(",") ? amount.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(\.\d{3})+$/.test(amount) ? amount.replace(/\./g, "") : amount;
  return positive(parsed);
}

/** Accept only an unambiguous written installment plan (legacy imported offers). */
function documentedInstallments(conditions: string, currency: string) {
  const matches = [...conditions.matchAll(new RegExp("\\b(\\d{1,2})\\s*(?:[x×]|vezes|parcelas)\\s*(?:(?:de|x)\\s*)?" + moneyPattern, "gi"))];
  if (matches.length !== 1) return null;
  const [, count, rawCurrency, amount] = matches[0];
  return { count: installmentCount(count), amount: parseWrittenAmount(rawCurrency, amount, currency) };
}

function confirmsLegacyCash(conditions: string, currency: string, base: number | null) {
  if (base == null) return false;
  const patterns = [
    new RegExp("\\ba vista\\s*(?:[:–-]\\s*)?" + moneyPattern, "gi"),
    new RegExp(moneyPattern + "\\s+a vista\\b", "gi"),
  ];
  return patterns.some(pattern => [...conditions.matchAll(pattern)].some(([, rawCurrency, amount]) =>
    parseWrittenAmount(rawCurrency, amount, currency) === base,
  ));
}

/** Price terms are never assumed from a maximum count alone. */
/** Opt-in (IMM): one unambiguous "N% de desconto ... à vista" over a plan that adds up to the price. */
function documentedCashDiscount(normalized: string): number | null {
  if (/\b(?:juros|entrada|sinal|acrescimo|taxa de parcelamento)\b/.test(normalized)) return null;
  const all = [...normalized.matchAll(/(\d{1,2}(?:[,.]\d{1,2})?)\s*%/g)];
  const hits = [...normalized.matchAll(/(\d{1,2}(?:[,.]\d{1,2})?)\s*%\s*de desconto (?:para|no|em) pagamento a vista\b/g)];
  if (all.length !== 1 || hits.length !== 1) return null;
  const pct = Number(hits[0][1].replace(",", "."));
  return pct > 0 && pct < 50 ? pct : null;
}

export function offerPricing(o: PricingSource, opts: { cashDiscount?: boolean } = {}): OfferPricing {
  const mode = o.price_mode ?? "fixed";
  const currency = o.currency || "BRL";
  const total = mode === "on_request" ? null : positive(o.price_from);
  const rawPax = Number(o.base_pax);
  const pax = Number.isInteger(rawPax) && rawPax > 0 ? rawPax : null;
  const note = o.price_note?.trim() || "";
  const normalizedNote = normalizePricingNote(note);
  const explicitPerPerson = /\b(?:por pessoa|por passageiro|por viajante|por pax|p\/\s*pessoa)\b/.test(normalizedNote);
  const perPerson = total != null && pax != null && pax > 1 && !explicitPerPerson ? total / pax : null;
  const double = /\b(?:acomodacao|apartamento|apto\.?|quarto|cabine|ocupacao|base)\s+dupl[oa]\b/.test(normalizedNote);
  const isPerPerson = perPerson != null || explicitPerPerson;
  const basis = isPerPerson
    ? (double ? "por pessoa em acomodação dupla" : "por pessoa")
    : null;
  // Keep notes with extra material restrictions instead of merely repeating a standard basis.
  const noteOnlyBasis = /^(?:valor\s+)?(?:por pessoa|por passageiro|por viajante|por pax|p\/\s*pessoa)(?:\s+(?:em|no|na)\s+(?:acomodacao|apartamento|apto\.?|quarto|cabine|ocupacao|base)\s+dupl[oa])?[.]?$/.test(normalizedNote);
  const conditions = o.payment_conditions ?? "";
  const normalizedConditions = normalizePricingNote(conditions);
  const legacy = documentedInstallments(conditions, currency);
  const configuredCount = installmentCount(o.max_installments);
  const count = configuredCount ?? legacy?.count ?? null;
  const explicitAmount = positive(o.installment_amount);
  const legacyAmount = legacy?.count === count ? legacy?.amount ?? null : null;
  const hasEntry = /\b(?:entrada|sinal|saldo restante)\b/.test(normalizedConditions.replace(/\bsem (?:entrada|sinal)\b/g, ""));
  const hasDifferentRate = /\b(?:com juros|acrescimo|taxa de parcelamento)\b/.test(normalizedConditions);
  const canDivide = !hasEntry && !hasDifferentRate && o.installments_use_cash_price === true;
  const priceBase = perPerson ?? total;
  const cashConfirmed = o.price_is_cash === true || o.installments_use_cash_price === true ||
    confirmsLegacyCash(normalizedConditions, currency, priceBase);
  const cents = priceBase != null ? Math.round(priceBase * 100) : null;
  const computed = canDivide && count && cents && cents % count === 0 ? cents / count / 100 : null;
  const amount = explicitAmount ?? legacyAmount ?? computed;
  const installmentLabel = total != null && count && amount != null && !hasEntry
    ? `${/\bate\s+\d{1,2}\s*(?:[x×]|parcelas|vezes)/.test(normalizedConditions) ? "até " : ""}${count}× de ${formatOfferPrice(amount, currency)}`
    : null;
  const displayedPrice = formatOfferPrice(priceBase, currency, mode);
  const pct = opts.cashDiscount && !cashConfirmed && installmentLabel && count && amount != null && cents != null &&
    Math.round(amount * 100) * count === cents ? documentedCashDiscount(normalizedConditions) : null;
  const discountedCash = pct != null && cents != null
    ? `Valor à vista: ${formatOfferPrice(Math.round(cents * (100 - pct) / 100) / 100, currency)}` : null;
  return {
    mode, total, pax, perPerson,
    totalLabel: formatOfferPrice(total, currency, mode),
    perPersonLabel: perPerson != null ? displayedPrice : null,
    totalNote: perPerson != null && total != null
      ? `Total de ${formatOfferPrice(total, currency)} para ${pax} passageiros`
      : null,
    installmentsLabel: total != null && count && !installmentLabel && !hasEntry ? `Parcelamento em até ${count}×` : null,
    headline: total != null ? installmentLabel ?? displayedPrice : null,
    cashLine: installmentLabel ? discountedCash ?? `${cashConfirmed ? "À vista" : "Valor informado"}: ${displayedPrice}` : null,
    basis,
    priceNote: noteOnlyBasis ? null : note || null,
  };
}

/** Só reconhece o aviso escrito por extenso; outras notas de preço ficam como estão. */
export function offerExcludesBoardingFeesAndTaxes(note?: string | null): boolean {
  return /\bnao inclui taxas de embarque e impostos\b/.test(normalizePricingNote(note ?? ""));
}

/** "YYYY-MM-DD" → Date local (sem deslocamento de fuso). */
export function parseLocalDate(value?: string | null): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function monthKey(date?: string | null): string | null {
  const d = parseLocalDate(date);
  return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : null;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  const name = MONTHS[(m || 1) - 1] ?? "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${y}`;
}

export function formatOfferPeriod(start?: string | null, end?: string | null): string | null {
  const s = parseLocalDate(start);
  const e = parseLocalDate(end);
  const fmt = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
  if (s && e) return `${fmt(s)} a ${fmt(e)}`;
  if (s) return `A partir de ${fmt(s)}`;
  return null;
}

/** Public label for offers with a fixed departure. Keep the return date when it is known. */
/**
 * An editor can publish multiple departures as a standalone schedule line.
 * Keep the real first departure in travel_start for filters and use this line
 * for presentation only, without treating a gap between dates as a range.
 */
export function publicOfferSchedule(description?: string | null): { label: string | null; body: string | null } {
  if (!description) return { label: null, body: description ?? null };
  const lines = description.split(/\r?\n/);
  const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  for (const [index, line] of lines.entries()) {
    const match = line.trim().match(/^Saídas disponíveis:\s*((?:\d{1,2},\s*)*\d{1,2} e \d{1,2}) de ([a-zç]+) de (20\d{2})\.$/i);
    if (!match) continue;
    const month = months.indexOf(match[2].toLowerCase());
    if (month < 0) continue;
    const days = (match[1].match(/\d+/g) ?? []).map(Number);
    const max = new Date(Number(match[3]), month + 1, 0).getDate();
    if (days.some((day, i) => day < 1 || day > max || (i > 0 && day <= days[i - 1]))) continue;
    const prefix = days.slice(0, -1).join(", ");
    return {
      label: `Saídas: ${prefix} e ${days[days.length - 1]} de ${months[month]} de ${match[3]}`,
      body: lines.filter((_, i) => i !== index).join("\n").trim() || null,
    };
  }
  return { label: null, body: description };
}

export function formatOfferDeparture(start?: string | null, end?: string | null): string | null {
  const departure = parseLocalDate(start);
  if (!departure) return null;
  const returnDate = parseLocalDate(end);
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  return `Saída: ${fmt.format(departure)}${returnDate ? ` · Retorno: ${fmt.format(returnDate)}` : ""}`;
}

export interface OfferFilters {
  category?: string | null;
  destination?: string | null;
  month?: string | null;
}

/** Opções dos filtros vêm só das ofertas ativas recebidas (dinâmicas). */
export function offerFilterOptions(offers: PublicOffer[], { category, destination, month }: OfferFilters = {}) {
  // Cada lista respeita os outros dois filtros e permite trocar a própria seleção.
  const categories = filterPublicOffers(offers, { destination, month }).map(o => o.category);
  const destinations = filterPublicOffers(offers, { category, month }).map(o => o.destination?.trim());
  const months = filterPublicOffers(offers, { category, destination }).map(o => monthKey(o.travel_start));
  const distinct = (values: (string | null | undefined)[]) =>
    [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return { categories: distinct(categories), destinations: distinct(destinations), months: distinct(months) };
}

export function filterPublicOffers(offers: PublicOffer[], f: OfferFilters): PublicOffer[] {
  return offers.filter(
    (o) =>
      (!f.category || o.category === f.category) &&
      (!f.destination || (o.destination ?? "").trim() === f.destination) &&
      (!f.month || monthKey(o.travel_start) === f.month),
  );
}

/** Páginas do site onde a oferta pode aparecer. */
export const OFFER_CHANNELS = [
  { id: "ofertas", label: "Página Ofertas" },
  { id: "novembro", label: "Oportunidades de Novembro" },
  { id: "pink-friday", label: "Pink Friday" },
] as const;
export type OfferChannel = (typeof OFFER_CHANNELS)[number]["id"];

/** Ofertas sem canais informados (versões antigas) aparecem só em /ofertas. */
export function offerInChannel(o: { channels?: string[] | null }, channel: OfferChannel): boolean {
  const list = o.channels?.length ? o.channels : ["ofertas"];
  return list.includes(channel);
}

/** Dados principais da oferta encerrada levados para a Central de Solicitações. */
export function similarQuotePrefill(o: PublicOffer, today: Date = new Date()): Record<string, string> {
  const out: Record<string, string> = {};
  if (o.destination) out.destinos = o.destination;
  const start = parseLocalDate(o.travel_start);
  if (start && start > today) out.data = o.travel_start!.slice(0, 10);
  if (o.nights && o.nights > 0) out.duracao = String(o.nights + 1);
  if (o.service_types?.length) out.servicos_desejados = o.service_types.join(", ");
  return out;
}

export interface OfferRequestForm {
  lead_name: string;
  lead_phone: string;
  lead_email: string;
  adults: string;
  children: string;
  departure_city: string;
  notes: string;
  consent: boolean;
}

export const EMPTY_OFFER_REQUEST: OfferRequestForm = {
  lead_name: "",
  lead_phone: "",
  lead_email: "",
  adults: "2",
  children: "0",
  departure_city: "",
  notes: "",
  consent: false,
};

export function validateOfferRequest(v: OfferRequestForm): Record<string, string> {
  const e: Record<string, string> = {};
  if (v.lead_name.trim().length < 2) e.lead_name = "Informe seu nome completo.";
  const phone = v.lead_phone.replace(/\D/g, "");
  if (phone.length < 10 || phone.length > 15) e.lead_phone = "Informe um WhatsApp válido com DDD.";
  if (v.lead_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.lead_email.trim())) e.lead_email = "Informe um e-mail válido.";
  const a = Number(v.adults);
  if (!Number.isInteger(a) || a < 1 || a > 30) e.adults = "Informe a quantidade de adultos.";
  const c = Number(v.children);
  if (v.children === "" || !Number.isInteger(c) || c < 0 || c > 20) e.children = "Informe a quantidade de crianças.";
  if (!v.departure_city.trim()) e.departure_city = "Informe a cidade de saída.";
  if (!v.consent) e.consent = "É necessário aceitar a Política de Privacidade.";
  return e;
}
