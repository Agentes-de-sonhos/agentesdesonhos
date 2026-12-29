import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { readLoaderBrand, writeLoaderBrand } from "@/lib/publicLoaderBrandCache";
import "./publicAgencyStartup.css";

export type PublicDocument = "orcamento" | "roteiro" | "carteira";

export function agencyDocumentKind(pathname: string): PublicDocument | null {
  const segment = /^\/(orcamento|roteiro|carteira|viagem)\/[^/]+\/?$/.exec(pathname)?.[1];
  return segment === "viagem" || segment === "carteira" ? "carteira"
    : segment === "orcamento" || segment === "roteiro" ? segment : null;
}

export function isPlatformDocumentPath(host: string, pathname: string) {
  if (agencyDocumentKind(pathname) && !pathname.startsWith("/carteira/")) return true;
  if (/^\/(c|v)\/[^/]+\/?$/.test(pathname)) return true;
  if (!/^\/[a-z0-9-]+\/[A-Za-z0-9_-]+\/?$/.test(pathname)) return false;
  if (/^(?:www\.)?(?:seuorcamento|seuroteiro|carteiradigital)\.tur\.br$/.test(host)) return true;
  // Generic legacy resolver; distinguish unguessable codes from app slugs/paths.
  // Every two-segment App route with a static prefix must be listed (guarded by a test).
  return /^\/[a-z0-9-]+\/[A-Za-z0-9_-]{12,}\/?$/.test(pathname)
    && !/^\/(?:ads-briefing-preview|ferramentas-ia|admin|crm|dashboard|gestao|financeiro|site|meu-|minha-|configuracoes|comunidade|area-do-cliente|preview|modelos|circuitos|cadastro|formulario|pesquisa|ofertas|lp|convite|cruzeiros|reservas|captura-cartao|mentorias|cursos|mapa-turismo|playbook)\b/.test(pathname);
}

interface StartupController {
  registerLogo: (logo?: string | null) => void;
  finish: () => void;
}

const Context = createContext<StartupController | null>(null);

export function useAgencyStartupFinish() {
  return useContext(Context)?.finish;
}

export function useManagedAgencyStartup() {
  return useContext(Context) !== null;
}

/** Child can supply verified branding and signal its final content or error. */
export function useAgencyStartupContent(ready: boolean, logo?: string | null) {
  const controller = useContext(Context);
  useLayoutEffect(() => {
    controller?.registerLogo(logo);
    if (ready) controller?.finish();
  }, [controller, ready, logo]);
}

export function AgencyStartupBoundary({ children, initialLogo, cacheKey, enabled = true, enlargedOpening = false }: {
  children: ReactNode;
  initialLogo?: string | null;
  cacheKey: string;
  enabled?: boolean;
  enlargedOpening?: boolean;
}) {
  const [resolvedLogo, setLogo] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [minPaintElapsed, setMinPaintElapsed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [cachedLogo] = useState(() => enabled ? readLoaderBrand(cacheKey)?.logoUrl ?? null : null);
  const logo = resolvedLogo || initialLogo || cachedLogo;
  const requinteLogo = logo === "/requinte-turismo/logo.png";
  const controller = useMemo<StartupController>(() => ({
    registerLogo: (value) => { if (value) setLogo((existing) => existing ?? value); },
    finish: () => setDone(true),
  }), []);
  useLayoutEffect(() => {
    if (initialLogo) controller.registerLogo(initialLogo);
    else if (cachedLogo) controller.registerLogo(cachedLogo);
  }, [cachedLogo, controller, initialLogo]);
  useEffect(() => {
    if (enabled && logo) writeLoaderBrand(cacheKey, logo);
  }, [cacheKey, enabled, logo]);
  useEffect(() => {
    if (!done || !logo || !enabled) return;
    // A logo discovered in the final response gets a brief, bounded paint.
    const timer = window.setTimeout(() => setMinPaintElapsed(true), 180);
    return () => window.clearTimeout(timer);
  }, [done, enabled, logo]);

  return (
    <Context.Provider value={controller}>
      {enabled && (!done || (!!logo && !minPaintElapsed)) && (
        <div data-agency-public-startup role="status" aria-label="Carregando"
             className="fixed inset-0 z-[110] bg-white">
          {logo && !imageFailed && (
            <div className={`agency-startup-logo-anchor${enlargedOpening ? " agency-startup-logo-anchor--enlarged" : ""}${requinteLogo ? " agency-startup-logo-anchor--requinte" : ""}`}>
              <img src={logo} alt="" width={220} height={80} decoding="async" onError={() => setImageFailed(true)}
                className={`block ${requinteLogo ? "wl-requinte-spinner-mark" : "h-full w-full"} object-contain animate-brand-breathe motion-reduce:animate-none`} />
            </div>
          )}
        </div>
      )}
      {children}
    </Context.Provider>
  );
}

export function AgencyStartupReady({ children }: { children: ReactNode }) {
  useAgencyStartupContent(true);
  return <>{children}</>;
}
