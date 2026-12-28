import { describe, expect, it } from "vitest";
import { activeRequinteReferenceOffers, isRequinteRcaHost, isRequinteRcaPreview, isRequinteRcaSlug, requintePreviewOffers, activeRcaOffers, isSharedRcaPreview, isViajeRcaHost, rcaPreviewOffers, usesSharedRcaHome } from "@/lib/agencySharedRcaShowcase";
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


describe("vitrine pública de julho da Requinte", () => {
  const now = Date.parse("2026-12-28T23:30:00Z");
  it("publica exatamente o lote de julho e preserva validade, preços e fotos", () => {
    const offers = requintePreviewOffers(now);
    expect(offers.map(o => o.slug)).toEqual(["ferias-julho-2027-cancun", "ferias-julho-2027-punta-cana", "ferias-julho-2027-lisboa", "ferias-julho-2027-peru"]);
    expect(offers.every(o => o.status === "published" && !!o.destination_photos?.length)).toBe(true);
    expect(requintePreviewOffers(Date.parse("2027-01-17T00:00:00Z"))).toEqual([]);
    expect(activeRequinteReferenceOffers([{ ...offers[0], status: "paused" }, { ...offers[1], slug: "outro-pacote" }, { ...offers[2], publish_at: "2027-01-01T00:00:00Z" }, { ...offers[3], expires_at: "2026-12-27T00:00:00Z" }], now)).toEqual([]);
    expect(activeRequinteReferenceOffers([{ ...offers[0], cta_url: "https://example.com" }], now)[0]).not.toHaveProperty("cta_url");
  });
  it("isola os hosts e o lote, sem autorizar outros sites ou destinos", () => {
    expect(isRequinteRcaHost("requinteturismo.com.br")).toBe(true);
    expect(isRequinteRcaHost("www.requinteturismo.com.br")).toBe(true);
    expect(isRequinteRcaHost("requinteturismo.com.br.other.test")).toBe(false);
    expect(isRequinteRcaHost("immturismo.com.br")).toBe(false);
    expect(isRequinteRcaPreview("briefing-26-v1.preview.local")).toBe(true);
    expect(isRequinteRcaPreview("briefing-27-v1.preview.local")).toBe(false);
    expect(isRequinteRcaSlug("carnaval-2027-gramado")).toBe(false);
  });
});
