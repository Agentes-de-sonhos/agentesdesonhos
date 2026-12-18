import { describe, it, expect } from "vitest";
import { additionalFlightAgencyForHost, canSubmitFlightForAgency } from "@/lib/immFlightSpotlight";
import { RCA_HOME_ORDER, usesSharedRcaHome } from "@/lib/agencySharedRcaShowcase";
import { standardFlightAgency } from "@/lib/siteStandard";
describe("JE official offers and air blockouts", () => {
  it.each(["jeviagens.tur.br", "www.jeviagens.tur.br"])("uses JE and only JE for quotes on %s", (host) => {
    expect(additionalFlightAgencyForHost(host)).toBe("je");
    expect(canSubmitFlightForAgency("je",host)).toBe(true);
    expect(canSubmitFlightForAgency("imm",host)).toBe(false);
    expect(canSubmitFlightForAgency("je",host,true)).toBe(false);
  });
  it("keeps the review route non-submitting and places offers before flights", () => {
    expect(canSubmitFlightForAgency("je","briefing-30-v1.preview.local")).toBe(false);
    expect(usesSharedRcaHome("jeViagensOfficial")).toBe(true);
    expect(standardFlightAgency("jeViagensOfficial")).toBe("je");
    expect(RCA_HOME_ORDER.slice(0,2)).toEqual(["offers","flights"]);
  });
});
