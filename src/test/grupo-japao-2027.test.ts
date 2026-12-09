import { describe, expect, it } from "vitest";
import { findCircuit, CIRCUITS } from "@/lib/circuits";
import { GRUPO_JAPAO_2027 as japan } from "@/lib/circuits/grupoJapao2027";
import { usdToBrl } from "@/lib/circuits/groupTourEditorial";
import { circuitNights } from "@/lib/circuits/presentation";
import { groupMapStops } from "@/lib/circuits/groupMapPresentation";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { siteNavLinks } from "@/components/whitelabel/AgencySiteLayout";

describe("Grupo Japão 2027", () => {
  it("opens only on the approved agencies, including Bardelli", () => {
    for (const host of ["www.omundoemcores.com.br", "bagagemnamao.com.br", "bardelliviagens.com.br", "www.bardelliviagens.com.br", "bardelli-mundo.preview.local"]) expect(findCircuit(japan.slug, host)).toBe(japan);
    for (const host of ["www.curtiviagens.com.br", "immturismo.com.br"]) expect(findCircuit(japan.slug, host)).toBeUndefined();
    expect(CIRCUITS).not.toContain(japan);
  });
  it("appears under Especialidades only on approved agency menus", () => {
    const item = { label: "Grupo Japão 2027", to: "/circuitos/grupo-japao-2027" };
    const specialties = (nav: { label: string; children?: unknown[] }[] = []) => nav.find(i => i.label === "Especialidades")?.children ?? [];
    expect(specialties(siteNavLinks("www.omundoemcores.com.br"))).toContainEqual(item);
    expect(specialties(resolveSiteProfile("bagagemnamao.com.br").headerNav)).toContainEqual(item);
    expect(specialties(resolveSiteProfile("bardelliviagens.com.br").headerNav)).toContainEqual(item);
    for (const host of ["www.curtiviagens.com.br", "immturismo.com.br", "www.shoppingviagens.com.br"]) {
      const profile = resolveSiteProfile(host);
      expect(JSON.stringify([siteNavLinks(host), profile.headerNav ?? []])).not.toContain("grupo-japao-2027");
    }
  });
  it("keeps the flyer dollar amounts per accommodation", () => {
    expect(japan.priceUsd?.lines.map(l => [l.label, l.cashUsd, l.financedUsd])).toEqual([["Triplo", 8895, 9451], ["Duplo", 9176, 9750], ["Single", 10658, 11324]]);
    expect(japan.priceUsd?.boardingFeeUsd).toBe(200);
  });
  it("shows reais with the daily dollar plus 3.5 percent", () => {
    expect(japan.priceUsd?.markup).toBe(0.035);
    expect(usdToBrl(8895, 0.035, 6)).toBe(55237.95);
    expect(usdToBrl(200, 0.035, 5)).toBe(1035);
  });
  it.each([undefined, 0, NaN, -1])("never invents reais without a valid rate (%s)", rate => {
    expect(usdToBrl(8895, 0.035, rate)).toBeUndefined();
  });
  it("totals the 14 nights of the flyer", () => {
    expect(japan.cities.map(c => circuitNights(japan, c))).toEqual([3, 5, 0, 3, 0, 3]);
    expect(groupMapStops(japan).filter(s => s.start || s.end).map(s => s.nome)).toEqual(["Tóquio", "Osaka"]);
  });
  it("draws one continuous route in the order of the stops", () => {
    const map = japan.groupContent!.map;
    expect(map.geojson.features.map(f => f.properties.de + ">" + f.properties.para)).toEqual(["Tóquio>Monte Fuji", "Monte Fuji>Kyoto", "Kyoto>Nara", "Nara>Osaka"]);
    expect(map.detailGeography).toBe("japan");
  });
  it("has no invented dates or day-by-day", () => {
    expect(japan.itinerary).toEqual([]);
    expect(japan.departures).toEqual([]);
    expect(japan.pdfUrl).toMatch(/^\/__l5e\/assets-v1\/[^/]+\/grupo-japao-outubro-2027\.pdf$/);
  });
});
