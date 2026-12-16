/** Shared first fold: four named preview fixtures and only Viaje’s official domains. */
const SHARED_FIRST_FOLD_HOSTS = new Set([
  "briefing-13-v1.preview.local", // Dream Trip
  "briefing-26-v1.preview.local", // Requinte
  "briefing-27-v1.preview.local", // Viaje na Magia
  "briefing-30-v1.preview.local", // JE
]);

export const BRIEFING_REQUEST_TITLE = "Por onde você quer começar?";
export function usesBriefingFirstFold(hostname: string, presentation = true) {
  return presentation ? SHARED_FIRST_FOLD_HOSTS.has(hostname) :
    hostname === "viajenamagia.com.br" || hostname === "www.viajenamagia.com.br";
}
