import { isInnovatiHost } from "@/lib/innovatiStartup";
import { lazy, Suspense, useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import {
  agencyHostFromLocation,
  fetchAgencyBySlug,
  fetchAgencyDomain,
} from "@/lib/agencyDomains";
import {
  isCanonicalAgencySiteHost,
  isSharedAgencySiteHost,
  parseAgencySlugLocation,
} from "@/lib/agencySlugRouting";
import { resolveConstructionVariant } from "@/lib/agencySiteStatus";
import { canonicalRedirectHost, withSiteContacts } from "@/lib/agencySiteContacts";
import PublicDomainRoot, { publicDomainRootLabel } from "@/components/routing/PublicDomainRoot";
import { resolveAgencyFaviconUrl } from "@/lib/agencySiteBrand";
import { AgencyBrandSpinner, AgencyStartupOverlay, agencyLoaderBackdropClass, isAgencyLoaderSuppressed, isAgencyStartupPath } from "@/components/whitelabel/AgencyBrandSpinner";

import { CurtiItineraryStartup, CurtiItineraryStartupContext, isCurtiItineraryStartup } from "@/components/public/CurtiItineraryStartup";

import { useNoindex } from "@/hooks/useNoindex";
import { useAgencyFavicon } from "@/hooks/useAgencyFavicon";

const OrcamentoPublicoV2 = lazy(() => import("@/pages/OrcamentoPublicoV2"));
const AgencyDomainRoutes = lazy(() => import("@/components/routing/AgencyDomainRoutes"));
const EssyaTurComingSoon = lazy(() => import("@/pages/whitelabel/EssyaTurComingSoon"));
const MundoEmCoresComingSoon = lazy(() => import("@/pages/whitelabel/MundoEmCoresComingSoon"));
const BardelliViagensComingSoon = lazy(() => import("@/pages/whitelabel/BardelliViagensComingSoon"));

/** Mesma camada fixa em todas as etapas do 1º carregamento: o logo nunca muda de posição. */
const Spinner = () =>
  isAgencyLoaderSuppressed() ? null : (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${agencyLoaderBackdropClass()}`}>
      <AgencyBrandSpinner size="lg" />
    </div>
  );

/** Host compartilhado sem slug válido: nada é revelado sobre os tenants. */
function SharedHostIndex() {
  useNoindex(true);
  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-2">
        <h1 className="text-xl font-semibold text-foreground">Endereço incompleto</h1>
        <p className="text-sm text-muted-foreground">
          Use o link completo enviado pela sua agência de viagens.
        </p>
      </div>
    </div>
  );
}

/**
 * When the current hostname belongs to an agency (custom domain), renders the
 * white-label agency site instead of the platform app. Otherwise renders the
 * platform routes untouched — platform hosts never even hit the network.
 *
 * Etapa 4: no host COMPARTILHADO `sites.agentesdesonhos.com.br/{agency_slug}` o
 * tenant vem do slug (resolvido no servidor) e todas as rotas passam a viver sob
 * o prefixo `/{slug}`. Domínios próprios continuam sem prefixo.
 */
export function AgencyDomainGate({ children }: { children: React.ReactNode }) {
  const browserHost = typeof window === "undefined" ? "" : window.location.hostname;
  const browserPath = typeof window === "undefined" ? "/" : window.location.pathname;
  const redirectHost = canonicalRedirectHost(browserHost);
  if (redirectHost && typeof window !== "undefined") {
    const { pathname, search, hash } = window.location;
    window.location.replace(`https://${redirectHost}${pathname}${search}${hash}`);
  }
  const shared = isSharedAgencySiteHost(browserHost);
  const slugLocation =
    typeof window === "undefined"
      ? null
      : parseAgencySlugLocation(browserHost, window.location.pathname);

  const host =
    typeof window === "undefined" || shared
      ? null
      : agencyHostFromLocation(browserHost, window.location.search);

  // The Innovati editor preview uses the same single opening as the custom domain.
  const startupHostname = isInnovatiHost(host) ? host! : browserHost;
  const [brandedEntry] = useState(() => isAgencyStartupPath(startupHostname, browserPath));
  const [curtiItineraryEntry] = useState(() => isCurtiItineraryStartup(host, browserPath));
  const [entryVisible, setEntryVisible] = useState(brandedEntry || curtiItineraryEntry);
  const finishEntry = useCallback(() => setEntryVisible(false), []);

  const { data, isLoading } = useQuery({
    queryKey: ["agency-domain", host],
    enabled: !!host,
    staleTime: 30 * 60 * 1000,
    retry: 1,
    queryFn: () => fetchAgencyDomain(host as string),
  });

  // Aplica a marca antes da escolha da rota. Assim a home temporária e as
  // páginas públicas isoladas recebem o mesmo favicon do site completo.
  useAgencyFavicon(data ? resolveAgencyFaviconUrl(data) : null);

  const slug = slugLocation?.slug ?? null;
  const { data: bySlug, isLoading: slugLoading } = useQuery({
    queryKey: ["agency-slug", slug],
    enabled: !!slug,
    staleTime: 30 * 60 * 1000,
    retry: 1,
    queryFn: () => fetchAgencyBySlug(slug as string),
  });

  const publicRootLabel = publicDomainRootLabel(browserHost, browserPath);
  if (publicRootLabel) {
    return <PublicDomainRoot label={publicRootLabel} />;
  }

  /**
   * Variante estática de "site em construção" (Essya Tur): não depende de
   * cadastro da agência no banco, então renderiza direto para o hostname —
   * apenas na home ("/"), preservando o princípio do status por domínio.
   */
  if (host && resolveConstructionVariant(host) === "essyaTur") {
    if (browserPath === "/" || browserPath === "") {
      return (
        <Suspense fallback={<Spinner />}>
          <EssyaTurComingSoon />
        </Suspense>
      );
    }
  }

  /**
   * Variante estática de "site em construção" (O Mundo em Cores): mesma lógica
   * da Essya Tur — sem depender de cadastro da agência no banco, apenas na home.
   */
  if (host && resolveConstructionVariant(host) === "mundoEmCores") {
    if (browserPath === "/" || browserPath === "") {
      return (
        <Suspense fallback={<Spinner />}>
          <MundoEmCoresComingSoon />
        </Suspense>
      );
    }
  }

  /** Variante estática Bardelli Viagens: mesma lógica, apenas na home. */
  if (host && resolveConstructionVariant(host) === "bardelliViagens") {
    if (browserPath === "/" || browserPath === "") {
      return (
        <Suspense fallback={<Spinner />}>
          <BardelliViagensComingSoon />
        </Suspense>
      );
    }
  }

  if (shared) {
    /**
     * Host compartilhado. No host CANÔNICO (`vitrine.tur.br`) a ausência de
     * Sites ADS ativo para o slug preserva integralmente o comportamento
     * antigo: as rotas da plataforma seguem servindo a Vitrine de Ofertas.
     * No host técnico interno nada é revelado sobre os tenants.
     */
    const canonical = isCanonicalAgencySiteHost(browserHost);
    const noAgency = canonical ? <>{children}</> : <SharedHostIndex />;
    if (!slug) return noAgency;
    if (slugLoading) return <Spinner />;
    if (bySlug === null && canonical) {
      // Old Vitrine quote links also exist for accounts without a registered
      // agency site. The quote RPC still verifies slug, code and publication.
      const match = /^\/[a-z0-9-]+\/orcamento\/([A-Za-z0-9_-]+)\/?$/.exec(browserPath);
      if (match) return (
        <BrowserRouter>
          <Suspense fallback={<Spinner />}>
            <OrcamentoPublicoV2 agencySlugOverride={slug} accessCodeOverride={match[1]} />
          </Suspense>
        </BrowserRouter>
      );
    }
    if (!bySlug) return noAgency;
    return (
      <Suspense fallback={<Spinner />}>
        <AgencyDomainRoutes info={withSiteContacts(bySlug)} basePath={slugLocation?.basePath} />
      </Suspense>
    );
  }


  // Uma só camada branca sobre as etapas de DNS/roteamento e acesso.
  // Mantém o mesmo nó enquanto chegam o perfil e o JS da página.
  if (curtiItineraryEntry && host && (isLoading || data)) {
    return (
      <CurtiItineraryStartupContext.Provider value={finishEntry}>
        {entryVisible && <CurtiItineraryStartup />}
        {data && <Suspense fallback={null}>
          <AgencyDomainRoutes info={withSiteContacts(data)} onStartupReady={finishEntry} />
        </Suspense>}
      </CurtiItineraryStartupContext.Provider>
    );
  }

  if (brandedEntry && host && (isLoading || data)) {
    return (
      <>
        {entryVisible && <AgencyStartupOverlay hostname={startupHostname} />}
        {data && <Suspense fallback={null}>
          <AgencyDomainRoutes info={withSiteContacts(data)} onStartupReady={finishEntry} />
        </Suspense>}
      </>
    );
  }

  if (host && isLoading) return <Spinner />;

  if (host && data) {
    return (
      <Suspense fallback={<Spinner />}>
        <AgencyDomainRoutes info={withSiteContacts(data)} />
      </Suspense>
    );
  }

  return <>{children}</>;
}
