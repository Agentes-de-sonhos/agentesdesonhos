import { describe, expect, it } from "vitest";
import { siteNavLinks } from "@/components/whitelabel/AgencySiteLayout";
import { DREAM_TRIP_PREVIEW_HOST } from "@/lib/dreamTripBriefingPreview";
import { isDisneyPreviewRouteEnabled } from "@/lib/disneyPreviewGate";
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { canShowBagagemDisney } from "@/lib/cruiseShips/disneyAgencyRelease";

describe("Menu da Dream Trip", () => {
  it("mantém a ordem do cabeçalho e as especialidades pedidas", () => {
    const nav = siteNavLinks(DREAM_TRIP_PREVIEW_HOST);
    expect(nav.map(x => x.label)).toEqual(["Início","Destaques","Especialidades","Seguro viagem","Locação de carro","Sobre"]);
    const specialties = nav[2].children!;
    expect(specialties.map(x => x.label)).toEqual(["Orlando","Cruzeiros","Resorts no Brasil"]);
    expect(specialties[0].children?.map(x => x.to)).toEqual(["/disney","/universal","/#ingressos-orlando"]);
    expect(specialties[1].children?.map(x => x.label)).toEqual(["Disney Cruise Line","Temporada Brasileira 26/27"]);
    expect(nav[5].children?.map(x => x.label)).toEqual(["Quem somos","Como funciona","Depoimentos de clientes","Perguntas frequentes"]);
    expect(nav[5].children?.find(x => x.label === "Depoimentos de clientes")?.to).toBe("/depoimentos");
  });
  it("permite páginas Disney, Universal e os oito navios na prévia", () => {
    expect(isUniversalLandingEnabled(DREAM_TRIP_PREVIEW_HOST)).toBe(true);
    expect(isDisneyPreviewRouteEnabled(DREAM_TRIP_PREVIEW_HOST)).toBe(true);
    const links = siteNavLinks(DREAM_TRIP_PREVIEW_HOST)[2].children![1].children![0].children!;
    expect(links).toHaveLength(8);
    expect(links.every(x => canShowBagagemDisney(DREAM_TRIP_PREVIEW_HOST, "disney-cruise-line", x.to.split("/").pop()))).toBe(true);
  });
});
