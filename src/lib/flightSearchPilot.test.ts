import { describe, expect, it } from "vitest";
import { canPreviewImmFlightSearch, flightSearchPilotEnabled } from "./flightSearchPilot";

const imm = { requestHost: "www.immturismo.com.br", portalHost: "immturismo.com.br", ownerId: "imm-owner", userId: "imm-owner" };
describe("IMM flight pilot", () => {
  it("admits the verified owner on the two official IMM hostnames", () => {
    expect(canPreviewImmFlightSearch(imm)).toBe(true);
    expect(canPreviewImmFlightSearch({ ...imm, requestHost: "immturismo.com.br", portalHost: "www.immturismo.com.br" })).toBe(true);
  });
  it("rejects anonymous, non-owners, other tenants, spoofed hosts and SiteLab", () => {
    for (const patch of [
      { userId: undefined }, { userId: "other" }, { ownerId: "", userId: "" },
      { portalHost: "shoppingviagens.com.br" }, { requestHost: "shoppingviagens.com.br" },
      { requestHost: "immturismo.com.br.example.org" }, { requestHost: "localhost" },
      { siteLab: true },
    ]) expect(canPreviewImmFlightSearch({ ...imm, ...patch })).toBe(false);
  });
  it("does not enable the public pilot route on any deployed domain", () => {
    expect(flightSearchPilotEnabled(false, "immturismo.com.br")).toBe(false);
    expect(flightSearchPilotEnabled(true, "immturismo.com.br")).toBe(false);
    expect(flightSearchPilotEnabled(true, "localhost")).toBe(true);
  });
});
