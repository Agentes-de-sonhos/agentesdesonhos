import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { resolveSiteTheme } from "@/lib/agencySiteTheme";
import { resolveAgencyLogoOverride } from "@/lib/agencySiteBrand";
import { JE_OFFICIAL_TENANT, isJeOfficialHost } from "@/lib/jeViagensReview";
import { isTenantPasswordProtected } from "@/lib/agencySitePassword";

describe("JE Viagens protected domain", () => {
  it.each(["jeviagens.tur.br", "www.jeviagens.tur.br"])("uses the approved presentation on %s", (host) => {
    expect(isJeOfficialHost(host)).toBe(true);
    expect(resolveSiteProfile(host).key).toBe("jeViagensOfficial");
    expect(resolveSiteTheme(host)).toBe("siteBaseEditorial");
    expect(resolveAgencyLogoOverride(host)).toBe("/je-viagens/logo-je-viagens.png");
  });
  it("does not treat a lookalike hostname or the review profile as production", () => {
    expect(isJeOfficialHost("jeviagens.tur.br.example.com")).toBe(false);
    expect(resolveSiteProfile("briefing-30-v1.preview.local").key).toBe("jeViagensBriefing30");
    expect(isTenantPasswordProtected("00000000-0000-0000-0000-00000000ad30")).toBe(false);
    expect(isTenantPasswordProtected(JE_OFFICIAL_TENANT)).toBe(true);
  });
});
