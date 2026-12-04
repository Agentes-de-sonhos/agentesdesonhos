import { describe, expect, it } from "vitest";
import { CURTI_VIAGENS_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import { agencyBrandInput, agencyPublicSiteBrandInput, CURTI_SITE_PRIMARY } from "@/lib/agencyDomains";
import { brandContrastRatio, resolveBrandPalette } from "@/lib/brandTheme";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";

describe("Curti public site palette", () => {
  it.each(["curtiviagens.com.br", "www.curtiviagens.com.br"])("softens buttons and kickers for %s", (hostname) => {
    const info = { ...CURTI_VIAGENS_PREVIEW_INFO, hostname };
    const palette = resolveBrandPalette(agencyPublicSiteBrandInput(info));
    expect(palette.primary).toBe(CURTI_SITE_PRIMARY);
    expect(palette.secondary).toBe(CURTI_SITE_PRIMARY);
    expect(palette.onPrimary).toBe("#FFFFFF");
    expect(brandContrastRatio(palette.primary, palette.onPrimary)).toBeGreaterThan(4.5);
    expect(siteThemeRootClass(hostname).split(" ")).toContain("wl-curti-official");
    expect(agencyBrandInput(info).primary).toBe(info.primary_color);
  });

  it.each(["www.shoppingviagens.com.br", "www.essyatur.com.br", "www.immturismo.com.br", "briefing-20-v1.preview.local", "other.curtiviagens.com.br"])("preserves the palette for %s", (hostname) => {
    const info = { ...CURTI_VIAGENS_PREVIEW_INFO, hostname };
    expect(agencyPublicSiteBrandInput(info)).toEqual(agencyBrandInput(info));
    expect(siteThemeRootClass(hostname).split(" ")).not.toContain("wl-curti-official");
  });
});
