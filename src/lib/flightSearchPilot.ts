import { isImmHostname } from "./agencyDomains";

export const IMM_FLIGHT_SEARCH_PILOT_PATH = "/gestao/site/piloto-voo-hotel";

// The surrounding AgencyAdminShell already verifies the tenant session on the server.
export function canPreviewImmFlightSearch(input: {
  requestHost: string;
  portalHost: string;
  ownerId: string;
  userId?: string;
  siteLab?: boolean;
}) {
  return !input.siteLab && isImmHostname(input.requestHost) && isImmHostname(input.portalHost)
    && !!input.ownerId && input.userId === input.ownerId;
}

export const FLIGHT_SEARCH_PILOT_PATH = "/passagens-aereas";
export const FLIGHT_SEARCH_PILOT_FRAME = "/pilotos/voo-hotel/index.html";

/** A vitrine técnica não ativa menus nem rotas em domínios de agências. */
export function flightSearchPilotEnabled(isDev: boolean, hostname: string) {
  return isDev && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}
