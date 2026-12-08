import type { CSSProperties, ReactNode } from "react";
import { agencyPublicSiteBrandInput, type AgencyDomainInfo } from "@/lib/agencyDomains";
import { brandThemeVars, resolveBrandPalette } from "@/lib/brandTheme";
import { isBagagemServiceLanding, isCurtiServiceLanding, isImmServiceLanding, isMundoServiceLanding } from "@/lib/agencyServiceLandings";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { usesSiteStandard } from "@/lib/siteStandard";
import "./serviceLandingTheme.css";

export function ServiceLandingTheme({ info, children }: { info: AgencyDomainInfo; children: ReactNode }) {
  // Bagagem: inherit the official home's tokens from the surrounding layout
  // rather than replacing them with the generic service palette.
  if (isBagagemServiceLanding(info.hostname) || isMundoServiceLanding(info.hostname) || usesSiteStandard(resolveSiteProfile(info.hostname).key)) {
    return <div className="service-landing-theme service-landing-bagagem">{children}</div>;
  }
  const input = agencyPublicSiteBrandInput(info);
  const colors = resolveBrandPalette(input);

  // Scoped to the content: never mutate the site's header/footer or other pages.
  // Reuse Shopping's existing public-site override when defined on its layout.
  const tokens = {
    ...brandThemeVars(input),
    "--primary": "var(--shopping-brand-red-hsl, var(--brand-primary-hsl))",
    "--primary-foreground": "var(--shopping-brand-on-primary-hsl, var(--brand-on-primary-hsl))",
    "--ring": "var(--shopping-brand-red-hsl, var(--brand-primary-hsl))",
    "--service-accent": "var(--shopping-brand-red, var(--brand-primary))",
    "--service-readable": `var(--shopping-brand-red, ${colors.primaryReadable})`,
    "--service-on-accent": "var(--shopping-brand-on-primary, var(--brand-on-primary))",
  } as CSSProperties;

  return <div className={`service-landing-theme${isImmServiceLanding(info.hostname) ? " service-landing-imm" : isCurtiServiceLanding(info.hostname) ? " service-landing-curti" : ""}`} style={tokens}>{children}</div>;
}
