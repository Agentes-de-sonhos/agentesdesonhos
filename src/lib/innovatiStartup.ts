import { agencyHostFromLocation, normalizeHostname } from "@/lib/agencyDomains";

const INNOVATI_HOSTS = new Set(["innovati.tur.br", "www.innovati.tur.br"]);

export function isInnovatiHost(hostname: string | null): boolean {
  return INNOVATI_HOSTS.has(normalizeHostname(hostname ?? ""));
}

/** Do not show an animated opening in the agency's public internal routes. */
export function suppressInnovatiInternalLoader(): boolean {
  if (typeof window === "undefined") return false;
  const { pathname, hostname, search } = window.location;
  return pathname.replace(/\/+$/, "") !== "" &&
    isInnovatiHost(agencyHostFromLocation(hostname, search ?? ""));
}
