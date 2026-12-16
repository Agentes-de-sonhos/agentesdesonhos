import { describe, expect, it } from "vitest";
import { isCompletePresentationHost, resolveAdsPreviewFixture } from "@/lib/adsBriefingPreview";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { usesBriefingFirstFold, BRIEFING_REQUEST_TITLE } from "@/lib/briefingFirstFold";
import { isEditorialTheme } from "@/lib/agencySiteTheme";

describe("primeira dobra de quatro sites", () => {
  it.each(["13", "26", "27", "30"])("briefing %s usa o padrão sem CTA extra", (n) => {
    const job = `briefing-${n}-v1`;
    const fixture = resolveAdsPreviewFixture(job)!;
    expect(usesBriefingFirstFold(fixture.info.hostname, !!fixture.profile.presentation)).toBe(true);
    expect(isEditorialTheme(fixture.info.hostname)).toBe(true);
    expect(fixture.profile.heroPresentation?.cta).toBeUndefined();
    expect(fixture.profile.requestCenter).toMatchObject({ title: BRIEFING_REQUEST_TITLE, titlePlacement: "above-card" });
    expect(fixture.strictBackendBlock).toBe(true);
  });

  it("alcança apenas os domínios oficiais de Viaje na Magia e Dream Trip", () => {
    for (const host of ["viajenamagia.com.br", "www.viajenamagia.com.br", "dreamtripviagens.com.br", "www.dreamtripviagens.com.br"]) {
      expect(usesBriefingFirstFold(host, false)).toBe(true);
      expect(resolveSiteProfile(host).requestCenter).toMatchObject({ title: BRIEFING_REQUEST_TITLE, notice: undefined });
    }
    for (const host of ["fake.dreamtripviagens.com.br", "requinteturismo.com.br", "immturismo.com.br", "fake.viajenamagia.com.br", "briefing-30-v1.preview.local"]) {
      expect(usesBriefingFirstFold(host, false)).toBe(false);
      expect(isCompletePresentationHost(host)).toBe(false);
    }
  });

  it("preserva os dados do briefing sem importar preços, contatos ou identidade da IMM", () => {
    const fixture = resolveAdsPreviewFixture("briefing-13-v1")!;
    expect(fixture.info).toMatchObject({
      agency_name: "Dream Trip Viagens", public_slug: null, agency_slug: "", city: "Canoinhas",
      primary_color: "#691446", secondary_color: "#E8520F",
    });
    expect(fixture.profile.destinations?.map(d => d.title)).toEqual([
      "Porto de Galinhas", "Natal", "Rio de Janeiro", "Buenos Aires", "Santiago", "Caribe e México",
    ]);
    expect(fixture.profile.about?.text).toContain("Lucas e Paloma");
    expect(fixture.profile.sections?.offers).toBe(false);
    expect(fixture.profile.sections?.flights).toBe(false);
    expect(JSON.stringify(fixture)).not.toMatch(/Ivete|@immturismo|\+551199694/);
  });
});
