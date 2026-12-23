import { isCurtiSiteHostname } from "./agencyDomains";

/**
 * Endereços do site antigo (WordPress) da Curti Viagens que ainda aparecem na
 * busca. Lista EXATA: nenhum padrão amplo (ex.: `/tag/*`), para não atingir
 * páginas atuais. Vale só para curtiviagens.com.br (com e sem www).
 */
export const CURTI_LEGACY_REDIRECT_FROM = "/orlando";
export const CURTI_LEGACY_REDIRECT_TO = "/ingressos-orlando";

export const CURTI_DISCONTINUED_PATHS: readonly string[] = [
  "/3o-e-4o-hospede-de-graca-em-cruzeiros-da-msc",
  "/gol-inaugura-voo-direto-para-aruba/feed",
  "/epic-universe-ja-tem-data-de-abertura",
  "/tag/paises-que-exigem-seguro-viagem",
  "/pacotes-com-saida-de-campinas",
  "/canada-e-seus-encantos",
  "/tag/ferias-de-julho-no-nordeste",
  "/tag/costa-do-sauipe-all-inclusive",
  "/colombia-passa-a-exigir-seguro-viagem",
  "/tag/ingressos-novo-parque-orlando",
  "/tag/ferias-com-all-inclusive",
  "/tag/temporada-brasileira-de-cruzeiros",
  "/tag/visto-para-viajar",
  "/tag/vila-gale-mares",
  "/tag/ferias-julho-familia",
  "/chile-um-pais-incrivel",
  "/experiencia-unica-pela-amazonia",
  "/tag/viagem-chile",
  "/tag/new-york",
  "/tag/promocao-msc",
  "/tag/disney-viajar",
  "/tag/msc-musica",
  "/tag/msc-divina",
  "/tag/colombia",
  "/tag/viracopos",
];

function cleanPath(path: string): string {
  return ((path || "/").split("?")[0].split("#")[0].replace(/\/+$/, "") || "/").toLowerCase();
}

export type CurtiLegacyKind = "redirect" | "discontinued" | null;

/** Classifica um caminho antigo da Curti; `null` para qualquer outro site ou página. */
export function curtiLegacyPathKind(hostname: string | null | undefined, path: string): CurtiLegacyKind {
  if (!isCurtiSiteHostname(hostname)) return null;
  const clean = cleanPath(path);
  if (clean === CURTI_LEGACY_REDIRECT_FROM) return "redirect";
  return CURTI_DISCONTINUED_PATHS.includes(clean) ? "discontinued" : null;
}
