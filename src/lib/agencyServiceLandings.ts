export const CAR_RENTAL_PATH = "/locacao-de-carro";
export const TRAVEL_INSURANCE_PATH = "/seguro-viagem";
export const CURTI_GTA_QUOTE_URL = "https://seguro.gtawlabel.com.br/CURTIVIAGENS";

// Model ready to reuse, but public activation must be explicit for each agency.
const enabledServiceLandingHosts = new Set(["dreamtripviagens.com.br", "shoppingviagens.com.br", "immturismo.com.br", "bagagemnamao.com.br", "curtiviagens.com.br", "kaributurismo.com.br", "bardelliviagens.com.br", "omundoemcores.com.br", "viajenamagia.com.br"]);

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
