import type { AgencySiteProfile } from "@/lib/agencySiteProfile";
import type { AgencySiteThemeKey } from "@/lib/agencySiteTheme";
import type { AgencyImageSlot } from "@/lib/agencySiteConfig";
import type { SiteGeneratorDraft } from "@/lib/siteGenerator";

export const GENERATOR_PREVIEW_HOST = "site-generator.preview.local";
type PreviewRegistration = { profile: AgencySiteProfile; theme: AgencySiteThemeKey; images: Partial<Record<AgencyImageSlot, string>>; draft: SiteGeneratorDraft };
let active: PreviewRegistration | null = null;

/** A synthetic host on an authenticated preview route only; never an official domain. */
export function generatorPreviewContext(hostname?: string | null): PreviewRegistration | null {
  if (hostname !== GENERATOR_PREVIEW_HOST || typeof window === "undefined") return null;
  if (!/^\/admin\/gerar-sites\/previa\/[a-z0-9-]+(?:\/|$)/.test(window.location.pathname)) return null;
  const host = window.location.hostname;
  if (!(host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost") || host.startsWith("id-preview--") && host.endsWith(".lovable.app"))) return null;
  return active;
}
export function registerGeneratorPreview(value: PreviewRegistration): () => void {
  active = value;
  return () => { if (active === value) active = null; };
}