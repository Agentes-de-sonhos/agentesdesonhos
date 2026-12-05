import { describe, expect, it } from "vitest";
import { DISNEY_PREVIEW_PHOTOS, DISNEY_PREVIEW_VIDEOS, withDisneyPreviewMedia } from "@/lib/cruiseShips/disneyPreviewMedia";
import { adaptDisneyDraft, DISNEY_EDITORIAL } from "@/lib/cruiseShips/disneyEditorial";
import review from "../../docs/disney-cruise-media-review.json";

describe("Disney reviewed preview media", () => {
  it("keeps authorization as the owner's declaration, not an independently verified license", () => {
    expect(review.authorization.status).toBe("owner_declared");
    expect(review.authorization.notAnIndependentLicenseVerification).toBe(true);
  });
  it("includes 43 visually reviewed images, excluding people, unknown ship and duplicate candidates", () => {
    expect(DISNEY_PREVIEW_PHOTOS).toHaveLength(43);
    expect(DISNEY_PREVIEW_PHOTOS.some(p => p.key === "wonder-candidato-5")).toBe(false);
    expect(DISNEY_PREVIEW_PHOTOS.some(p => p.key === "fantasy-candidato-4")).toBe(false);
    for (const s of DISNEY_EDITORIAL.ships) expect(DISNEY_PREVIEW_PHOTOS.some(p => p.ship === s.shipSlug)).toBe(true);
  });
  it("labels concept images rather than claiming they are real ship photographs", () => {
    expect(DISNEY_PREVIEW_PHOTOS.filter(p => p.render)).toHaveLength(3);
    expect(DISNEY_PREVIEW_PHOTOS.filter(p => p.ship === "disney-believe").every(p => p.render)).toBe(true);
  });
  it("enables eight verified videos and withholds the Dream reference until its ship is confirmed", () => {
    expect(Object.keys(DISNEY_PREVIEW_VIDEOS)).toHaveLength(8);
    expect(DISNEY_PREVIEW_VIDEOS['disney-dream']).toBeUndefined();
    expect(DISNEY_PREVIEW_VIDEOS['disney-wish'].id).toBe('oMJIrnbdpvM');
  });
  it("applies only the current ship's assets and safely matched cabin categories without changing editorial data", () => {
    for (const s of DISNEY_EDITORIAL.ships) {
      const base = adaptDisneyDraft(s, "Alfa");
      const result = withDisneyPreviewMedia(base);
      expect(base.assets).toEqual({});
      expect(Object.keys(result.assets)).toEqual(DISNEY_PREVIEW_PHOTOS.filter(p => p.ship === s.shipSlug).map(p => p.key));
      for (const c of result.cabins.items) if (c.image) expect(result.assets[c.image]).toBeTruthy();
    }
  });
});

describe("Bagagem Disney cabin release", () => {
  it("supplies a distinct picture for every category on the eight ships, and declares renders", () => {
    const ships = DISNEY_EDITORIAL.ships.filter(ship => ship.shipSlug !== "disney-believe");
    const pictures: string[] = [];
    let renders = 0;
    for (const ship of ships) {
      const base = adaptDisneyDraft(ship, "Bagagem na Mão");
      const updated = withDisneyPreviewMedia(base, true);
      expect(updated.cabins.items).toHaveLength(4);
      for (const cabin of updated.cabins.items) {
        expect(cabin.image).toBeTruthy();
        const url = updated.assets[cabin.image!];
        expect(url).toBeTruthy();
        pictures.push(url);
        if (cabin.imageIsRender) renders++;
      }
    }
    expect(ships).toHaveLength(8);
    expect(new Set(pictures).size).toBe(32);
    expect(renders).toBe(5);
  });
});
