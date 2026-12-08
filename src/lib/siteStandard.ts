/**
 * Padrão compartilhado de site (modelo Bagagem na Mão): mesma ordem de seções,
 * superfícies, botões, rodapé e menu, sempre com as cores de cada agência.
 * A adesão é explícita por perfil; conteúdo próprio da Bagagem (fotos, selos,
 * grupo do WhatsApp, Club Med, guiamento) nunca entra por este caminho.
 */
import type { FlightAgency } from "@/lib/immFlightSpotlight";

const STANDARD_FLIGHT_AGENCY: Record<string, FlightAgency> = {
  bagagemNaMaoOfficial: "bagagem",
  karibuBriefing21: "karibu",
  karibuOfficial: "karibu",
};

export function usesSiteStandard(profileKey?: string | null): boolean {
  return !!profileKey && profileKey in STANDARD_FLIGHT_AGENCY;
}

/** Vitrine de bloqueios aéreos usada pela home padronizada do perfil. */
export function standardFlightAgency(profileKey?: string | null): FlightAgency | undefined {
  return profileKey ? STANDARD_FLIGHT_AGENCY[profileKey] : undefined;
}
