import { useManagedAgencyStartup } from "@/components/public/PublicAgencyStartup";
import { suppressInnovatiInternalLoader } from "@/lib/innovatiStartup";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { readLoaderBrand, writeLoaderBrand } from "@/lib/publicLoaderBrandCache";
import { brandThemeVars, normalizeBrandHex } from "@/lib/brandTheme";

interface AgencyBrandLoaderProps {
  /** Logotipo da agência (quando já resolvido). */
  logoUrl?: string | null;
  /** Nome da agência — usado apenas como texto alternativo da imagem. */
  agencyName?: string | null;
  /** Cor principal da marca (hex) — evita o traço/halo nascerem no azul padrão. */
  brandColor?: string | null;
  /** Chave do link (token/código) para lembrar o logotipo nos próximos acessos. */
  cacheKey?: string | null;
  className?: string;
}

/**
 * Tela de carregamento das páginas PÚBLICAS (orçamento, roteiro, carteira).
 * Legado para superfícies fora da abertura central. Exibe somente o logo
 * centralizado quando conhecido; não substitui por indicadores genéricos.
 */
export function AgencyBrandLoader({ logoUrl, agencyName, brandColor, cacheKey, className }: AgencyBrandLoaderProps) {
  const managedStartup = useManagedAgencyStartup();
  const cached = readLoaderBrand(cacheKey);
  const effectiveLogo = logoUrl || cached?.logoUrl || null;
  const effectiveName = agencyName || cached?.agencyName || null;
  const effectiveColor = normalizeBrandHex(brandColor) || normalizeBrandHex(cached?.primaryColor) || null;
  const [failed, setFailed] = useState(false);
  const showLogo = Boolean(effectiveLogo) && !failed;

  // Mantém as variáveis de marca para consumidores legados.
  const themeStyle = effectiveColor
    ? (brandThemeVars({ primary: effectiveColor }) as unknown as CSSProperties)
    : undefined;

  useEffect(() => {
    if (logoUrl) writeLoaderBrand(cacheKey, logoUrl, agencyName, brandColor);
  }, [cacheKey, logoUrl, agencyName, brandColor]);

  useEffect(() => setFailed(false), [effectiveLogo]);

  if (managedStartup || suppressInnovatiInternalLoader()) return null;
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-[hsl(0_0%_100%)]",
        className,
      )}
      style={themeStyle}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {showLogo ? (
          <img
            src={effectiveLogo as string}
            alt={effectiveName?.trim() || "Logotipo da agência"}
            onError={() => setFailed(true)}
            className="relative h-24 w-auto max-w-[260px] object-contain animate-brand-breathe motion-reduce:animate-none"
          />
      ) : null}
      <span className="sr-only">Carregando…</span>
    </div>
  );
}

/**
 * Mantém o carregador visível por um instante após os dados chegarem quando há
 * logotipo, para que a animação da marca seja realmente vista.
 */
export function useBrandLoaderHold(isLoading: boolean, logoUrl?: string | null, holdMs = 1100) {
  const [holding, setHolding] = useState(false);
  const managedStartup = useManagedAgencyStartup();
  const suppressed = managedStartup || suppressInnovatiInternalLoader();
  const wasLoadingRef = useRef(isLoading);
  const logoRef = useRef(logoUrl);
  logoRef.current = logoUrl;

  // Depende só de isLoading: mudanças de logo/cores durante o "hold" não podem
  // cancelar o temporizador (isso travava a tela no logotipo).
  useEffect(() => {
    if (isLoading) {
      wasLoadingRef.current = true;
      return;
    }
    if (!wasLoadingRef.current) return;
    wasLoadingRef.current = false;
    if (suppressed || !logoRef.current) return;
    setHolding(true);
    const t = window.setTimeout(() => setHolding(false), holdMs);
    return () => {
      window.clearTimeout(t);
      setHolding(false);
    };
  }, [isLoading, suppressed]); // eslint-disable-line react-hooks/exhaustive-deps

  return isLoading || (!suppressed && holding);
}

export default AgencyBrandLoader;
