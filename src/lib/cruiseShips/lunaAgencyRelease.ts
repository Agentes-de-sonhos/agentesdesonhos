import type { AgencySiteNavItem } from "@/lib/agencySiteProfile";
import { isMundoSeoHost } from "@/lib/mundoSeo";

export const LUNA_AGENCY_PATH = "/cruzeiros/ncl/norwegian-luna";
export const isLunaShip = (line?: string, ship?: string) => line === "ncl" && ship === "norwegian-luna";
export const canShowAgencyLuna = (hostname?: string | null) => isMundoSeoHost(hostname ?? "");

const LUNA_SPECIALTY: AgencySiteNavItem = {
  label: "Norwegian Cruise Line",
  to: LUNA_AGENCY_PATH,
  children: [{ label: "Navio Luna", to: LUNA_AGENCY_PATH }],
};

function containsLuna(items: AgencySiteNavItem[] = []): boolean {
  return items.some(item => item.to === LUNA_AGENCY_PATH || containsLuna(item.children));
}

export function withLunaSpecialty(nav: AgencySiteNavItem[], hostname?: string | null): AgencySiteNavItem[] {
  if (!canShowAgencyLuna(hostname)) return nav;
  return nav.map(item => {
    if (item.label !== "Especialidades" || containsLuna(item.children)) return item;
    const children = item.children ?? [];
    const cruises = children.findIndex(child => child.label === "Cruzeiros" && child.children?.length);
    if (cruises < 0) return { ...item, children: [...children, LUNA_SPECIALTY] };
    return { ...item, children: children.map((child, index) => index === cruises
      ? { ...child, children: [...(child.children ?? []), LUNA_SPECIALTY] }
      : child) };
  });
}
