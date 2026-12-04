import { describe, expect, it } from "vitest";
import { isDestinosJuFlightHost, canSubmitFlightForAgency, parseImmLocalCatalog, futureFlightRows } from "@/lib/immFlightSpotlight";
import catalog from "@/data/imm/rca-current-public.json";

describe("Destinos com a Ju public RCA flights", () => {
  it("opts in only the two agency domains", () => {
    for (const host of ["destinoscomaju.com.br", "www.destinoscomaju.com.br"]) {
      expect(isDestinosJuFlightHost(host)).toBe(true);
      expect(canSubmitFlightForAgency("ju", host)).toBe(true);
      expect(canSubmitFlightForAgency("imm", host)).toBe(false);
      expect(canSubmitFlightForAgency("ju", host, true)).toBe(false);
    }
    for (const host of ["immturismo.com.br", "www.immturismo.com.br", "agentedesonhoproject.lovable.app", "localhost", "preview.destinoscomaju.com.br", "destinoscomaju.com.br.other.com", "curtiviagens.com.br"]) {
      expect(isDestinosJuFlightHost(host)).toBe(false);
      expect(canSubmitFlightForAgency("ju", host)).toBe(false);
    }
    expect(canSubmitFlightForAgency("imm", "www.immturismo.com.br")).toBe(true);
  });

  it("uses future catalogue rows in both markets and exposes no seat inventory", () => {
    const rows = parseImmLocalCatalog(catalog);
    for (const market of ["nacional", "internacional"] as const) {
      const future = futureFlightRows(rows, market, new Date("2026-12-04T12:00:00Z"));
      expect(future.length).toBeGreaterThan(0);
      expect(future.every(r => r.out > "2026-12-04" && !r.sample)).toBe(true);
    }
    expect(JSON.stringify(catalog)).not.toMatch(/"(?:seats|available|availability|lugares|inventory)"\s*:/i);
  });
});
