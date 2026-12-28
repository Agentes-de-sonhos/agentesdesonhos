import { describe, expect, it } from "vitest";
import {
  additionalFlightAgencyForHost, canSubmitFlightForAgency, flightAgencyName, parseImmLocalCatalog,
} from "@/lib/immFlightSpotlight";
import catalog from "@/data/imm/rca-current-public.json";

const launch = [
  ["mundo", "omundoemcores.com.br", "O Mundo em Cores"],
  ["bagagem", "bagagemnamao.com.br", "Bagagem na Mão"],
  ["curti", "curtiviagens.com.br", "Curti Viagens"],
  ["innovati", "innovati.tur.br", "Innovati Travel"],
  ["pristur", "pristur.com.br", "Pristur"],
] as const;

describe("approved RCA agency flight rollout", () => {
  it("matches only each approved host, separate from its neighbours and previews", () => {
    for (const [agency, domain, name] of launch) {
      expect(flightAgencyName(agency)).toBe(name);
      for (const host of [domain, "www." + domain]) {
        expect(additionalFlightAgencyForHost(host)).toBe(agency);
        expect(canSubmitFlightForAgency(agency, host)).toBe(true);
        expect(canSubmitFlightForAgency(agency, host, true)).toBe(false);
        for (const [other] of launch.filter(([key]) => key !== agency)) {
          expect(canSubmitFlightForAgency(other, host)).toBe(false);
        }
      }
    }
    for (const host of ["www.immturismo.com.br", "destinoscomaju.com.br", "www.shoppingviagens.com.br",
      "preview.omundoemcores.com.br", "preview.curtiviagens.com.br", "innovati.tur.br.example", "localhost"]) {
      expect(additionalFlightAgencyForHost(host)).toBeUndefined();
    }
  });

  it("shares only public fares and preserves FX conversion", () => {
    expect(catalog).toHaveLength(633);
    const fields = new Set(["air", "back", "currency", "d", "id", "market", "o", "out", "total", "returnArrival", "returnDeparture"]);
    for (const row of catalog) {
      expect(Object.keys(row).every(key => fields.has(key))).toBe(true);
      expect(row.out > "2026-12-28" && row.back >= row.out && row.back <= "2027-11-02" && row.currency === row.market).toBe(true);
    }
    const rows = parseImmLocalCatalog(catalog, 5.6);
    expect(rows.filter(row => row.market === "nacional")).toHaveLength(504);
    expect(rows.filter(row => row.market === "internacional")).toHaveLength(129);
    expect(rows.every(row => row.priceBrl != null && !row.sample)).toBe(true);
    expect(rows.find(row => row.destinationAirport === "EZE" && row.out === "2027-02-05" && row.returnDeparture === "AEP")?.priceBrl).toBe(2782.08);
    expect(rows.find(row => row.destination === "Caldas Novas" && row.out === "2027-01-17")?.priceBrl).toBe(940);
    expect(rows.some(row => row.airport === "GRU" && row.returnArrival === "CGH")).toBe(true);
    expect(rows.some(row => row.destinationAirport === "EZE" && row.returnDeparture === "AEP")).toBe(true);
    expect(rows.some(row => row.destination === "Fernando de Noronha")).toBe(true);
  });
});
