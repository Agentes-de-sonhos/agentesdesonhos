import { describe, expect, it } from "vitest";
import { activeRcaOffers, isSharedRcaPreview, isViajeRcaHost, rcaPreviewOffers, usesSharedRcaHome } from "@/lib/agencySharedRcaShowcase";
import { canSubmitFlightForAgency } from "@/lib/immFlightSpotlight";

describe("padronização RCA para as quatro agências", () => {
  const during = Date.parse("2026-12-16T17:18:00Z");
  it("preserva só as seis ofertas públicas vigentes e os preços verificados da IMM", () => {
    const cards = rcaPreviewOffers(during);
    expect(cards).toHaveLength(6);
    expect(cards.find(o => o.slug === "carnaval-2027-gramado")?.price_from).toBe(1716.9);
    expect(cards.every(o => o.price_mode === "fixed" && !!o.destination_photos?.length && !o.cta_url)).toBe(true);
    expect(activeRcaOffers([{ ...cards[0], status: "paused" }, { ...cards[1], slug: "outro-pacote" }], during)).toEqual([]);
    expect(rcaPreviewOffers(Date.parse("2026-12-17T14:36:00Z"))).toEqual([]);
  });
  it("limita sites e mantém envio de cotação aérea fora das prévias", () => {
    for (const id of [26, 27, 30]) expect(isSharedRcaPreview(`briefing-${id}-v1.preview.local`)).toBe(true);
    expect(isSharedRcaPreview("briefing-13-v1.preview.local")).toBe(false);
    expect(usesSharedRcaHome("dreamTripBriefing13")).toBe(false);
    expect(isSharedRcaPreview("briefing-22-v1.preview.local")).toBe(false);
    expect(usesSharedRcaHome("immOfficial")).toBe(false);
    expect(isViajeRcaHost("www.viajenamagia.com.br")).toBe(true);
    expect(isViajeRcaHost("viajenamagia.com.br.other.test")).toBe(false);
    expect(canSubmitFlightForAgency("dreamTrip", "id-preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9.lovable.app")).toBe(false);
    expect(canSubmitFlightForAgency("viajeNaMagia", "viajenamagia.com.br")).toBe(true);
  });
});
