export const CAR_RENTAL_PATH = "/locacao-de-carro";
export const TRAVEL_INSURANCE_PATH = "/seguro-viagem";
/** Página geral de cruzeiros: vale para todos os sites, menos as agências com fluxo próprio (100 Limites). */
export const CRUISES_PATH = "/cruzeiros";
const CRUISES_EXCLUDED_AGENCY_IDS = ["9433421c-2252-4030-acab-135c03ab009e"];
const CRUISES_EXCLUDED_HOSTS = ["100limites.tur.br"];
export const CURTI_GTA_QUOTE_URL = "https://seguro.gtawlabel.com.br/CURTIVIAGENS";

// Model ready to reuse, but public activation must be explicit for each agency.
const enabledServiceLandingHosts = new Set(["shoppingviagens.com.br", "immturismo.com.br", "bagagemnamao.com.br", "curtiviagens.com.br", "kaributurismo.com.br", "bardelliviagens.com.br", "omundoemcores.com.br", "viajenamagia.com.br", "jeviagens.tur.br", "requinteturismo.com.br"]);

const normalizedHost = (value: string) => value.trim().toLowerCase().replace(/\.$/, "").replace(/^www\./, "");

export function isShoppingServiceLanding(host: string) {
  return normalizedHost(host) === "shoppingviagens.com.br";
}

export function isImmServiceLanding(host: string) {
  return normalizedHost(host) === "immturismo.com.br";
}

export function isBagagemServiceLanding(host: string) {
  return normalizedHost(host) === "bagagemnamao.com.br";
}

export function isMundoServiceLanding(host: string) {
  return normalizedHost(host) === "omundoemcores.com.br";
}

export function isCurtiServiceLanding(host: string) {
  return normalizedHost(host) === "curtiviagens.com.br";
}

export function isKaribuServiceLanding(host: string) {
  const key = normalizedHost(host);
  return key === "kaributurismo.com.br" || key === "briefing-21-v1.preview.local";
}

export function agencyServiceLandingMode(agencyHost: string, browserHost: string) {
  const host = normalizedHost(browserHost);
  if (/^id-preview--[a-f0-9-]+\.lovable\.app$/.test(host) || host === "localhost" || host === "127.0.0.1") return "preview";
  return enabledServiceLandingHosts.has(host) && normalizedHost(agencyHost) === host ? "live" : null;
}

const technicalHost = (host: string) => /^id-preview--[a-f0-9-]+\.lovable\.app$/.test(host) || host === "localhost" || host === "127.0.0.1";

export function cruisesLandingExcluded(agency: { hostname?: string | null; user_id?: string | null }) {
  return CRUISES_EXCLUDED_HOSTS.includes(normalizedHost(agency.hostname ?? "")) || CRUISES_EXCLUDED_AGENCY_IDS.includes((agency.user_id ?? "").trim().toLowerCase());
}

/** "preview" simula o envio nos endereços técnicos; "live" envia ao CRM da agência do site. */
export function cruisesLandingMode(agency: { hostname?: string | null; user_id?: string | null }, browserHost: string) {
  if (cruisesLandingExcluded(agency)) return null;
  return technicalHost(normalizedHost(browserHost)) ? "preview" : "live";
}
