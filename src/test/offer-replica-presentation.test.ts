import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { hasReplicatedOffersHome } from "@/lib/offerReplicaPresentation";

describe("IMM offers showcase replicas", () => {
  it.each(["curtiviagens.com.br", "pristur.com.br", "shoppingviagens.com.br", "innovati.tur.br", "omundoemcores.com.br"])("allows only the verified aliases of %s", (domain) => {
    expect(hasReplicatedOffersHome(domain)).toBe(true);
    expect(hasReplicatedOffersHome("www." + domain)).toBe(true);
    expect(hasReplicatedOffersHome(domain + ".example.com")).toBe(false);
  });
  it("activates the real O Mundo em Cores site without exposing offers in synthetic previews", () => {
    for (const hostname of ["omundoemcores.com.br", "www.omundoemcores.com.br"]) {
      const profile = resolveSiteProfile(hostname);
      expect(profile.key).toBe("mundoEmCoresBriefing14");
      expect(profile.demo).toBeFalsy();
      expect(profile.presentation).toBeFalsy();
      expect(hasReplicatedOffersHome(hostname)).toBe(true);
    }
    expect(hasReplicatedOffersHome("briefing-14-v1.preview.local")).toBe(false);
  });
  it.each(["immturismo.com.br", "agentesdesonhos.com.br", "vitrine.tur.br", "paraisoviagens.com"])("does not enable replicas for %s", (domain) => {
    expect(hasReplicatedOffersHome(domain)).toBe(false);
  });
});
