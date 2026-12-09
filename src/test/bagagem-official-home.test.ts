import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { whatsappGroupUrlFor } from "@/components/whitelabel/WhatsappGroupInvite";
import { BRAZIL_RESORTS } from "@/components/resorts-brasil/resortsData";
import { resolveSections, sectionOverrideEnabled } from "@/lib/agencySiteConfig";

describe("Bagagem na Mão no domínio oficial", () => {
  it.each(["bagagemnamao.com.br", "www.bagagemnamao.com.br"])("aplica os ajustes somente a %s", (host) => {
    const profile = resolveSiteProfile(host);
    expect(profile.key).toBe("bagagemNaMaoOfficial");
    expect(siteThemeRootClass(host)).toContain("wl-bagagem-official");
    const specialties = profile.headerNav?.find(item => item.label === "Especialidades")?.children;
    const orlando = specialties?.find(item => item.label === "Orlando");
    expect(orlando?.children?.map(item => item.label)).toEqual(["Disney", "Guiamento remoto nos parques da Disney", "Universal", "Parques e experiências"]);
    expect(specialties?.map(item => item.label)).toEqual(["Orlando", "Cruzeiros", "Grupos Elas Viajam 2027", "Grupo Japão 2027", "Resorts no Brasil", "Club Med na Neve"]);
    const cruises = specialties?.find(item => item.label === "Cruzeiros")?.children;
    expect(cruises?.map(item => item.label)).toEqual(["Disney Cruise Line", "Temporada Brasileira 2026/2027"]);
    expect(cruises?.[0].children).toHaveLength(8);
    expect(profile.hero).toHaveLength(3);
    expect(profile.hero?.[2]).toMatchObject({ title: "A Europa no seu ritmo", image: "bagagemPisaHero" });
    expect(profile.hero?.[2]?.imageCredit).toBeUndefined();
    expect(profile.destinations).toHaveLength(6);
    expect(profile.destinations?.find(item => item.key === "europa")?.image).toBe("bagagemPisa");
    expect(profile.destinations?.find(item => item.key === "parques")?.image).toBe("bagagemCasteloCinderela");
    expect(profile.destinations?.find(item => item.key === "elas-viajam-mendoza")?.href).toBe("/circuitos/mendoza-vendimia-2027");
    expect(profile.heroPresentation?.actionsPlacement).toBe("right");
    expect(profile.requestCenter).toMatchObject({ title: "O que você deseja planejar?", submitLabel: "Solicitar" });
    expect(resolveSections(profile.sections).slice(0, 3).map(section => section.key)).toEqual(["flights", "offers", "blog"]);
    expect(profile.sections?.modules).toEqual({ enabled: true, order: 2.5 });
    expect(profile.clubMedSnowHome?.enabled).toBe(true);
    expect(sectionOverrideEnabled(profile.sections?.newsletter)).toBe(true);
    expect(profile.newsletterMedia?.src).toMatch(/marcia-cruzeiro/);
    expect(profile.socialStrip?.links).toContainEqual({ network: "instagram", url: "https://www.instagram.com/bagagemnamaoviagens/" });
    expect(isUniversalLandingEnabled(host)).toBe(true);
    expect(profile.destinations?.find((item) => item.key === "canada")?.image).toBe("bagagemCanada");
    expect(profile.destinations?.find((item) => item.key === "resorts-all-inclusive")).toMatchObject({ title: "Iberostar Waves Bahia", href: "/resorts-brasil/iberostar-bahia" });
    expect(BRAZIL_RESORTS.some(({ slug }) => slug === "iberostar-bahia")).toBe(true);
    expect(profile.authority?.companies?.items).toHaveLength(5);
    expect(profile.whatsappChannels).toBeUndefined();
    expect(whatsappGroupUrlFor(host)).toBeNull();
  });

  it("não altera a prévia antiga nem habilita Universal nela", () => {
    const host = "briefing-19-v1.preview.local";
    expect(resolveSections(resolveSiteProfile(host).sections).some(section => section.key === "flights" || section.key === "blog")).toBe(false);
    expect(sectionOverrideEnabled(resolveSiteProfile(host).sections?.newsletter)).toBe(false);
    expect(resolveSiteProfile(host).headerNav).toBeUndefined();
    expect(resolveSiteProfile(host).clubMedSnowHome?.enabled).not.toBe(true);
    expect(resolveSiteProfile(host).whatsappChannels?.group).toBeTruthy();
    expect(siteThemeRootClass(host)).not.toContain("wl-bagagem-official");
    expect(isUniversalLandingEnabled(host)).toBe(false);
  });
});
