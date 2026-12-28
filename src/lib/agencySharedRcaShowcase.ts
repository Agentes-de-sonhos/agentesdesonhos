import requinteJuly from "@/data/offers/rca-julho-2027-requinte-public.json";
import rcaCampaign from "@/data/offers/rca-carnaval-2027-imm-public.json";
import { offerInChannel, type PublicOffer } from "@/lib/offers";

const PREVIEW_HOSTS = new Set([26, 27, 30].map(n => `briefing-${n}-v1.preview.local`));
const HOME_PROFILES = new Set(["requinteBriefing26", "requinteOfficial", "viajeNaMagiaBriefing27", "viajeNaMagiaOfficial", "jeViagensBriefing30", "jeViagensOfficial"]);
const slugs = new Set(rcaCampaign.map(({ slug }) => slug));
export const RCA_PUBLIC_REFERENCE_HOST = "immturismo.com.br";
export const RCA_HOME_ORDER = ["offers", "flights", "destinations", "orlando", "authority", "resorts", "about"] as const;

export function usesSharedRcaHome(profileKey: string) {
  return HOME_PROFILES.has(profileKey);
}

export function isSharedRcaPreview(host: string) {
  return PREVIEW_HOSTS.has(host.toLowerCase());
}

export function isViajeRcaHost(host: string) {
  return /^(?:www\.)?viajenamagia\.com\.br$/i.test(host);
}

export function isSharedRcaOfferSlug(slug: string) {
  return slugs.has(slug);
}

export function activeRcaOffers(offers: PublicOffer[], now = Date.now()): PublicOffer[] {
  return offers.filter(o => slugs.has(o.slug) && o.status === "published" && offerInChannel(o, "ofertas")
    && (!o.publish_at || Date.parse(o.publish_at) <= now) && !!o.expires_at && Date.parse(o.expires_at) > now)
    .map(({ cta_url: _cta, ...offer }) => offer);
}

export function rcaPreviewOffers(now = Date.now()): PublicOffer[] {
  return activeRcaOffers(rcaCampaign as PublicOffer[], now);
}

// Requinte: somente o lote público de julho expressamente aprovado, sem importar
// dados privados, contatos nem redirecionar as solicitações à agência de origem.
const REQUINTE_JULY_SLUGS = new Set([
  "ferias-julho-2027-cancun", "ferias-julho-2027-punta-cana",
  "ferias-julho-2027-lisboa", "ferias-julho-2027-peru",
]);
export const isRequinteRcaHost = (host: string) => /^(?:www\.)?requinteturismo\.com\.br$/i.test(host);
export const isRequinteRcaPreview = (host: string) => host.toLowerCase() === "briefing-26-v1.preview.local";
export const isRequinteRcaSlug = (slug: string) => REQUINTE_JULY_SLUGS.has(slug);
export function activeRequinteReferenceOffers(offers: PublicOffer[], now = Date.now()): PublicOffer[] {
  return offers.filter(o => isRequinteRcaSlug(o.slug) && o.status === "published" && offerInChannel(o, "ofertas")
    && !!o.publish_at && Date.parse(o.publish_at) <= now && !!o.expires_at && Date.parse(o.expires_at) > now)
    .map(({ cta_url: _cta, ...offer }) => offer);
}
export function requintePreviewOffers(now = Date.now()): PublicOffer[] {
  return activeRequinteReferenceOffers(requinteJuly as PublicOffer[], now);
}
