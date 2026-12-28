import { canSubmitFlightForAgency } from "@/lib/immFlightSpotlight";
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { usesSiteStandard, standardFlightAgency } from "@/lib/siteStandard";
import { canShowBagagemDisney, BAGAGEM_DISNEY_SHIPS } from "@/lib/cruiseShips/disneyAgencyRelease";

const hosts: [string, string][] = [
  ["briefing-21-v1.preview.local", "karibu"], ["kaributurismo.com.br", "karibu"],
  ["briefing-30-v1.preview.local", "je"],
  ["briefing-26-v1.preview.local", "requinte"], ["requinteturismo.com.br", "requinte"],
  ["briefing-31-v1.preview.local", "blessing"],
  ["briefing-27-v1.preview.local", "viajeNaMagia"],
  ["bardelli-mundo.preview.local", "bardelli"], ["bardelliviagens.com.br", "bardelli"],
];

describe.each(hosts)("padrão compartilhado (%s)", (host, flights) => {
  const profile = resolveSiteProfile(host);
  const nav = profile.headerNav ?? [];
  const specialties = nav.find((item) => item.label === "Especialidades")?.children ?? [];

  it("segue o menu aprovado, com Blog oculto até o primeiro artigo", () => {
    expect(usesSiteStandard(profile.key)).toBe(true);
    expect(nav.map((item) => item.label)).toEqual(["Início", "Destaques", "Especialidades", "Cruzeiros", "Locação de carro", "Seguro viagem", "Blog", "Sobre"]);
    expect(specialties.map((item) => item.label)).toEqual(flights === "bardelli"
      ? ["Orlando", "Cruzeiros", "Resorts no Brasil", "Club Med na Neve", "Grupos Elas Viajam 2027", "Grupo Japão 2027"]
      : ["Orlando", "Disney Cruise Line", "Resorts no Brasil", "Cruzeiros Temporada Brasileira 26/27", ...(["karibu", "requinte"].includes(flights) ? ["Club Med na neve"] : [])]);
    expect(specialties[0].children?.map((item) => item.label)).toEqual(["Disney", "Universal", "Parques e experiências"]);
    expect(nav.at(-1)?.children?.map((item) => item.label)).toEqual(["Quem somos", "Perguntas frequentes"]);
  });

  it("lista os oito navios Disney e libera as páginas deles", () => {
    const ships = (flights === "bardelli" ? specialties[1].children?.[0].children : specialties[1].children) ?? [];
    expect(ships).toHaveLength(8);
    for (const name of BAGAGEM_DISNEY_SHIPS) expect(canShowBagagemDisney(host, "disney-cruise-line", `disney-${name}`)).toBe(true);
  });

  it("não herda itens exclusivos da Bagagem na Mão", () => {
    expect(JSON.stringify(nav)).not.toMatch(flights === "bardelli" ? /Guiamento|Xcaret|Norwegian|Luna/ : ["karibu", "requinte"].includes(flights) ? /Guiamento|Elas Viajam|Japão/ : /Guiamento|Elas Viajam|Club Med|Japão/);
  });

  it("tem seis destaques e os bloqueios aéreos da própria agência", () => {
    expect(profile.destinations?.filter((item) => item.enabled !== false)).toHaveLength(6);
    expect(standardFlightAgency(profile.key)).toBe(flights);
    expect(profile.footer?.whatsappLabel).toBe("Falar por WhatsApp");
    expect(profile.footer?.phoneHidden).toBe(true);
  });
});

it("a prévia editorial da Bardelli mantém o menu anterior", () => {
  expect(JSON.stringify(resolveSiteProfile("bardelli-imm.preview.local").nav)).not.toMatch(/Disney Cruise Line/);
});

it("outras agências ficam fora do padrão até adesão explícita", () => {
  for (const host of ["curtiviagens.com.br", "omundoemcores.com.br", "bardelli-imm.preview.local", "bardelli-presentation.preview.local"]) {
    expect(usesSiteStandard(resolveSiteProfile(host).key)).toBe(false);
  }
});

it("a Bardelli não exibe fotos pessoais nem a marca de outra agência", () => {
  for (const host of ["bardelli-mundo.preview.local", "bardelliviagens.com.br"]) {
    const profile = resolveSiteProfile(host);
    expect(JSON.stringify([profile.hero, profile.destinations])).not.toMatch(/Vanessa|heroMundo/i);
    expect(profile.about?.images).toBeUndefined();
    expect(profile.about?.mural).toBeUndefined();
  }
});

it("a JE permite navegação técnica sem liberar envios nem domínios oficiais", () => {
  expect(isUniversalLandingEnabled("briefing-30-v1.preview.local")).toBe(true);
  expect(canSubmitFlightForAgency("je", "briefing-30-v1.preview.local", false)).toBe(false);
  expect(usesSiteStandard(resolveSiteProfile("jeviagens.tur.br").key)).toBe(false);
  const profile = resolveSiteProfile("briefing-30-v1.preview.local");
  for (const key of ["signature", "highlights", "credentials", "team", "dmc"] as const) {
    expect(profile.sections?.[key]).toBe(false);
  }
  expect(profile.newsletterMedia).toBeDefined();
});

it("liga requinteturismo.com.br ao site oficial no modelo padrão, sem avisos de prévia", () => {
  for (const host of ["requinteturismo.com.br", "www.requinteturismo.com.br"]) {
    const profile = resolveSiteProfile(host);
    expect(profile.key).toBe("requinteOfficial");
    expect(profile.demo).toBe(false);
    expect(profile.presentation).toBe(false);
    expect(usesSiteStandard(profile.key)).toBe(true);
    expect(standardFlightAgency(profile.key)).toBe("requinte");
    expect(canSubmitFlightForAgency("requinte", host, false)).toBe(true);
    expect(isUniversalLandingEnabled(host)).toBe(true);
    expect(profile.hideConciergeWhatsapp).toBe(false);
    expect(profile.footer?.legalLinksDisabled).toBe(false);
    expect(JSON.stringify(profile)).not.toMatch(/pr[ée]via/i);
  }
  expect(canSubmitFlightForAgency("requinte", "briefing-26-v1.preview.local", false)).toBe(false);
  expect(isUniversalLandingEnabled("briefing-26-v1.preview.local")).toBe(true);
  expect(resolveSiteProfile("briefing-26-v1.preview.local").newsletterMedia).toBeDefined();
  expect(resolveSiteProfile("briefing-26-v1.preview.local").authority).toBeDefined();
});

it("a Blessing mantém identidade neutra, seção de cruzeiros e envios bloqueados", () => {
  const profile = resolveSiteProfile("briefing-31-v1.preview.local");
  expect(profile.textualWordmark).toBe(true);
  expect(profile.authority).toBeDefined();
  expect(profile.newsletterMedia).toBeDefined();
  expect(canSubmitFlightForAgency("blessing", "briefing-31-v1.preview.local", false)).toBe(false);
  expect(canSubmitFlightForAgency("blessing", "blessingtravel.com.br", false)).toBe(false);
  expect(isUniversalLandingEnabled("briefing-31-v1.preview.local")).toBe(true);
  expect(usesSiteStandard(resolveSiteProfile("blessingtravel.com.br").key)).toBe(false);
});

it("a Viaje na Magia segue o padrão só na prévia, sem redes inventadas, domínio ou envios", () => {
  const profile = resolveSiteProfile("briefing-27-v1.preview.local");
  expect(profile.textualWordmark).toBe(false);
  expect(profile.authority).toBeDefined();
  expect(profile.newsletterMedia).toBeDefined();
  expect(profile.socialStrip).toBeUndefined();
  for (const key of ["signature", "highlights", "credentials", "team", "dmc", "avaliacoes"] as const) {
    expect(profile.sections?.[key]).toBe(false);
  }
  expect(canSubmitFlightForAgency("viajeNaMagia", "briefing-27-v1.preview.local", false)).toBe(false);
  expect(isUniversalLandingEnabled("briefing-27-v1.preview.local")).toBe(true);
});

it("liga viajenamagia.com.br ao site oficial no modelo padrão, sem avisos de prévia", () => {
  for (const host of ["viajenamagia.com.br", "www.viajenamagia.com.br"]) {
    const profile = resolveSiteProfile(host);
    expect(profile.key).toBe("viajeNaMagiaOfficial");
    expect(profile.demo).toBe(false);
    expect(profile.presentation).toBe(false);
    expect(usesSiteStandard(profile.key)).toBe(true);
    expect(standardFlightAgency(profile.key)).toBe("viajeNaMagia");
    expect(canSubmitFlightForAgency("viajeNaMagia", host, false)).toBe(true);
    expect(isUniversalLandingEnabled(host)).toBe(true);
    expect(profile.hideConciergeWhatsapp).toBe(false);
    expect(profile.footer?.legalLinksDisabled).toBe(false);
    expect(JSON.stringify(profile)).not.toMatch(/pr[ée]via/i);
  }
  // Envios reais só no domínio da agência; a prévia continua bloqueada.
  expect(canSubmitFlightForAgency("viajeNaMagia", "briefing-27-v1.preview.local", false)).toBe(false);
  expect(canSubmitFlightForAgency("viajeNaMagia", "kaributurismo.com.br", false)).toBe(false);
});
