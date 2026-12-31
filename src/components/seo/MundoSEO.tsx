import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { SEO } from "./SEO";
import { MUNDO_ORIGIN, MUNDO_SITE_NAME, mundoSeoPage, isMundoSeoHost, mundoPageJsonLd } from "@/lib/mundoSeo";

/** Mounted in both the tenant router and the standalone November campaign. */
export function MundoSEO({ hostname, phone }: { hostname: string; phone?: string | null }) {
  const { pathname } = useLocation();
  const page = mundoSeoPage(hostname, pathname);
  // Remove the static neutral tags before Helmet's deferred update. Development
  // source attributes can prevent Helmet from matching an adopted neutral tag.
  useLayoutEffect(() => {
    if (!page) return;
    document.head.querySelectorAll('meta[name="description"]:not([data-rh]), meta[property^="og:"]:not([data-rh]), meta[name^="twitter:"]:not([data-rh])')
      .forEach(tag => tag.remove());
  }, [page?.canonical]);
  // Xcaret owns its previously validated service/contact schema.
  if (!page || pathname.replace(/\/+$/, "") === "/xcaret") return null;
  const noindex = !isMundoSeoHost(window.location.hostname);
  return <SEO {...page} pilotOwner exactTitle siteName={MUNDO_SITE_NAME} noindex={noindex}
    image={`${MUNDO_ORIGIN}/og/share-mundo.jpg`} imageType="image/jpeg" imageAlt="Logotipo O Mundo em Cores"
    jsonLd={mundoPageJsonLd(pathname, phone)} />;
}
