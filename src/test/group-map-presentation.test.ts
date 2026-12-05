import { describe, expect, it } from "vitest";
import { ELAS_VIAJAM_2027 } from "@/lib/circuits/elasViajam2027";
import { groupMapStops } from "@/lib/circuits/groupMapPresentation";

const stops = (slug: string) => {
  const tour = ELAS_VIAJAM_2027.find(t => t.slug === slug);
  if (!tour) throw new Error("Missing tour");
  return groupMapStops(tour);
};
describe("group itinerary map facts", () => {
  it("keeps excursion stops without overnight nights", () => {
    expect(stops("tailandia-2027").find(s => s.nome === "Maeklong")?.nights).toBe(0);
    expect(stops("egito-nilo-2027").find(s => s.nome === "Abu Simbel")?.nights).toBe(0);
  });
  it("uses the confirmed city nights, not day counts", () => {
    expect(stops("tailandia-2027").filter(s => s.nights).map(s => [s.nome, s.nights])).toEqual([["Bangkok", 3], ["Chiang Rai", 1], ["Chiang Mai", 2], ["Phuket", 3]]);
    expect(stops("egito-nilo-2027").find(s => s.nome === "Cairo")?.nights).toBe(6);
  });
  it("ends Thailand in Phuket, not the Phi Phi excursion", () => {
    expect(stops("tailandia-2027").filter(s => s.end).map(s => s.nome)).toEqual(["Phuket"]);
  });
  it.each([["mendoza-vendimia-2027", "Mendoza"], ["egito-nilo-2027", "Cairo"], ["tunisia-2027", "Tunis"]])("marks return journeys at their actual destination endpoints: %s", (slug, city) => {
    expect(stops(slug).filter(s => s.start && s.end).map(s => s.nome)).toEqual([city]);
  });
  it("preserves coordinates and all original stops", () => {
    for (const tour of ELAS_VIAJAM_2027) expect(groupMapStops(tour).map(s => [s.nome, s.latitude, s.longitude])).toEqual(tour.groupContent?.map.paradas.map(s => [s.nome, s.latitude, s.longitude]));
  });
});