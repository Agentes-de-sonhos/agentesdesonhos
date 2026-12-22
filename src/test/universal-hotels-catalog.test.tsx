import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { UNIVERSAL_HOTELS } from "@/components/landing/universal/content";
import { getUniversalHotelPage, universalHotelSlugByName, UNIVERSAL_HOTEL_CATEGORIES, UNIVERSAL_HOTEL_TEXTS } from "@/components/landing/universal/universalHotelsCatalog";

describe("páginas dos hotéis da Universal", () => {
  it("todos os 11 hotéis da galeria têm página própria", () => {
    expect(UNIVERSAL_HOTELS).toHaveLength(11);
    for (const h of UNIVERSAL_HOTELS) {
      const slug = universalHotelSlugByName(h.name);
      expect(slug, h.name).toBe(h.slug);
      const page = getUniversalHotelPage(slug!);
      expect(page?.name).toBe(h.name);
      expect(page!.photos.length).toBeGreaterThanOrEqual(5);
      for (const p of page!.photos) expect(existsSync(`public${p.url}`), p.url).toBe(true);
      expect(page!.google?.rating).toBeGreaterThan(0);
      expect(page!.google!.reviews!.length).toBeGreaterThan(0);
      expect(page!.location?.lat).toBeCloseTo(28.4, 0);
      expect(page!.description).toHaveLength(3);
      expect(page!.amenities.length).toBeGreaterThanOrEqual(5);
    }
  });
  it("classifica cada hotel nas três categorias oficiais e mantém a listagem sincronizada", () => {
    const expected = {
      "Signature Collection": ["loews-portofino-bay", "hard-rock-hotel", "loews-royal-pacific", "helios-grand", "loews-sapphire-falls"],
      "Prime Value Hotels": ["aventura", "stella-nova", "terra-luna"],
      "Value Inns and Suites": ["cabana-bay", "endless-summer-surfside", "endless-summer-dockside"],
    };
    expect(UNIVERSAL_HOTEL_CATEGORIES).toEqual(Object.keys(expected));
    for (const category of UNIVERSAL_HOTEL_CATEGORIES) {
      expect(UNIVERSAL_HOTELS.filter((hotel) => hotel.category === category).map((hotel) => hotel.slug)).toEqual(expected[category]);
    }
    for (const hotel of UNIVERSAL_HOTELS) {
      expect(hotel.category).toBe(UNIVERSAL_HOTEL_TEXTS[hotel.slug].category);
    }
  });
  it("inclui Express Unlimited apenas nos três hotéis elegíveis, não em toda a Signature Collection", () => {
    const eligible = UNIVERSAL_HOTELS.filter((hotel) =>
      getUniversalHotelPage(hotel.slug)?.amenities.some((amenity) => amenity.label === "Universal Express Unlimited incluído"),
    );
    expect(eligible.map((hotel) => hotel.slug)).toEqual(["loews-portofino-bay", "hard-rock-hotel", "loews-royal-pacific"]);
    for (const slug of ["helios-grand", "loews-sapphire-falls"]) {
      expect(UNIVERSAL_HOTELS.find((hotel) => hotel.slug === slug)?.description).toContain("Express Unlimited não incluído");
      expect(getUniversalHotelPage(slug)?.description.join(" ")).toContain("Universal Express Unlimited não está incluído");
    }
  });
  it("slug desconhecido não gera página", () => {
    expect(getUniversalHotelPage("inexistente")).toBeNull();
  });
});
