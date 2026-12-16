import { withSiteContacts } from "@/lib/agencySiteContacts";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";
import { describe, expect, it } from "vitest";
import { resolveAdsPreviewFixture } from "@/lib/adsBriefingPreview";
import { dreamTripAvailableFlights, dreamTripAvailableOffers, DREAM_TRIP_PREVIEW_HOST } from "@/lib/dreamTripCatalog";
import { primaryRequestServices, serviceByKey } from "@/lib/agencySiteRequests";
import { dreamTripBannerPhotos, isDreamTripHighlightCreditLink } from "@/lib/dreamTripHighlightPhotos";
import { CAR_RENTAL_PATH, TRAVEL_INSURANCE_PATH, agencyServiceLandingMode } from "@/lib/agencyServiceLandings";
import type { PublicOffer } from "@/lib/offers";
import type { FlightSpotlightRow } from "@/lib/immFlightSpotlight";

describe("catálogo independente da Dream Trip", () => {
  it("mantém o mesmo código de pacote e modifica só a ordem e o rótulo da Dream Trip", () => {
    expect(primaryRequestServices(DREAM_TRIP_PREVIEW_HOST).map(x=>x.key).slice(0,2)).toEqual(["pacotes","aereo"]);
    expect(serviceByKey("pacotes", DREAM_TRIP_PREVIEW_HOST)).toEqual({ ...serviceByKey("pacotes"), label: "Pacotes completos" });
    expect(primaryRequestServices("briefing-26-v1.preview.local")[0].key).toBe("aereo");
  });

  it("começa vazio e aceita apenas registros vigentes", () => {
    const now = new Date("2026-12-16T18:00:00Z");
    expect(dreamTripAvailableFlights(undefined, now)).toEqual([]);
    expect(dreamTripAvailableOffers(undefined, +now)).toEqual([]);
    const offer = { status:"published", expires_at:"2027-01-30T00:00:00Z" } as PublicOffer;
    expect(dreamTripAvailableOffers([offer, { ...offer, expires_at:"2026-01-01" }], +now)).toEqual([offer]);
    const row = { market:"nacional", out:"2027-01-20", id:"owned" } as FlightSpotlightRow;
    expect(dreamTripAvailableFlights([row, { ...row, out:"2026-01-01" }], now)).toEqual([row]);
  });

  it("mantém os três banners, os créditos e os links de serviços na prévia", () => {
    const { profile } = resolveAdsPreviewFixture("briefing-13-v1")!;
    expect(profile.hero?.map(s=>s.kicker)).toEqual(["PORTO DE GALINHAS E MACEIÓ", "MIAMI", "PUNTA CANA"]);
    expect(profile.nav?.map(item=>item.to)).toEqual(expect.arrayContaining([CAR_RENTAL_PATH, TRAVEL_INSURANCE_PATH]));
    expect(dreamTripBannerPhotos.every(p=>isDreamTripHighlightCreditLink(p.source ?? "") && isDreamTripHighlightCreditLink(p.licenseUrl ?? ""))).toBe(true);
  });
});

describe("isolamento do lançamento", () => {
  it.each(["dreamtripviagens.com.br", "www.dreamtripviagens.com.br"])("usa perfil público só no domínio %s", host => {
    expect(resolveSiteProfile(host)).toMatchObject({ presentation: false, key: "dreamTripBriefing13", sections: {offers:false, flights:false} });
    expect(resolveSiteProfile(host).requestCenter?.notice).toBeUndefined();
    expect(agencyServiceLandingMode(host, host)).toBe("live");
    expect(agencyServiceLandingMode(host, "example.com")).toBe(null);
    expect(siteThemeRootClass(host)).toContain("wl-std-dream-trip");
    expect(primaryRequestServices(host)[0].label).toBe("Pacotes completos");
    expect(withSiteContacts({hostname:host,phone:"47997844987"}).phone).toBe("5547999618124");
  });
  it("mantém a prévia sem envios e nunca usa os dados da agência em outro domínio", () => {
    expect(resolveAdsPreviewFixture("briefing-13-v1")?.strictBackendBlock).toBe(true);
    expect(resolveSiteProfile("example.com").key).not.toBe("dreamTripBriefing13");
  });
});
