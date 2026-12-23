import { describe, expect, it } from "vitest";
import { SHOPPING_PREVIEW_INFO, SHOPPING_PREVIEW_PROFILE } from "@/lib/adsBriefingPreview";
import { resolveAgencyFaviconUrl, resolveAgencyHeaderBrandPreset, resolveAgencyLogoUrl, resolveAgencySiteLogoOverride, resolveAgencySiteLogoUrl } from "@/lib/agencySiteBrand";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { siteNavLinks } from "@/components/whitelabel/AgencySiteLayout";

describe("Shopping Viagens official site", () => {
  it.each(["shoppingviagens.com.br", "www.shoppingviagens.com.br"])("shows the transparent web logo on %s without changing the account image", hostname => {
    const logo = "https://cdn.example.com/shopping/logo.jpg";
    const profile = resolveSiteProfile(hostname);
    expect(profile.key).toBe("shoppingOfficial");
    expect(isUniversalLandingEnabled(hostname)).toBe(true);
    expect(profile.textualWordmark).toBe(false);
    expect(resolveAgencyLogoUrl({ ...SHOPPING_PREVIEW_INFO, hostname, logo_url: logo })).toBe(logo);
    expect(resolveAgencySiteLogoUrl({ ...SHOPPING_PREVIEW_INFO, hostname, logo_url: logo })).toBe("/shopping-viagens/logo-transparente.webp");
    expect(resolveAgencySiteLogoOverride(hostname)).toBe("/shopping-viagens/logo-transparente.webp");
    expect(resolveAgencyFaviconUrl({ ...SHOPPING_PREVIEW_INFO, hostname, logo_url: logo })).toBe("/shopping-viagens/favicon.svg");
    expect(resolveAgencyHeaderBrandPreset(hostname).logoOnly).toBe(true);
  });

  it("scopes Shopping homepage styling to its official hostnames", () => {
    for (const host of ["shoppingviagens.com.br", "www.shoppingviagens.com.br"]) {
      expect(siteThemeRootClass(host).split(" ")).toContain("wl-shopping-official");
    }
    for (const host of ["www.immturismo.com.br", "www.innovati.tur.br", SHOPPING_PREVIEW_INFO.hostname]) {
      expect(siteThemeRootClass(host).split(" ")).not.toContain("wl-shopping-official");
      expect(resolveAgencySiteLogoOverride(host)).toBeNull();
    }
  });

  it("reuses the Innovati banner images in order with Shopping-specific copy", () => {
    const shopping = resolveSiteProfile("www.shoppingviagens.com.br").hero ?? [];
    const innovati = resolveSiteProfile("www.innovati.tur.br").hero ?? [];
    expect(shopping.map(slide => slide.image)).toEqual(innovati.map(slide => slide.image));
    expect(shopping.map(slide => slide.order)).toEqual([1, 2, 3]);
    expect(shopping.every(slide => slide.enabled)).toBe(true);
    shopping.forEach((slide, index) => {
      expect(slide.title).not.toBe(innovati[index].title);
      expect(slide.subtitle).not.toBe(innovati[index].subtitle);
    });
  });

  it("shows six Shopping highlights and preserves the briefing preview", () => {
    const destinations = resolveSiteProfile("www.shoppingviagens.com.br").destinations ?? [];
    expect(destinations).toHaveLength(6);
    expect(destinations).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "disney", image: "orlandoMagicKingdom", href: "/disney" }),
      expect.objectContaining({ key: "iberostar-waves-bahia", image: "bagagemIberostarWaves", href: "/resorts-brasil/iberostar-bahia" }),
      expect.objectContaining({ key: "resorts-nordeste", image: "nordesteResort", href: "/resorts-brasil" }),
      expect.objectContaining({ key: "estados-unidos", image: "curtiNovaYork" }),
    ]));
    expect(SHOPPING_PREVIEW_PROFILE.destinations).toHaveLength(4);
  });

  it("replaces the removed building block with an Orlando section without modifying the briefing preview", () => {
    const profile = resolveSiteProfile("shoppingviagens.com.br");
    expect(profile.sections).toEqual({ ...SHOPPING_PREVIEW_PROFILE.sections, modules: { enabled: false }, orlando: { enabled: true, order: 2.5 }, newsletter: { enabled: true, order: 100 } });
    expect(profile.nav?.map(item => item.label)).toEqual(["Início", "Destaques", "Especialidades", "Locação de Carro", "Seguro Viagem", "Sobre"]);
    expect(siteNavLinks("www.shoppingviagens.com.br").map(item => item.label)).toEqual(["Início", "Destaques", "Especialidades", "Cruzeiros", "Locação de Carro", "Seguro Viagem", "Sobre"]);
    expect(siteNavLinks("www.shoppingviagens.com.br")[2].children?.find(item => item.label === "Cruzeiros 26/27")?.to).toBe("/#autoridade");
    expect(profile.nav?.[2].children?.map(item => item.label)).toEqual(["Orlando", "Resorts no Brasil", "Cruzeiros 26/27"]);
    expect(profile.nav?.[2].children?.[0].children?.map(item => [item.label, item.to])).toEqual([
      ["Disney", "/disney"], ["Universal", "/universal"], ["Parques e Ingressos", "/#ingressos-orlando"],
    ]);
    expect(profile.nav?.slice(3, 5).map(item => item.to)).toEqual(["/locacao-de-carro", "/seguro-viagem"]);
    expect(profile.nav?.[5].children?.map(item => item.label)).toEqual(["Quem somos", "Dúvidas frequentes"]);
    expect(profile.copy?.destinations?.kicker).toBe("DESTAQUES");
    expect(profile.copy?.destinations?.subtitle).toMatch(/Andar sem pressa pela Itália, passar o dia na Disney/);
    expect(profile.about?.title).toBe("Há mais de duas décadas cuidando dos detalhes da sua viagem");
    expect(profile.about?.badge?.value).toBe("Desde 2002");
    const links = profile.nav?.flatMap(item => [item, ...(item.children ?? [])]).map(item => item.to);
    expect(links).not.toContain("/#campanhas");
    expect(links).toEqual(expect.arrayContaining(["/#resorts", "/#autoridade", "/#faq", "/#ingressos-orlando"]));
    expect(SHOPPING_PREVIEW_PROFILE.sections?.modules).toMatchObject({ enabled: true });
    expect(SHOPPING_PREVIEW_PROFILE.textualWordmark).toBe(true);
    expect(SHOPPING_PREVIEW_PROFILE.sections?.orlando).toMatchObject({ enabled: false });
    expect(isUniversalLandingEnabled(SHOPPING_PREVIEW_INFO.hostname)).toBe(false);
    expect(profile.footer).toMatchObject({
      legalName: "Shopping Viagens Ltda",
      cnpj: "05.382.374/0001-32",
      descriptionHidden: true,
      whatsappLabel: "Falar por WhatsApp",
      whatsapp: SHOPPING_PREVIEW_PROFILE.footer?.whatsapp,
      phone: SHOPPING_PREVIEW_PROFILE.footer?.phone,
    });
    expect(SHOPPING_PREVIEW_PROFILE.footer?.descriptionHidden).not.toBe(true);
  });
});
