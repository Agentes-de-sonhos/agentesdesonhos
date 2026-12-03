import type { AgencySiteNavItem } from "@/lib/agencySiteProfile";
import { isMundoSeoHost } from "@/lib/mundoSeo";

export const LUNA_AGENCY_PATH = "/cruzeiros/ncl/norwegian-luna";
export const isLunaShip = (line?: string, ship?: string) => line === "ncl" && ship === "norwegian-luna";
export const canShowAgencyLuna = (hostname?: string | null) => isMundoSeoHost(hostname ?? "");

export function withLunaSpecialty(nav: AgencySiteNavItem[], hostname?: string | null): AgencySiteNavItem[] {
  if (!canShowAgencyLuna(hostname)) return nav;
  return nav.map(item => item.label === "Especialidades" && !item.children?.some(child => child.to === LUNA_AGENCY_PATH)
    ? { ...item, children: [...(item.children ?? []), { label: "Norwegian Cruise Line", to: LUNA_AGENCY_PATH, children: [
      { label: "Navio Luna", to: LUNA_AGENCY_PATH },
    ] }] }
    : item);
}
