export const FLIGHT_SEARCH_PILOT_PATH = "/passagens-aereas";
export const FLIGHT_SEARCH_PILOT_FRAME = "/pilotos/voo-hotel/index.html";

/** A vitrine técnica não ativa menus nem rotas em domínios de agências. */
export function flightSearchPilotEnabled(isDev: boolean, hostname: string) {
  return isDev && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}
