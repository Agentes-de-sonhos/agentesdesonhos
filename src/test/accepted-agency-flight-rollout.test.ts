import { describe, expect, it } from "vitest";
import {
  additionalFlightAgencyForHost, canSubmitFlightForAgency, flightAgencyName, parseImmLocalCatalog,
} from "@/lib/immFlightSpotlight";
import catalog from "@/data/imm/rca-04-12-confirmed-public.json";

const launch = [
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
      "omundoemcores.com.br", "preview.curtiviagens.com.br", "innovati.tur.br.example", "localhost"]) {
      expect(additionalFlightAgencyForHost(host)).toBeUndefined();
    }
  });

  it("loads only projected, reconciled public prices for this rollout and preserves FX conversion", () => {
    expect(catalog).toHaveLength(90);
    for (const row of catalog) {
      expect(Object.keys(row).sort()).toEqual(["air","back","currency","d","id","market","o","out","total"]);
      expect(row.out >= "2026-12-04" && row.out <= "2027-02-05").toBe(true);
    }
    const rows = parseImmLocalCatalog(catalog, 5.6);
    expect(rows).toHaveLength(90);
    expect(rows.filter(row => row.market === "internacional").map(row => row.destination).sort()).toEqual(["Barcelona", "Madri"]);
    expect(rows.every(row => row.priceBrl != null && !row.sample)).toBe(true);
  });
});
