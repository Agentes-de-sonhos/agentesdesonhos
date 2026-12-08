import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { usesSiteStandard, standardFlightAgency } from "@/lib/siteStandard";
import { canShowBagagemDisney, BAGAGEM_DISNEY_SHIPS } from "@/lib/cruiseShips/disneyAgencyRelease";

const hosts = ["briefing-21-v1.preview.local", "kaributurismo.com.br"];

describe.each(hosts)("padrão compartilhado na Karibu (%s)", (host) => {
  const profile = resolveSiteProfile(host);
  const nav = profile.headerNav ?? [];
  const specialties = nav.find((item) => item.label === "Especialidades")?.children ?? [];

  it("segue o menu aprovado, com Blog oculto até o primeiro artigo", () => {
    expect(usesSiteStandard(profile.key)).toBe(true);
    expect(nav.map((item) => item.label)).toEqual(["Início", "Destaques", "Especialidades", "Locação de carro", "Seguro viagem", "Blog", "Sobre"]);
    expect(specialties.map((item) => item.label)).toEqual(["Orlando", "Disney Cruise Line", "Resorts no Brasil", "Cruzeiros Temporada Brasileira 26/27"]);
    expect(specialties[0].children?.map((item) => item.label)).toEqual(["Disney", "Universal", "Parques e experiências"]);
    expect(nav.at(-1)?.children?.map((item) => item.label)).toEqual(["Quem somos", "Perguntas frequentes"]);
  });

  it("lista os oito navios Disney e libera as páginas deles", () => {
    const ships = specialties[1].children ?? [];
    expect(ships).toHaveLength(8);
    for (const name of BAGAGEM_DISNEY_SHIPS) expect(canShowBagagemDisney(host, "disney-cruise-line", `disney-${name}`)).toBe(true);
  });

  it("não herda itens exclusivos da Bagagem na Mão", () => {
    expect(JSON.stringify(nav)).not.toMatch(/Guiamento|Elas Viajam|Club Med/);
  });

  it("tem seis destaques e os bloqueios aéreos da própria agência", () => {
    expect(profile.destinations?.filter((item) => item.enabled !== false)).toHaveLength(6);
    expect(standardFlightAgency(profile.key)).toBe("karibu");
    expect(profile.footer?.whatsappLabel).toBe("Falar por WhatsApp");
    expect(profile.footer?.phoneHidden).toBe(true);
  });
});

it("outras agências ficam fora do padrão até adesão explícita", () => {
  for (const host of ["curtiviagens.com.br", "omundoemcores.com.br", "briefing-30-v1.preview.local"]) {
    expect(usesSiteStandard(resolveSiteProfile(host).key)).toBe(false);
  }
});
