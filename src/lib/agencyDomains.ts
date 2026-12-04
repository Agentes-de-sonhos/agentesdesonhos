/**
 * Reusable hostname → agency (tenant) resolution for white-label agency sites.
 *
 * A hostname is only treated as an agency domain when it is NOT one of the
 * platform/reserved hosts and the `get_agency_domain` RPC returns a match.
 * Public codes accessed on an agency domain are always validated with the
 * agency_slug that comes from the DOMAIN (never from the URL path).
 */
import { supabase } from "@/integrations/supabase/client";

export interface AgencyDomainInfo {
  user_id: string;
  agency_slug: string;
  hostname: string;
  is_primary: boolean;
  agency_name: string | null;
  owner_name: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  primary_color: string | null;
  /** Tom claro da marca (gerado automaticamente quando não informado). */
  secondary_color?: string | null;
  /** Quando true, a secundária é derivada da principal. */
  secondary_auto?: boolean | null;
  /** Tom muito claro (fundos suaves, seções alternadas, rodapé, intervalos). */
  tertiary_color?: string | null;
  /** Quando true, a terciária é derivada automaticamente da principal. */
  tertiary_auto?: boolean | null;
  /** Cor do texto/ícones sobre a secundária (null = contraste automático). */
  on_secondary_color?: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  bio: string | null;
  public_slug: string | null;
  /** CNPJ do cadastro da agência (exposto pelo RPC get_agency_domain). */
  cnpj: string | null;
  /**
   * Link opcional do grupo de WhatsApp de inspirações. Quando vazio, a seção
   * "Receba inspirações" opera apenas em modo captação (sem redirecionamento).
   */
  whatsapp_group_url?: string | null;
}

/** Hosts owned by the platform — never resolved as agency domains. */
export const RESERVED_HOST_SUFFIXES = [
  "lovable.app",
  "lovableproject.com",
  "lovableproject-dev.com",
  "localhost",
  "agentesdesonhos.com.br",
  "agentedesonhos.com.br",
  "vitrine.tur.br",
  "carteiradigital.tur.br",
  "seuorcamento.tur.br",
  "seuroteiro.tur.br",
  "contato.tur.br",
  "proximaviagem.tur.br",
];

export const RESERVED_HOST_PREFIXES = ["lp.", "ativar-cartao", "app.", "id-preview--", "preview--"];

export function normalizeHostname(hostname: string): string {
  return (hostname || "").trim().toLowerCase().replace(/:\d+$/, "");
}

/** True when the hostname could belong to an agency (i.e. not a platform host). */
export function isPotentialAgencyHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (!host) return false;
  if (host === "localhost" || host.startsWith("127.") || host === "[::1]") return false;
  if (RESERVED_HOST_PREFIXES.some((p) => host.startsWith(p))) return false;
  if (RESERVED_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`))) return false;
  return host.includes(".");
}

/**
 * Preview helper: allows validating the white-label site from a platform
 * preview host using ?__agency_host=100limites.tur.br
 */
export function agencyHostFromLocation(hostname: string, search: string): string | null {
  const host = normalizeHostname(hostname);
  // Override aceito SOMENTE em hosts técnicos (prévia Lovable / localhost).
  // Em domínio real o tenant vem exclusivamente do hostname — sem spoofing.
  if (isTechnicalPreviewHost(host)) {
    const override = normalizeHostname(
      new URLSearchParams(search || "").get("__agency_host") || "",
    );
    if (override) return isPotentialAgencyHost(override) ? override : null;
  }
  return isPotentialAgencyHost(host) ? host : null;
}


/**
 * Hosts técnicos onde o override `?__agency_host` é aceito (prévia Lovable e
 * ambiente local). Domínios reais NUNCA aceitam override — evita spoofing.
 */
export function isTechnicalPreviewHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (!host) return false;
  if (host === "localhost" || host === "[::1]" || host.startsWith("127.")) return true;
  if (host.endsWith(".localhost")) return true;
  return (
    host === "lovable.app" ||
    host.endsWith(".lovable.app") ||
    host.endsWith(".lovableproject.com") ||
    host.endsWith(".lovableproject-dev.com")
  );
}

/**
 * Hostname contextual usado pela Área do Cliente em TODAS as chamadas ao
 * `client-area-auth`. Em hosts técnicos autorizados o override seguro
 * `?__agency_host` define o tenant; fora deles o hostname real é mantido.
 */
export function clientAreaHostname(hostname: string, search: string): string {
  const host = normalizeHostname(hostname);
  if (!isTechnicalPreviewHost(host)) return host;
  const override = normalizeHostname(new URLSearchParams(search || "").get("__agency_host") || "");
  return override && isPotentialAgencyHost(override) ? override : host;
}

export async function fetchAgencyDomain(hostname: string): Promise<AgencyDomainInfo | null> {
  const host = normalizeHostname(hostname);
  if (!host) return null;
  const { data, error } = await supabase.rpc("get_agency_domain" as any, { p_hostname: host });
  if (error) throw error;
  const info = data as AgencyDomainInfo | null;
  if (!info || !info.user_id) return null;
  return info;
}

/**
 * Resolução do tenant pelo `agency_slug` — usada apenas no host compartilhado
 * `sites.agentesdesonhos.com.br/{slug}`. A consulta roda no servidor (RPC
 * SECURITY DEFINER sobre domínios ativos), então o navegador nunca escolhe o
 * tenant: ele apenas informa o slug, que é validado no banco.
 */
export async function fetchAgencyBySlug(slug: string): Promise<AgencyDomainInfo | null> {
  const value = (slug || "").trim().toLowerCase();
  if (!value) return null;
  const { data, error } = await supabase.rpc("get_agency_by_slug" as any, { p_slug: value });
  if (error) throw error;
  const info = data as AgencyDomainInfo | null;
  if (!info || !info.user_id) return null;
  return info;
}

/**
 * Paleta completa (3 cores) do tenant no formato aceito por
 * `useAgencyBrandTheme`/`brandThemeVars`. Fonte ÚNICA de conversão
 * AgencyDomainInfo → tema: site público, área do cliente e painel de gestão
 * usam esta função, então a terciária nunca se perde no caminho.
 *
 * Contas legadas (só primária) continuam com fallback seguro: os flags `*_auto`
 * chegam como true e a derivação atual é preservada.
 */
export function isImmHostname(hostname?: string | null): boolean {
  const normalized = (hostname || "").trim().toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
  return normalized === "immturismo.com.br";
}

export function agencyBrandInput(info: AgencyDomainInfo | null | undefined) {
  const imm = isImmHostname(info?.hostname);
  return {
    primary: imm ? "#e27818" : info?.primary_color ?? null,
    secondary: imm ? "#e27818" : info?.secondary_color ?? null,
    secondaryAuto: imm ? false : info?.secondary_auto !== false,
    tertiary: imm ? null : info?.tertiary_color ?? null,
    tertiaryAuto: imm ? true : info?.tertiary_auto !== false,
    onSecondary: imm ? "#111111" : info?.on_secondary_color ?? null,
  };
}

export const CURTI_SITE_PRIMARY = "#2D5B96";

export function isCurtiSiteHostname(hostname?: string | null): boolean {
  const host = normalizeHostname(hostname ?? "");
  return host === "curtiviagens.com.br" || host === "www.curtiviagens.com.br";
}

/** Public-site override only: management and wallets retain their own settings. */
export function agencyPublicSiteBrandInput(info: AgencyDomainInfo) {
  const input = agencyBrandInput(info);
  return isCurtiSiteHostname(info.hostname) ? {
    ...input,
    primary: CURTI_SITE_PRIMARY,
    secondary: CURTI_SITE_PRIMARY,
    secondaryAuto: false,
    onSecondary: "#FFFFFF",
  } : input;
}

/** Display name with elegant fallback. */
export function agencyDisplayName(info: AgencyDomainInfo | null): string {
  return info?.agency_name?.trim() || info?.owner_name?.trim() || "Sua agência de viagens";
}

/** Digits-only WhatsApp number, or null when the profile has no phone yet. */
export function agencyWhatsappNumber(info: AgencyDomainInfo | null): string | null {
  const raw = (info?.phone || "").replace(/\D/g, "");
  if (raw.length < 10) return null;
  return raw.startsWith("55") ? raw : `55${raw}`;
}

/**
 * CNPJ formatado (00.000.000/0000-00) quando o valor tem 14 dígitos.
 * Retorna null quando não há CNPJ; nunca inventa nem completa dígitos.
 */
export function formatCnpj(raw?: string | null): string | null {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length !== 14) return null;
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}