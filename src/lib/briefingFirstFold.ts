import { isJeOfficialHost } from "@/lib/jeViagensReview";

/** Shared first fold: exact preview and released tenant hosts. */
const SHARED_FIRST_FOLD_HOSTS = new Set([
  "briefing-13-v1.preview.local", // Dream Trip
  "briefing-26-v1.preview.local", // Requinte
  "briefing-27-v1.preview.local", // Viaje na Magia
  "briefing-30-v1.preview.local", // JE
]);

export const BRIEFING_REQUEST_TITLE = "Por onde você quer começar?";
const isRequinteHost = (hostname: string) => hostname === "requinteturismo.com.br" || hostname === "www.requinteturismo.com.br";
export function usesBriefingFirstFold(hostname: string, presentation = true) {
  return presentation ? SHARED_FIRST_FOLD_HOSTS.has(hostname) :
    hostname === "viajenamagia.com.br" || hostname === "www.viajenamagia.com.br" || isJeOfficialHost(hostname) || isRequinteHost(hostname);
}

/** Same CTA as the official Viaje na Magia site, on the other three previews only. */
export const usesStandardBriefingRequest = (hostname?: string | null) =>
  hostname === "briefing-13-v1.preview.local" ||
  hostname === "briefing-26-v1.preview.local" ||
  hostname === "briefing-30-v1.preview.local" ||
  (typeof hostname === "string" && (isJeOfficialHost(hostname) || isRequinteHost(hostname)));
