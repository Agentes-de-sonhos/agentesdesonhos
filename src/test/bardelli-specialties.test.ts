import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { findCircuit } from "@/lib/circuits";
import { ELAS_VIAJAM_2027 } from "@/lib/circuits/elasViajam2027";

describe.each(["bardelliviagens.com.br", "www.bardelliviagens.com.br", "bardelli-mundo.preview.local"])("Bardelli specialties (%s)", host => {
  it("provides nested Disney ships and the complete season page without excluded specialties", () => {
    const profile = resolveSiteProfile(host);
    const specialties = profile.headerNav!.find(item => item.label === "Especialidades")!.children!;
    expect(specialties.map(item => item.label)).toEqual(["Orlando", "Cruzeiros", "Resorts no Brasil", "Club Med na Neve", "Grupos Elas Viajam 2027", "Grupo Japão 2027"]);
    expect(specialties[1].children!.map(item => item.label)).toEqual(["Disney Cruise Line", "Temporada Brasileira 2026/2027"]);
    expect(specialties[1].children![0].children).toHaveLength(8);
    expect(specialties[1].children![1].to).toBe("/cruzeiros/temporada-brasileira-2026-2027");
    expect(specialties[4].children).toHaveLength(5);
    expect(profile.nav).toEqual(profile.headerNav);
    expect(JSON.stringify(specialties)).not.toMatch(/Xcaret|Norwegian|Luna/i);
  });
  it("keeps the six homepage cards in order and links highlights to their pages", () => {
    const cards = resolveSiteProfile(host).destinations!;
    expect(cards.map(card => [card.title, card.href])).toEqual([
      ["Europa no seu ritmo", undefined],
      ["NANNAI Muro Alto", "/resorts-brasil/nannai"],
      ["Disney", "/disney"],
      ["Disney Destiny", "/cruzeiros/disney-cruise-line/disney-destiny"],
      ["Club Med na Neve", "/club-med-neve"],
      ["Iberostar Praia do Forte", "/resorts-brasil/iberostar-praia-do-forte"],
    ]);
    expect(cards[4]).toMatchObject({ label: "Resorts internacionais", ctaLabel: "Ver opções" });
    expect(cards.filter(card => card.label === "Resorts no Brasil")).toHaveLength(2);
  });
  it("opens every shared group tour without copying or modifying its source content", () => {
    for (const tour of ELAS_VIAJAM_2027) expect(findCircuit(tour.slug, host)).toBe(tour);
    expect(findCircuit("grupo-japao-2027", host)?.pdfUrl).toBeTruthy();
  });
});