import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";
describe("Innovati official domains", () => {
  it.each(["innovati.tur.br", "www.innovati.tur.br"])("%s uses the Mundo model without demo", (h) => {
    const p = resolveSiteProfile(h);
    expect(p.key).toBe("innovatiOfficial");
    expect(p.demo).toBe(false);
    expect(siteThemeRootClass(h)).toContain("wl-innovati-official");
    expect(isUniversalLandingEnabled(h)).toBe(true);
  });
  it("exibe seis destaques na ordem aprovada, com Iberostar exato e MSC separado de Disney", () => {
    const p = resolveSiteProfile("www.innovati.tur.br");
    const cards = p.destinations!;
    expect(p.destinationsFixedOrder).toBe(true);
    expect(cards.map((d) => d.title)).toEqual([
      "Iberostar Waves Bahia", "Cruzeiros Disney", "Serra Gaúcha", "Cruzeiros MSC", "Orlando", "Expedição Jalapão",
    ]);
    expect(cards[0].href).toBe("/resorts-brasil/iberostar-bahia");
    expect(cards[3].href).toBe("/cruzeiros/msc/msc-seaview");
    expect(cards[4].href).toBe("/ingressos-orlando");
    expect(cards[5]).toMatchObject({ service: "pacotes", ctaLabel: "Consultar roteiro" });
    expect(cards[2].image).toBe("innovatiGramadoPortico");
    expect(cards[5].image).toBe("innovatiJalapaoFervedouro");
    expect(p.destinationCredits).toBeUndefined();
    expect(resolveSiteProfile("briefing-24-v1.preview.local").destinations).toHaveLength(5);
  });
  it("não habilita a Universal na prévia ou em outro domínio", () => {
    expect(isUniversalLandingEnabled("briefing-24-v1.preview.local")).toBe(false);
    expect(isUniversalLandingEnabled("innovati.tur.br.example.org")).toBe(false);
  });
});
describe("Shopping Viagens official domains", () => {
  it.each(["shoppingviagens.com.br", "www.shoppingviagens.com.br"])("%s uses the Mundo model without demo", (h) => {
    const p = resolveSiteProfile(h);
    expect(p.key).toBe("shoppingOfficial");
    expect(p.demo).toBe(false);
    expect(siteThemeRootClass(h)).toContain("wl-shopping-mundo");
  });
});

it("agrupa Orlando no submenu de Especialidades da Innovati", () => {
  const profile = resolveSiteProfile("www.innovati.tur.br");
  expect(profile.cruiseSeasonInNav).toBe(false);
  const specials = profile.nav?.find((item) => item.label === "Especialidades");
  expect(specials?.children?.map((item) => item.label)).toEqual(["Orlando", "Resorts no Brasil", "Cruzeiros 26/27"]);
  expect(specials?.children?.[0].children).toEqual([
    { label: "Disney", to: "/disney" },
    { label: "Universal", to: "/universal" },
    { label: "Ingressos e Parques", to: "/#ingressos-orlando" },
  ]);
  expect(specials?.children?.[1].to).toBe("/#resorts");
  expect(specials?.children?.[2].to).toBe("/#autoridade");
});


it("reutiliza as três fotos aprovadas somente na primeira dobra oficial da Innovati", () => {
  const hero = resolveSiteProfile("www.innovati.tur.br").hero!;
  expect(hero.map((slide) => slide.image)).toEqual(["immDisneyCastle", "immCruise", "iberostarPraiaDoForte"]);
  expect(hero[0]).toMatchObject({
    title: "Disney do jeito da sua família",
    subtitle: "Organize parques, hospedagem e dias de diversão com quem conhece a Disney de perto.",
  });
  expect(resolveSiteProfile("briefing-24-v1.preview.local").hero?.[0].title).toBe("Orlando, do jeito da sua família");
});
