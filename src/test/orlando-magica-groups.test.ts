import { describe, expect, it } from "vitest";
import { findCircuit, CIRCUITS } from "@/lib/circuits";
import { ORLANDO_MAGICA_GROUPS as groups } from "@/lib/circuits/orlandoMagica";

const by = (slug: string) => groups.find(g => g.slug === slug)!;
const prices = (slug: string) => by(slug).priceUsd!.lines.map(l => [l.label, l.cashUsd, l.financedUsd]);

describe("Grupos Orlando Mágica", () => {
  it("has the six groups, only on O Mundo em Cores and Bagagem na Mão", () => {
    expect(groups.map(g => g.slug)).toEqual(["orlando-magica-janeiro-2027", "orlando-teen-janeiro-2027", "orlando-teen-julho-2027", "orlando-magica-janeiro-2028", "orlando-teen-janeiro-2028", "orlando-teen-julho-2028"]);
    for (const g of groups) {
      for (const host of ["www.omundoemcores.com.br", "bagagemnamao.com.br"]) expect(findCircuit(g.slug, host)).toBe(g);
      for (const host of ["www.curtiviagens.com.br", "immturismo.com.br", "bardelliviagens.com.br"]) expect(findCircuit(g.slug, host)).toBeUndefined();
      expect(CIRCUITS).not.toContain(g);
    }
  });
  it("keeps the published dollar amounts, with financed = instalments x instalment", () => {
    expect(prices("orlando-magica-janeiro-2027")).toEqual([
      ["Adulto · Quádruplo", 5820, 13 * 490], ["Adulto · Triplo", 6031, 13 * 508], ["Adulto · Duplo", 6455, 13 * 544], ["Adulto · Single", 7725, 13 * 650],
      ["Criança · Quádruplo", 5779, 13 * 487], ["Criança · Triplo", 5991, 13 * 504], ["Criança · Duplo", 6414, 13 * 540]]);
    expect(prices("orlando-magica-janeiro-2028")).toEqual([
      ["Adulto · Quádruplo", 6402, 25 * 279], ["Adulto · Triplo", 6634, 25 * 289], ["Adulto · Duplo", 7101, 25 * 310], ["Adulto · Single", 8498, 25 * 371],
      ["Criança · Quádruplo", 6357, 25 * 277], ["Criança · Triplo", 6590, 25 * 287], ["Criança · Duplo", 7055, 25 * 308]]);
    expect(prices("orlando-teen-janeiro-2027")).toEqual([["Quádruplo", 5999, 13 * 505], ["Triplo", 6211, 13 * 523], ["Duplo", 6634, 13 * 559]]);
    expect(prices("orlando-teen-janeiro-2028")).toEqual([["Quádruplo", 6599, 25 * 288], ["Triplo", 6832, 25 * 298], ["Duplo", 7297, 25 * 318]]);
    expect(prices("orlando-teen-julho-2027")).toEqual([["Quádruplo", 6248, 18 * 370], ["Triplo", 6486, 18 * 385], ["Duplo", 6963, 18 * 413]]);
    expect(prices("orlando-teen-julho-2028")).toEqual([["Quádruplo", 6873, 30 * 250], ["Triplo", 7135, 30 * 259], ["Duplo", 7659, 30 * 278]]);
  });
  it("uses the daily dollar plus 3.5 percent and the US$ 140 boarding fee", () => {
    for (const g of groups) { expect(g.priceUsd?.markup).toBe(0.035); expect(g.priceUsd?.boardingFeeUsd).toBe(140); }
  });
  it("keeps days, nights and park counts of each group", () => {
    const facts = (slug: string) => [by(slug).duration, by(slug).inclusions[0].title];
    expect(facts("orlando-magica-janeiro-2027")).toEqual(["14 dias · 11 noites", "8 parques"]);
    expect(facts("orlando-teen-janeiro-2028")).toEqual(["14 dias · 11 noites", "9 parques"]);
    expect(facts("orlando-teen-julho-2027")).toEqual(["16 dias · 14 noites", "10 parques"]);
    expect(JSON.stringify(by("orlando-teen-julho-2027"))).not.toContain("NBA ao vivo");
  });
  it("invents no dates, day-by-day or route, and never names the operator", () => {
    for (const g of groups) {
      expect(g.itinerary).toEqual([]); expect(g.departures).toEqual([]);
      expect(g.groupContent?.map).toBeUndefined();
      expect(JSON.stringify(g)).not.toMatch(/Magic Blue|Tia Joice|magicblue/i);
    }
  });
});
