/**
 * Padrão compartilhado de site (modelo Bagagem na Mão): mesma ordem de seções,
 * superfícies, botões, rodapé e menu, sempre com as cores de cada agência.
 * A adesão é explícita por perfil; conteúdo próprio da Bagagem (fotos, selos,
 * grupo do WhatsApp, Club Med, guiamento) nunca entra por este caminho.
 */
import type { FlightAgency } from "@/lib/immFlightSpotlight";
import { BAGAGEM_DISNEY_MENU } from "@/lib/cruiseShips/disneyAgencyRelease";
import { CAR_RENTAL_PATH, CRUISES_PATH, TRAVEL_INSURANCE_PATH } from "@/lib/agencyServiceLandings";

const STANDARD_FLIGHT_AGENCY: Record<string, FlightAgency> = {
  bagagemNaMaoOfficial: "bagagem",
  karibuBriefing21: "karibu",
  karibuOfficial: "karibu",
  bardelliMundoPreview: "bardelli",
  bardelliMundoOfficial: "bardelli",
  jeViagensBriefing30: "je",
  jeViagensOfficial: "je",
  requinteBriefing26: "requinte",
  requinteOfficial: "requinte",
  blessingBriefing31: "blessing",
  viajeNaMagiaBriefing27: "viajeNaMagia",
  viajeNaMagiaOfficial: "viajeNaMagia",
};

/** Menu aprovado do padrão; o Blog só aparece depois do primeiro artigo publicado. */
export const STANDARD_HEADER_NAV = [
  { label: "Início", to: "/" },
  { label: "Destaques", to: "/#destinos" },
  { label: "Especialidades", to: "/#ingressos-orlando", children: [
    { label: "Orlando", to: "/#ingressos-orlando", children: [
      { label: "Disney", to: "/disney" },
      { label: "Universal", to: "/universal" },
      { label: "Parques e experiências", to: "/#ingressos-orlando" },
    ] },
    BAGAGEM_DISNEY_MENU,
    { label: "Resorts no Brasil", to: "/#resorts" },
    { label: "Cruzeiros Temporada Brasileira 26/27", to: "/#autoridade" },
  ] },
  { label: "Cruzeiros", to: CRUISES_PATH },
  { label: "Locação de carro", to: CAR_RENTAL_PATH },
  { label: "Seguro viagem", to: TRAVEL_INSURANCE_PATH },
  { label: "Blog", to: "/blog" },
  { label: "Sobre", to: "/#sobre", children: [
    { label: "Quem somos", to: "/#sobre" },
    { label: "Perguntas frequentes", to: "/#faq" },
  ] },
];

/** Ordem das seções da home no padrão (modelo Bagagem na Mão). */
export const STANDARD_SECTIONS = {
  flights: { enabled: true, order: 0.5 },
  offers: { enabled: true, order: 1 },
  blog: { enabled: true, order: 1.5 },
  modules: false,
  destinations: { enabled: true, order: 2 },
  orlando: { enabled: true, order: 3 },
  authority: { enabled: true, order: 4 },
  resorts: { enabled: true, order: 5 },
  about: { enabled: true, order: 6 },
  differentials: { enabled: true, order: 7 },
  concierge: { enabled: true, order: 8 },
  faq: { enabled: true, order: 9 },
  avaliacoes: false,
  newsletter: { enabled: true, order: 99 },
} as const;

export function usesSiteStandard(profileKey?: string | null): boolean {
  return !!profileKey && profileKey in STANDARD_FLIGHT_AGENCY;
}

/** Vitrine de bloqueios aéreos usada pela home padronizada do perfil. */
export function standardFlightAgency(profileKey?: string | null): FlightAgency | undefined {
  return profileKey === "dreamTripBriefing13" ? "dreamTrip" : profileKey ? STANDARD_FLIGHT_AGENCY[profileKey] : undefined;
}
