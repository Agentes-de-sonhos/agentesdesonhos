import { describe, expect, it } from "vitest";
import { hasReplicatedOffersHome } from "@/lib/offerReplicaPresentation";

describe("IMM offers showcase replicas", () => {
  it.each(["curtiviagens.com.br", "pristur.com.br", "shoppingviagens.com.br", "innovati.tur.br"])("allows only the verified aliases of %s", (domain) => {
    expect(hasReplicatedOffersHome(domain)).toBe(true);
    expect(hasReplicatedOffersHome("www." + domain)).toBe(true);
    expect(hasReplicatedOffersHome(domain + ".example.com")).toBe(false);
  });
  it.each(["immturismo.com.br", "agentesdesonhos.com.br", "vitrine.tur.br", "paraisoviagens.com"])("does not enable replicas for %s", (domain) => {
    expect(hasReplicatedOffersHome(domain)).toBe(false);
  });
});
