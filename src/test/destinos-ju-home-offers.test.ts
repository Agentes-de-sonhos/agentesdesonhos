import { describe, expect, it } from "vitest";
import { destinosJuOfferHomeOrder, hasReplicatedOffersHome } from "@/lib/offerReplicaPresentation";

describe("Destinos com a Ju home offers", () => {
  it("enables the shared offer presentation only on registered replica hosts", () => {
    expect(hasReplicatedOffersHome("www.destinoscomaju.com.br")).toBe(true);
    expect(hasReplicatedOffersHome("destinoscomaju.com.br")).toBe(true);
    expect(hasReplicatedOffersHome("destinoscomaju.com.br.example.org")).toBe(false);
    expect(hasReplicatedOffersHome("agentedesonhoproject.lovable.app")).toBe(false);
  });
  it("puts live offers after the introduction and keeps Xcaret after cruises", () => {
    const sections = destinosJuOfferHomeOrder(true);
    expect(Object.entries(sections).sort((a,b) => a[1]-b[1]).map(([section]) => section)).toEqual([
      "signature", "offers", "orlando", "destinations", "resorts", "authority", "modules",
    ]);
    expect(destinosJuOfferHomeOrder(false)).not.toHaveProperty("offers");
  });
});
