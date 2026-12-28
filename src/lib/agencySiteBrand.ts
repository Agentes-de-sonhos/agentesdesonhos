/**
 * Override de logotipo por hostname do site White Label.
 *
 * Regra: o cadastro da agência (`info.logo_url`) continua sendo a fonte padrão.
 * O mapa abaixo existe apenas para tenants cujo logotipo definitivo foi enviado
 * como asset do projeto (arquivo oficial da marca), e nunca afeta outros
 * domínios.
 */
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { isEditorialTheme, isLuxuryTheme } from "@/lib/agencySiteTheme";
/** Arte oficial definitiva, sem fundo (usada no cabeçalho e no rodapé). */
import destinosComAJuLogo from "@/assets/whitelabel/logo-destinos-com-a-ju-transparente.png.asset.json";
const destinosComAJuHeaderLogo = destinosComAJuLogo;
import destinosComAJuFavicon from "@/assets/whitelabel/favicon-destinos-com-a-ju.png.asset.json";
import paraisoLogo from "@/assets/whitelabel/logo-paraiso-viagens.png.asset.json";
import paraisoFavicon from "@/assets/whitelabel/favicon-paraiso-viagens.png.asset.json";
import essyaLogo from "@/assets/whitelabel/logo-essya-tur.png.asset.json";
import essyaFavicon from "@/assets/whitelabel/favicon-essya-tur.png.asset.json";
import limitesFavicon from "@/assets/whitelabel/favicon-100-limites-2.png.asset.json";
import faeLogo from "@/assets/whitelabel/logo-fae-viagens.png.asset.json";
import casaNovaLogo from "@/assets/whitelabel/logo-casa-nova-tur.png.asset.json";
import mundoEmCoresLogo from "@/assets/ads-preview/mundo-em-cores-briefing-14-logo.png.asset.json";
import dricaViagensLogo from "@/assets/ads-preview/briefing-16-v1-logo.png.asset.json";
import viajarTirismoLogo from "@/assets/ads-preview/briefing-17-v1-logo.png.asset.json";
import bagagemNaMaoLogo from "@/assets/ads-preview/briefing-19-v1-logo.png.asset.json";
import curtiViagensLogo from "@/assets/ads-preview/briefing-20-v1-logo.png.asset.json";
import karibuOfficialLogo from "@/assets/whitelabel/karibu-logo-oficial.png.asset.json";
import bardelliLogo from "@/assets/ads-preview/briefing-18-v1-logo.jpg.asset.json";
import mundoEmCoresFavicon from "@/assets/whitelabel/favicon-o-mundo-em-cores.png.asset.json";
import dricaFavicon from "@/assets/whitelabel/favicon-drica-viagens-2.png.asset.json";
import bardelliFavicon from "@/assets/whitelabel/favicon-bardelli-viagens.png.asset.json";
import immLogo from "@/assets/whitelabel/logo-imm-viagens.png.asset.json";
import pristurLogo from "@/assets/whitelabel/logo-pristur.png.asset.json";
import arenaLogo from "@/assets/ads-preview/briefing-23-v1-logo.jpeg.asset.json";

const LOGO_BY_HOSTNAME: Record<string, string> = {
  /** Requinte Turismo — logotipo aprovado na prévia (briefing 26). */
  "requinteturismo.com.br": "/requinte-turismo/logo.png",
  "www.requinteturismo.com.br": "/requinte-turismo/logo.png",
  /** Viaje na Magia — logotipo aprovado na prévia (briefing 27). */
  "viajenamagia.com.br": "/viaje-na-magia/logo.webp",
  "www.viajenamagia.com.br": "/viaje-na-magia/logo.webp",
  "briefing-30-v1.preview.local": "/je-viagens/logo-je-viagens.png",
  "jeviagens.tur.br": "/je-viagens/logo-je-viagens.png",
  "www.jeviagens.tur.br": "/je-viagens/logo-je-viagens.png",
  "briefing-22-v1.preview.local": pristurLogo.url,
  "pristur.com.br": pristurLogo.url,
  "www.pristur.com.br": pristurLogo.url,
  "immturismo.com.br": immLogo.url,
  "www.immturismo.com.br": immLogo.url,
  "arenatravelgroup.com.br": arenaLogo.url,
  "www.arenatravelgroup.com.br": arenaLogo.url,
  "destinoscomaju.com.br": destinosComAJuLogo.url,
  "www.destinoscomaju.com.br": destinosComAJuLogo.url,
  /** Versão horizontal recortada e transparente do logotipo oficial. */
  "paraisoviagens.com": paraisoLogo.url,
  "www.paraisoviagens.com": paraisoLogo.url,
  /** Emblema + assinatura tipográfica oficiais da Faé Viagens. */
  "faeviagens.com.br": faeLogo.url,
  "www.faeviagens.com.br": faeLogo.url,
  /** Casa Nova Tur — placeholder transparente enviado pela agência (host técnico). */
  "casanovatur.demo.local": casaNovaLogo.url,
  /** Briefing 14 — rascunho técnico, sem associação a domínio público. */
  "briefing-14-v1.preview.local": mundoEmCoresLogo.url,
  "omundoemcores.com.br": mundoEmCoresLogo.url,
  "www.omundoemcores.com.br": mundoEmCoresLogo.url,
  /** Briefing 16 — logo autorizado, limitado ao host sintético da prévia. */
  "briefing-16-v1.preview.local": dricaViagensLogo.url,
  "dricaviagens.com.br": dricaViagensLogo.url,
  "www.dricaviagens.com.br": dricaViagensLogo.url,
  /** Briefing 17 — logo enviado, limitado ao host sintético da prévia. */
  "briefing-17-v1.preview.local": viajarTirismoLogo.url,
  /** Briefing 19 — logo enviado, limitado ao host sintético da prévia. */
  "briefing-19-v1.preview.local": bagagemNaMaoLogo.url,
  "bagagemnamao.com.br": bagagemNaMaoLogo.url,
  "www.bagagemnamao.com.br": bagagemNaMaoLogo.url,
  "briefing-20-v1.preview.local": curtiViagensLogo.url,
  "curtiviagens.com.br": curtiViagensLogo.url,
  "www.curtiviagens.com.br": curtiViagensLogo.url,
  "briefing-21-v1.preview.local": "/karibu-logo.png",
  "kaributurismo.com.br": karibuOfficialLogo.url,
  "www.kaributurismo.com.br": karibuOfficialLogo.url,
  "essya-curti-v1.preview.local": essyaLogo.url,
  "bardelliviagens.com.br": bardelliLogo.url,
  "www.bardelliviagens.com.br": bardelliLogo.url,
};

const FAVICON_BY_HOSTNAME: Record<string, string> = {
  "briefing-30-v1.preview.local": "/je-viagens/favicon.png",
  "jeviagens.tur.br": "/je-viagens/favicon.png",
  "www.jeviagens.tur.br": "/je-viagens/favicon.png",
  "shoppingviagens.com.br": "/shopping-viagens/favicon.svg",
  "www.shoppingviagens.com.br": "/shopping-viagens/favicon.svg",
  "briefing-29-v1.preview.local": "/rb-tour/favicon.png",
  "briefing-28-v1.preview.local": "/roteiros-da-terra/favicon.png",
  "briefing-26-v1.preview.local": "/requinte-turismo/favicon.png",
  "requinteturismo.com.br": "/requinte-turismo/favicon.png",
  "www.requinteturismo.com.br": "/requinte-turismo/favicon.png",
  "briefing-27-v1.preview.local": "/viaje-na-magia/favicon.png",
  "viajenamagia.com.br": "/viaje-na-magia/favicon.png",
  "www.viajenamagia.com.br": "/viaje-na-magia/favicon.png",
  "briefing-22-v1.preview.local": "/pristur/favicon.png",
  "pristur.com.br": "/pristur/favicon.png",
  "www.pristur.com.br": "/pristur/favicon.png",
  "arenatravelgroup.com.br": "/arena-travel-group/favicon.png",
  "www.arenatravelgroup.com.br": "/arena-travel-group/favicon.png",
  "briefing-23-v1.preview.local": "/arena-travel-group/favicon.png",
  /** Pin vermelho com globo e avião da 100 Limites (aba do navegador). */
  "100limites.tur.br": limitesFavicon.url,
  "www.100limites.tur.br": limitesFavicon.url,
  "destinoscomaju.com.br": destinosComAJuFavicon.url,
  "www.destinoscomaju.com.br": destinosComAJuFavicon.url,
  "paraisoviagens.com": paraisoFavicon.url,
  "www.paraisoviagens.com": paraisoFavicon.url,
  /** Bússola dourada oficial da Essya Tur (aba do navegador). */
  "essyatur.com.br": essyaFavicon.url,
  "www.essyatur.com.br": essyaFavicon.url,
  "essya-curti-v1.preview.local": essyaFavicon.url,
  "bardelliviagens.com.br": bardelliFavicon.url,
  "www.bardelliviagens.com.br": bardelliFavicon.url,
  "omundoemcores.com.br": mundoEmCoresFavicon.url,
  "www.omundoemcores.com.br": mundoEmCoresFavicon.url,
  "briefing-14-v1.preview.local": mundoEmCoresFavicon.url,
  "dricaviagens.com.br": dricaFavicon.url,
  "www.dricaviagens.com.br": dricaFavicon.url,
  "dricaviagens.rio": dricaFavicon.url,
  "www.dricaviagens.rio": dricaFavicon.url,
  "drica-presentation.preview.local": dricaFavicon.url,
  "curtiviagens.com.br": "/curti-viagens/favicon.png",
  "www.curtiviagens.com.br": "/curti-viagens/favicon.png",
  "briefing-20-v1.preview.local": "/curti-viagens/favicon.png",
  "briefing-16-v1.preview.local": dricaFavicon.url,
};

/**
 * Metadado reutilizável: o logotipo do hostname já contém o nome da marca.
 * Quando true, a apresentação NÃO repete o nome ao lado do logotipo.
 */
const LOGO_WITH_WORDMARK_HOSTS = new Set([
  "briefing-30-v1.preview.local",
  "jeviagens.tur.br",
  "www.jeviagens.tur.br",
  "innovati.tur.br",
  "www.innovati.tur.br",
  "briefing-29-v1.preview.local",
  "briefing-28-v1.preview.local",
  "briefing-27-v1.preview.local",
  "viajenamagia.com.br",
  "www.viajenamagia.com.br",
  "briefing-22-v1.preview.local",
  "pristur.com.br",
  "www.pristur.com.br",
  "immturismo.com.br",
  "www.immturismo.com.br",
  "arenatravelgroup.com.br",
  "www.arenatravelgroup.com.br",
  "paraisoviagens.com",
  "www.paraisoviagens.com",
  "faeviagens.com.br",
  "www.faeviagens.com.br",
  "casanovatur.demo.local",
  "www.essyatur.com.br",
  "briefing-14-v1.preview.local",
  "omundoemcores.com.br",
  "www.omundoemcores.com.br",
  "briefing-16-v1.preview.local",
  "dricaviagens.com.br",
  "www.dricaviagens.com.br",
  "briefing-17-v1.preview.local",
  "briefing-19-v1.preview.local",
  "briefing-20-v1.preview.local",
  "curtiviagens.com.br",
  "www.curtiviagens.com.br",
  "briefing-21-v1.preview.local",
  "immturismo.com.br",
  "www.immturismo.com.br",
  "bagagemnamao.com.br",
  "www.bagagemnamao.com.br",
  "kaributurismo.com.br",
  "www.kaributurismo.com.br",
  "bardelliviagens.com.br",
  "www.bardelliviagens.com.br",
]);

export interface AgencyHeaderBrandPreset {
  logoOnly: boolean;
  /** Optional artwork used only in the site header. */
  logoUrl?: string;
  /** Stable header height across mobile and desktop. */
  headerClassName: string;
  /** Tenant-specific logo box; the source artwork remains unchanged. */
  logoClassName: string;
}

const NON_EDITORIAL_HEADER_BRAND_PRESET: AgencyHeaderBrandPreset = {
  logoOnly: false,
  headerClassName: "h-16",
  logoClassName: "h-10 w-auto max-w-[160px] object-contain",
};

const EDITORIAL_HEADER_BRAND_PRESET: AgencyHeaderBrandPreset = {
  logoOnly: false,
  headerClassName: "h-20",
  logoClassName: "h-12 w-auto max-w-[200px] object-contain",
};

const LUXURY_HEADER_BRAND_PRESET: AgencyHeaderBrandPreset = {
  logoOnly: false,
  headerClassName: "h-[88px]",
  logoClassName: "h-14 w-auto max-w-[240px] object-contain md:h-16 md:max-w-[280px]",
};

/**
 * Drica Viagens: o logotipo aparece em tamanho dobrado no cabeçalho e,
 * como o rodapé editorial reusa esta caixa, no rodapé também.
 */
const DRICA_HEADER_BRAND_PRESET: AgencyHeaderBrandPreset = {
  logoOnly: false,
  headerClassName: "h-24 md:h-[112px]",
  logoClassName: "h-20 w-auto max-w-[260px] object-contain md:h-24 md:max-w-[340px]",
};

/**
 * Header-only brand presentation. Kept declarative and host-scoped so artwork
 * with different proportions can be sized independently without affecting any
 * other tenant or the footer/public documents.
 */
const SHOPPING_SITE_LOGO = "/shopping-viagens/logo-transparente.webp";
const BARDELLI_SITE_LOGO = "/bardelli-viagens/logo-transparente.png";

export function resolveAgencySiteLogoOverride(hostname?: string | null): string | null {
  const host = normalizeBrandHost(hostname);
  if (host === "jeviagens.tur.br" || host === "www.jeviagens.tur.br" || host === "briefing-30-v1.preview.local") {
    return "/je-viagens/logo-je-viagens-transparente.png";
  }
  return host === "shoppingviagens.com.br" || host === "www.shoppingviagens.com.br" ? SHOPPING_SITE_LOGO : null;
}

export function resolveAgencySiteLogoUrl(info: AgencyDomainInfo): string | null {
  const host = normalizeBrandHost(info.hostname);
  if (host === "bardelliviagens.com.br" || host === "www.bardelliviagens.com.br" || host === "bardelli-mundo.preview.local") {
    return BARDELLI_SITE_LOGO;
  }
  return resolveAgencySiteLogoOverride(info.hostname) ?? resolveAgencyLogoUrl(info);
}

const SHOPPING_HEADER_BRAND_PRESET: AgencyHeaderBrandPreset = {
  logoOnly: true,
  headerClassName: "h-20",
  logoClassName: "h-12 w-auto max-w-[128px] object-contain md:h-14 md:max-w-[168px]",
};

const HEADER_BRAND_BY_HOSTNAME: Record<string, AgencyHeaderBrandPreset> = {
  "briefing-30-v1.preview.local": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[180px] object-contain md:h-24 md:max-w-[220px]",
  },
  "jeviagens.tur.br": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[180px] object-contain md:h-24 md:max-w-[220px]",
  },
  "www.jeviagens.tur.br": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[180px] object-contain md:h-24 md:max-w-[220px]",
  },
  "shoppingviagens.com.br": SHOPPING_HEADER_BRAND_PRESET,
  "www.shoppingviagens.com.br": SHOPPING_HEADER_BRAND_PRESET,
  "briefing-26-v1.preview.local": {
    logoOnly: true,
    headerClassName: "h-[94px] md:h-[116px]",
    logoClassName: "h-[78px] w-auto max-w-[170px] object-contain md:h-[100px]",
  },
  "requinteturismo.com.br": {
    logoOnly: true,
    headerClassName: "h-[94px] md:h-[116px]",
    logoClassName: "h-[78px] w-auto max-w-[170px] object-contain md:h-[100px]",
  },
  "www.requinteturismo.com.br": {
    logoOnly: true,
    headerClassName: "h-[94px] md:h-[116px]",
    logoClassName: "h-[78px] w-auto max-w-[170px] object-contain md:h-[100px]",
  },
  "destinoscomaju.com.br": {
    logoOnly: true,
    logoUrl: destinosComAJuHeaderLogo.url,
    headerClassName: "h-[88px] md:h-[112px]",
    logoClassName: "h-[72px] w-auto max-w-[165px] object-contain md:h-24 md:max-w-[180px]",
  },
  "www.destinoscomaju.com.br": {
    logoOnly: true,
    logoUrl: destinosComAJuHeaderLogo.url,
    headerClassName: "h-[88px] md:h-[112px]",
    logoClassName: "h-[72px] w-auto max-w-[165px] object-contain md:h-24 md:max-w-[180px]",
  },
  "paraisoviagens.com": {
    logoOnly: true,
    headerClassName: "h-20 md:h-[88px]",
    logoClassName: "h-14 w-auto max-w-[240px] object-contain md:h-16 md:max-w-[280px]",
  },
  "www.paraisoviagens.com": {
    logoOnly: true,
    headerClassName: "h-20 md:h-[88px]",
    logoClassName: "h-14 w-auto max-w-[240px] object-contain md:h-16 md:max-w-[280px]",
  },
  "100limites.tur.br": {
    logoOnly: true,
    headerClassName: "h-20 md:h-24",
    logoClassName: "h-14 w-auto max-w-[150px] object-contain md:h-[72px] md:max-w-[180px]",
  },
  "www.100limites.tur.br": {
    logoOnly: true,
    headerClassName: "h-20 md:h-24",
    logoClassName: "h-14 w-auto max-w-[150px] object-contain md:h-[72px] md:max-w-[180px]",
  },
  "essyatur.com.br": {
    logoOnly: true,
    headerClassName: "h-[88px] md:h-[112px]",
    logoClassName: "h-[72px] w-auto max-w-[120px] object-contain md:h-24 md:max-w-[160px]",
  },
  "www.essyatur.com.br": {
    logoOnly: true,
    headerClassName: "h-[88px] md:h-[112px]",
    logoClassName: "h-[72px] w-auto max-w-[120px] object-contain md:h-24 md:max-w-[160px]",
  },
  "briefing-14-v1.preview.local": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[260px] object-contain md:h-24 md:max-w-[340px]",
  },
  "omundoemcores.com.br": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[260px] object-contain md:h-24 md:max-w-[340px]",
  },
  "www.omundoemcores.com.br": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[260px] object-contain md:h-24 md:max-w-[340px]",
  },
  "briefing-16-v1.preview.local": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[260px] object-contain md:h-24 md:max-w-[340px]",
  },
  "briefing-17-v1.preview.local": {
    logoOnly: true,
    headerClassName: "h-24 md:h-[112px]",
    logoClassName: "h-20 w-auto max-w-[260px] object-contain md:h-24 md:max-w-[340px]",
  },
  // Drica Viagens: logotipo em tamanho dobrado no cabeçalho e no rodapé.
  "drica-presentation.preview.local": DRICA_HEADER_BRAND_PRESET,
  "dricaviagens.rio": DRICA_HEADER_BRAND_PRESET,
  "www.dricaviagens.rio": DRICA_HEADER_BRAND_PRESET,
  "dricaviagens.com.br": DRICA_HEADER_BRAND_PRESET,
  "www.dricaviagens.com.br": DRICA_HEADER_BRAND_PRESET,
};

export function normalizeBrandHost(hostname?: string | null): string {
  return (hostname || "").trim().toLowerCase().replace(/:\d+$/, "");
}

export function resolveAgencyHeaderBrandPreset(hostname?: string | null): AgencyHeaderBrandPreset {
  const preset = HEADER_BRAND_BY_HOSTNAME[normalizeBrandHost(hostname)];
  if (preset) return preset;
  if (isLuxuryTheme(hostname)) return LUXURY_HEADER_BRAND_PRESET;
  if (isEditorialTheme(hostname)) return EDITORIAL_HEADER_BRAND_PRESET;
  return NON_EDITORIAL_HEADER_BRAND_PRESET;
}

/** Logotipo oficial do hostname (asset do projeto), quando existir. */
export function resolveAgencyLogoOverride(hostname?: string | null): string | null {
  return LOGO_BY_HOSTNAME[normalizeBrandHost(hostname)] ?? null;
}

/** O logotipo do hostname já é um wordmark (nome incluído na arte)? */
export function logoIncludesWordmark(hostname?: string | null): boolean {
  return LOGO_WITH_WORDMARK_HOSTS.has(normalizeBrandHost(hostname));
}

/** Logotipo efetivo do site: override oficial → cadastro da agência → nulo. */
export function resolveAgencyLogoUrl(info: AgencyDomainInfo): string | null {
  return resolveAgencyLogoOverride(info.hostname) ?? info.logo_url ?? null;
}

/** Favicon efetivo: ícone específico do hostname → logotipo efetivo do site. */
export function resolveAgencyFaviconUrl(info: AgencyDomainInfo): string | null {
  return FAVICON_BY_HOSTNAME[normalizeBrandHost(info.hostname)] ?? resolveAgencyLogoUrl(info);
}
