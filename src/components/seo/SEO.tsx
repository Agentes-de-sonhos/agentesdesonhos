import { isAgencySearchExcluded } from "@/lib/agencySearchExclusions";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
} from "@/lib/seo";
import { canonicalAgencyHost } from "@/lib/agencySharePreview";
import { mundoSeoPage, MUNDO_ORIGIN, MUNDO_SITE_NAME, mundoPageJsonLd } from "@/lib/mundoSeo";

function isPlatformHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")
    || host === "agentesdesonhos.com.br" || host.endsWith(".agentesdesonhos.com.br")
    || host.endsWith(".lovable.app") || host.endsWith(".lovableproject.com");
}

interface SEOProps {
  /** Page title. If omitted, uses the default site title. */
  title?: string;
  /** Keeps a supplied title verbatim instead of appending the platform name. */
  exactTitle?: boolean;
  /** Meta description. Falls back to a generic site description. */
  description?: string;
  /** Canonical path (starting with /) or full URL. Defaults to current pathname. */
  canonical?: string;
  /** When true, blocks indexing and following. Use for all authenticated + client-shared pages. */
  noindex?: boolean;
  /** Optional absolute image URL for social previews. */
  image?: string;
  /** Open Graph type. Defaults to "website". */
  ogType?: "website" | "article" | "profile";
  /** Optional JSON-LD payload (Object or Array). */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  /** og:site_name override (white-label sites use the agency name). */
  siteName?: string;
  /** Alt text for the share image. */
  imageAlt?: string;
  /** MIME type of the share image. */
  imageType?: string;
  /** The tenant router owns metadata for registered pilot routes. */
  pilotOwner?: boolean;
}

/**
 * Per-route head manager. Emits title, meta description, canonical, robots,
 * Open Graph, Twitter Card and optional JSON-LD. Deduplicates via react-helmet-async.
 *
 * Does NOT touch layout, business logic, auth, or user data. Safe to drop in any page.
 */
export function SEO({
  title,
  exactTitle = false,
  description,
  canonical,
  noindex = false,
  image,
  ogType = "website",
  jsonLd,
  siteName = SITE_NAME,
  imageAlt = "Agentes de Sonhos — Plataforma para agentes de viagens",
  imageType = "image/png",
  pilotOwner = false,
}: SEOProps) {
  const location = useLocation();
  const pathname = location?.pathname ?? "/";
  // Existing page-level SEO must agree with the pilot owner, not overwrite it.
  const pilot = typeof window !== "undefined" ? mundoSeoPage(window.location.hostname, pathname) : null;
  if (pilot && !pilotOwner && pathname.replace(/\/+$/, "") !== "/xcaret") return null;
  if (pilot) {
    title = pilot.title;
    description = pilot.description;
    canonical = pilot.canonical;
    exactTitle = true;
    siteName = MUNDO_SITE_NAME;
    if (pathname.replace(/\/+$/, "") !== "/xcaret") {
      jsonLd = jsonLd ?? mundoPageJsonLd(pathname);
      image = `${MUNDO_ORIGIN}/og/share-mundo.jpg`;
      imageAlt = "Logotipo O Mundo em Cores";
      imageType = "image/jpeg";
    }
  }
  const finalTitle = title && exactTitle
    ? title
    : title
    ? title.includes(SITE_NAME)
      ? title
      : `${title} | ${SITE_NAME}`
    : `${SITE_NAME} | Sistema para Agências de Viagens`;
  const finalDescription =
    description ??
    "Sistema completo para agências de viagens com CRM, orçamentos, roteiros, carteira digital, financeiro e gestão de vendas em uma única plataforma.";
  // Sites de agências (domínio próprio) se autocanonicalizam no próprio host;
  // somente a plataforma usa o domínio Agentes de Sonhos como base.
  const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
  const agencyOrigin = host && !isPlatformHost(host)
    ? `https://${canonicalAgencyHost(host)}`
    : null;
  const rawCanonical = canonical ?? pathname;
  const finalCanonical = agencyOrigin && !/^https?:\/\//i.test(rawCanonical)
    ? agencyOrigin + (rawCanonical.startsWith("/") ? rawCanonical : `/${rawCanonical}`)
    : absoluteUrl(rawCanonical);
  const finalImage = image ?? DEFAULT_OG_IMAGE;
  // An explicit tenant exclusion must not be overwritten by a page's
  // default indexable SEO, notably the shared legal pages.
  const excluded = typeof window !== "undefined" &&
    isAgencySearchExcluded(window.location.hostname, pathname);
  const robotsContent = noindex ? "noindex, nofollow" : excluded ? "noindex, follow" : "index, follow";

  return (
    <Helmet prioritizeSeoTags>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      <meta name="robots" content={robotsContent} />
      <link rel="canonical" href={finalCanonical} />

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:url" content={finalCanonical} />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:image" content={finalImage} />
      <meta property="og:image:type" content={imageType} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={imageAlt} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={finalImage} />
      <meta name="twitter:image:alt" content={imageAlt} />

      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </Helmet>
  );
}

// Note: SITE_URL, SITE_NAME and DEFAULT_OG_IMAGE are exported from
// "@/lib/seo" — do not re-export them here (react-refresh/only-export-components).