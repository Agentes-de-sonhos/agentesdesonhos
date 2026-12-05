import { describe, expect, it } from "vitest";
import { ELAS_VIAJAM_2027 } from "@/lib/circuits/elasViajam2027";
import { circuitNights } from "@/lib/circuits/presentation";

describe("Elas Viajam 2027 apresentação", () => {
  it("noites por cidade somam o total de cada roteiro", () => {
    const totals: Record<string, number> = { "tailandia-2027": 9, "mendoza-vendimia-2027": 5, "tunisia-2027": 9, "singapura-bali-2027": 12 };
    for (const [slug, n] of Object.entries(totals)) {
      const c = ELAS_VIAJAM_2027.find(t => t.slug === slug)!;
      expect(Object.values(c.cityNights!).reduce((a, b) => a + b, 0)).toBe(n);
    }
    const th = ELAS_VIAJAM_2027.find(t => t.slug === "tailandia-2027")!;
    expect(circuitNights(th, "Bangkok")).toBe(3);
    expect(circuitNights(th, "Maeklong")).toBe(0);
  });
  it("encontro no aeroporto fica dentro do dia 1", () => {
    const th = ELAS_VIAJAM_2027.find(t => t.slug === "tailandia-2027")!;
    expect(th.itinerary[0].description).toMatch(/22 horas/);
    expect(th.groupContent?.beforeDeparture).toBeUndefined();
  });
});
