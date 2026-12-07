import { describe, expect, it } from "vitest";
import { adaptDisneyDraft, DISNEY_EDITORIAL } from "@/lib/cruiseShips/disneyEditorial";
import { cruiseProductMap } from "@/lib/cruiseShips/productMap";
import { DISNEY_PREVIEW_PHOTOS, withDisneyPreviewMedia } from "@/lib/cruiseShips/disneyPreviewMedia";
import { NORWEGIAN_LUNA } from "@/lib/cruiseShips/norwegianLuna";

const ships = DISNEY_EDITORIAL.ships.map(s => adaptDisneyDraft(s, "Agência Teste"));
describe("Disney shared template data", () => {
  it("preserves all 37 dated examples, without promoting them to live sailings", () => {
    expect(ships.flatMap(s => s.routes.products ?? [])).toHaveLength(37);
    for (const [i, ship] of ships.entries()) {
      expect(ship.routes.products?.map(p => p.exampleDate)).toEqual(DISNEY_EDITORIAL.ships[i].routes.examples.map(e => e.date));
      expect(ship.routes.feed.sailings).toEqual([]);
    }
  });
  it("maps every example but never draws lines for the 36 unverified orders", () => {
    const unverified = ships.flatMap(s => (s.routes.products ?? []).filter(p => p.unorderedPorts).map(p => ({ p, s })));
    expect(unverified).toHaveLength(36);
    for (const { p, s } of unverified) {
      const map = cruiseProductMap(p, s.routes.coordinates);
      expect(map.ports.length).toBeGreaterThan(0);
      expect(map.drawLine).toBe(false);
      expect(p.days).toEqual([]);
    }
  });
  it("draws only the confirmed Wish sequence, without bridging missing coordinates", () => {
    const wish = ships.find(s => s.shipSlug === "disney-wish");
    const product = wish?.routes.products?.find(p => !p.unorderedPorts);
    if (!wish || !product) throw new Error("Missing confirmed Wish sequence");
    expect(cruiseProductMap(product, wish.routes.coordinates)).toEqual({ ports: ["Port Canaveral", "Nassau", "Disney Castaway Cay", "Port Canaveral"], missing: [], drawLine: true });
    const coordinates = { ...wish.routes.coordinates }; delete coordinates["Nassau"];
    expect(cruiseProductMap(product, coordinates).drawLine).toBe(false);
    expect(cruiseProductMap(product, coordinates).missing).toEqual(["Nassau"]);
  });
  it("preserves the Luna's nine verified maps", () => {
    expect(NORWEGIAN_LUNA.routes.products).toHaveLength(9);
    for (const product of NORWEGIAN_LUNA.routes.products ?? []) expect(cruiseProductMap(product, NORWEGIAN_LUNA.routes.coordinates).drawLine).toBe(true);
  });
  it("uses all 43 reviewed photos in ship-specific galleries, with concept labels preserved", () => {
    const reviewed = ships.map((ship) => withDisneyPreviewMedia(ship));
    expect(reviewed.flatMap(s => s.photos)).toHaveLength(43);
    for (const s of reviewed) {
      const source = DISNEY_PREVIEW_PHOTOS.filter(p => p.ship === s.shipSlug);
      expect(s.photos.map(p => p.key)).toEqual(source.map(p => p.key));
      expect(source.some(p => p.key === s.hero.image)).toBe(true);
      for (const p of source.filter(p => p.render)) expect(s.photos.find(photo => photo.key === p.key)?.label).toContain("Render");
    }
  });
});