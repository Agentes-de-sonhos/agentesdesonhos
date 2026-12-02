import { describe, expect, it } from "vitest";
import { UNIVERSAL_HOTELS } from "@/components/landing/universal/content";
import { getUniversalHotelPage, isOfficialOnlyHotel, UNIVERSAL_OFFICIAL_PHOTOS, universalHotelSlugByName } from "@/components/landing/universal/universalHotelsCatalog";

describe("páginas dos hotéis da Universal", () => {
  it("todos os 11 hotéis da galeria têm página própria", () => {
    expect(UNIVERSAL_HOTELS).toHaveLength(11);
    for (const h of UNIVERSAL_HOTELS) {
      const slug = universalHotelSlugByName(h.name);
      expect(slug, h.name).toBeTruthy();
      const page = getUniversalHotelPage(slug!);
      expect(page?.name).toBe(h.name);
      expect(isOfficialOnlyHotel(slug!), slug).toBe(true);
      expect(page!.photos.length, slug).toBeGreaterThanOrEqual(10);
      expect(page!.photos.length, slug).toBeLessThanOrEqual(12);
      for (const p of page!.photos) expect(p.url.startsWith("/__l5e/"), p.url).toBe(true);
      for (const p of UNIVERSAL_OFFICIAL_PHOTOS[slug!].photos) expect(p.authorization && p.sourceUrl && p.credit).toBeTruthy();
      expect(page!.galleryCredit).toBe("Loews Hotels & Co");
      expect(page!.google?.rating).toBeGreaterThan(0);
      expect(page!.google!.reviews!.length).toBeGreaterThan(0);
      expect(page!.location?.lat).toBeCloseTo(28.4, 0);
      expect(page!.description, slug).toHaveLength(4);
      expect(page!.amenities.length, slug).toBeGreaterThanOrEqual(6);
      expect(page!.amenities.length, slug).toBeLessThanOrEqual(8);
    }
  });
  it("Sapphire Falls usa só fotos oficiais autorizadas e nenhum dado copiado do Google", () => {
    const page = getUniversalHotelPage("loews-sapphire-falls")!;
    expect(page.google?.rating).toBe(4.5);
    expect(page.google?.totalReviews).toBe(14157);
    expect(page.photos.every((p) => !p.credit)).toBe(true);
    expect(page.galleryCredit).toBe("Loews Hotels & Co");
    for (const p of UNIVERSAL_OFFICIAL_PHOTOS["loews-sapphire-falls"].photos) {
      expect(p.authorization && p.sourceUrl && p.credit).toBeTruthy();
    }
    expect(page.location?.mapsUrl).toMatch(/^https:\/\/maps\.google\.com\//);
    expect(page.description).toHaveLength(4);
    expect(page.amenities.length).toBeGreaterThanOrEqual(6);
    expect(page.amenities.length).toBeLessThanOrEqual(8);
    expect(page.description.join(" ")).toMatch(/não está incluído/);
  });
  it("nenhuma foto do Google volta para as galerias", () => {
    for (const slug of Object.keys(UNIVERSAL_OFFICIAL_PHOTOS)) {
      expect(getUniversalHotelPage(slug)!.photos.some((p) => /googleusercontent|\/universal-hotels\//.test(p.url))).toBe(false);
    }
  });
  it("Express Unlimited só aparece como incluído na Signature Collection", () => {
    for (const slug of ["helios-grand", "aventura", "cabana-bay", "stella-nova", "terra-luna", "endless-summer-surfside", "endless-summer-dockside"]) {
      expect(getUniversalHotelPage(slug)!.amenities.some((a) => a.label === "Universal Express Unlimited incluído"), slug).toBe(false);
    }
    for (const slug of ["loews-portofino-bay", "hard-rock-hotel", "loews-royal-pacific"]) {
      expect(getUniversalHotelPage(slug)!.amenities.some((a) => a.label === "Universal Express Unlimited incluído"), slug).toBe(true);
    }
  });
  it("slug desconhecido não gera página", () => {
    expect(getUniversalHotelPage("inexistente")).toBeNull();
  });
});
