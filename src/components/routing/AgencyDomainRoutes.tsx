import { additionalFlightAgencyForHost, isDestinosJuFlightHost } from "@/lib/immFlightSpotlight";
import { resortsMapPaletteForProfile } from "@/components/resorts-brasil/InnovatiResortsMapSvg";
import { AgencyStartupReady, useAgencyStartupFinish } from "@/components/public/PublicAgencyStartup";
import { INNOVATI_STORY_PATH, InnovatiFounderStory } from "@/components/whitelabel/InnovatiFounder";
import { MundoSEO } from "@/components/seo/MundoSEO";
import AgencyResortPage from "@/pages/whitelabel/AgencyResortPage";
const ImmFlightSpotlight = lazy(() => import("@/components/whitelabel/flight/ImmFlightSpotlight"));
import { getUniversalHotelPage } from "@/components/landing/universal/universalHotelsCatalog";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { OrlandoTicketsSection } from "@/components/orlando/OrlandoTicketsSection";
import { InnovatiTicketIntroduction } from "@/components/orlando/InnovatiTicketIntroduction";
import { OrlandoEditorialGallery } from "@/components/orlando/OrlandoEditorialGallery";
import { BrazilResortsMap } from "@/components/resorts-brasil/BrazilResortsMap";
import { useAgencyResortCuration } from "@/lib/resortCuration";

function CuratedResortsMap({ hostname, ...rest }: { hostname: string } & import("react").ComponentProps<typeof BrazilResortsMap>) {
  const { data } = useAgencyResortCuration(hostname);
  return <BrazilResortsMap {...rest} curation={data} mapPalette={resortsMapPaletteForProfile(resolveSiteProfile(hostname).key)} enableMapZoom={isImmHostname(hostname)} />;
}
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Outlet, Navigate, Link, useLocation, useParams } from "react-router-dom";
import { isImmHostname, type AgencyDomainInfo } from "@/lib/agencyDomains";
import { isAgencyAdminPath } from "@/lib/agencyAdmin";
import { shouldRenderUnderConstruction, resolveConstructionVariant } from "@/lib/agencySiteStatus";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import { AGENCY_PUBLIC_TOOL_ROUTES } from "@/lib/agencyPublicToolRoutes";
import { shouldNoindexAgencyPath } from "@/lib/agencySlugRouting";
import { CURTI_DISCONTINUED_PATHS, CURTI_LEGACY_REDIRECT_FROM, CURTI_LEGACY_REDIRECT_TO, curtiLegacyPathKind } from "@/lib/curtiLegacyPaths";
import { useNoindex } from "@/hooks/useNoindex";
import { AgencySitePasswordGate } from "@/components/whitelabel/AgencySitePasswordGate";
import { CHICAGO_LEGACY_PATH, CHICAGO_PILOT_PATH, isChicagoInnovatiHost } from "@/lib/broadway/chicagoRequest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { resolveContentPages } from "@/lib/agencySiteContentPages";
import { AgencyBrandSpinner, agencyLoaderBackdropClass, isAgencyLoaderSuppressed } from "@/components/whitelabel/AgencyBrandSpinner";

const ClubMedSnowCollectionPage = lazy(() => import("@/pages/whitelabel/clubMedSnow/ClubMedSnowCollectionPage"));
const ClubMedSnowResortPage = lazy(() => import("@/pages/whitelabel/clubMedSnow/ClubMedSnowResortPage"));
const AgencySiteHome = lazy(() => import("@/pages/whitelabel/AgencySiteHome"));
const AgencyUnderConstruction = lazy(() => import("@/pages/whitelabel/AgencyUnderConstruction"));
const DestinosComAJuComingSoon = lazy(() => import("@/pages/whitelabel/DestinosComAJuComingSoon"));
const EssyaTurComingSoon = lazy(() => import("@/pages/whitelabel/EssyaTurComingSoon"));
const AgencyPreviewGate = lazy(() => import("@/pages/whitelabel/AgencyPreviewGate"));
const AgencyClientArea = lazy(() => import("@/pages/whitelabel/AgencyClientArea"));
const AgencyAdminArea = lazy(() => import("@/components/whitelabel/admin/AgencyAdminArea"));
const VitrinePublica = lazy(() => import("@/pages/VitrinePublica"));
import { PINK_FRIDAY_PATH, pinkFridayMode } from "@/lib/pinkFriday";
const PinkFridayPage = lazy(() => import("@/pages/whitelabel/PinkFridayPage"));
const AgencyOffersPage = lazy(() => import("@/pages/whitelabel/AgencyOffersPage"));
const AgencyOfferDetail = lazy(() => import("@/pages/whitelabel/AgencyOfferDetail"));
const OrcamentoPublicoV2 = lazy(() => import("@/pages/OrcamentoPublicoV2"));
const RoteiroPublicoV2 = lazy(() => import("@/pages/RoteiroPublicoV2"));
const CarteiraPublicaV2 = lazy(() => import("@/pages/CarteiraPublicaV2"));
const FaturaPublica = lazy(() => import("@/pages/FaturaPublica"));
const PoliticasPrivacidade = lazy(() => import("@/pages/PoliticasPrivacidade"));
const TermosDeUso = lazy(() => import("@/pages/TermosDeUso"));
const Limites100LegalPreviewPage = lazy(() => import("@/pages/whitelabel/Limites100LegalPreviewPage"));
import { isLimites100LegalPreviewActive } from "@/lib/agencyLegal/limites100LegalPreview";
const XcaretLandingPage = lazy(() => import("@/pages/whitelabel/XcaretLandingPage"));
const CircuitTourPage = lazy(() => import("@/pages/whitelabel/CircuitTourPage"));
const CruiseItinerariesPage = lazy(() => import("@/pages/whitelabel/CruiseItinerariesPage"));
const CruiseSeasonPage = lazy(() => import("@/pages/whitelabel/CruiseSeasonPage"));
const CruiseShipRoutePage = lazy(() => import("@/pages/whitelabel/CruiseShipRoutePage"));
const UniversalLandingPage = lazy(() => import("@/pages/whitelabel/UniversalLandingPage"));
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { MUNDO_EM_CORES_XCARET_SLOTS, MUNDO_EM_CORES_XCARET_REWRITES, MUNDO_EM_CORES_XCARET_CARDS } from "@/lib/adsBriefingPreview";
const DisneyLandingPage = lazy(() => import("@/pages/whitelabel/DisneyLandingPage"));
const DisneyHotelPage = lazy(() => import("@/pages/whitelabel/DisneyHotelPage"));
const InnovatiChicagoPilot = lazy(() => import("@/pages/whitelabel/InnovatiChicagoPilot"));

function ChicagoLegacyRedirect() {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: CHICAGO_PILOT_PATH, search, hash }} />;
}
import { isDisneyPreviewRouteEnabled } from "@/lib/disneyPreviewGate";
const AgencyContentPage = lazy(() => import("@/pages/whitelabel/AgencyContentPage"));
const BagagemDisneyGuidingPage = lazy(() => import("@/pages/whitelabel/BagagemDisneyGuidingPage"));
const CarRentalPage = lazy(() => import("@/pages/whitelabel/CarRentalPage"));
const TravelInsurancePage = lazy(() => import("@/pages/whitelabel/TravelInsurancePage"));
const CruisesLandingPage = lazy(() => import("@/pages/whitelabel/CruisesLandingPage"));
import { CAR_RENTAL_PATH, CRUISES_PATH, TRAVEL_INSURANCE_PATH, agencyServiceLandingMode, cruisesLandingMode, isBagagemServiceLanding } from "@/lib/agencyServiceLandings";
import { ServiceLandingTheme } from "@/components/agencyServiceLandings/ServiceLandingTheme";
const UsVisaLandingPage = lazy(() => import("@/pages/whitelabel/UsVisaLandingPage"));
const DmcPortugalLandingPage = lazy(() => import("@/pages/whitelabel/DmcPortugalLandingPage"));
const AgencyBlogPage = lazy(() => import("@/pages/whitelabel/AgencyBlogPage"));
const AgencyBlogPostPage = lazy(() => import("@/pages/whitelabel/AgencyBlogPostPage"));
import { FLIGHT_SEARCH_PILOT_PATH, flightSearchPilotEnabled } from "@/lib/flightSearchPilot";
const FlightSearchPilotPage = lazy(() => import("@/pages/whitelabel/FlightSearchPilotPage"));
const AgencyLinksPage = lazy(() => import("@/pages/whitelabel/AgencyLinksPage"));

/** 100 Limites: URLs antigas do portfólio DMC apontam para âncoras da landing única. */
const DMC_LEGACY_REDIRECTS: Record<string, string> = {
  "/quem-somos/dmc": "sobre",
  "/frota": "frota",
  "/passeios/lisboa": "lisboa",
  "/passeios/portugal": "portugal",
  "/europa": "europa",
  "/pet-friendly": "pet-friendly",
};

function DmcLegacyRedirect({ anchor }: { anchor: string }) {
  const { search } = useLocation();
  return <Navigate replace to={{ pathname: "/dmc-portugal", search, hash: `#${anchor}` }} />;
}

/** Mesma camada fixa do 1º carregamento (AgencyDomainGate): o logo não salta. */
const Fallback = () =>
  isAgencyLoaderSuppressed() ? null : (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${agencyLoaderBackdropClass()}`}>
      <AgencyBrandSpinner size="lg" />
    </div>
  );

/** Navegação interna: cabeçalho/rodapé ficam; só a área do conteúdo aguarda, sem logo. */
const ContentFallback = () => <div className="min-h-[60vh]" aria-busy="true" />;

function AgencyCardRoute({ info }: { info: AgencyDomainInfo }) {
  const { cardSlug } = useParams();
  return (
    <AgencyLinksPage
      info={info}
      cardSlug={cardSlug}
      fallback={<AgencySiteLayout info={info}><LinkUnavailable /></AgencySiteLayout>}
    />
  );
}

function LinkUnavailable() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-2">
        <h1 className="text-xl font-semibold text-foreground">Link indisponível</h1>
        <p className="text-sm text-muted-foreground">
          Este endereço não está disponível. Verifique o link recebido ou fale com o seu consultor.
        </p>
      </div>
    </div>
  );
}

/** /orlando do site antigo → página atual de ingressos, mantendo parâmetros do link. */
function CurtiLegacyRedirect() {
  const { search } = useLocation();
  return <Navigate replace to={{ pathname: CURTI_LEGACY_REDIRECT_TO, search }} />;
}

/** Conteúdo do site antigo que não existe mais: aviso + retorno à página inicial. */
function DiscontinuedContent() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <h1 className="text-xl font-semibold text-foreground">Conteúdo descontinuado</h1>
        <p className="text-sm text-muted-foreground">
          Esta página fazia parte do nosso site antigo e não está mais disponível. Conheça as viagens e os serviços atuais na página inicial.
        </p>
        <Link to="/" className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
          Ir para a página inicial
        </Link>
      </div>
    </div>
  );
}

function PreviewAdminRedirect() {
  if (typeof window !== "undefined") {
    const { pathname, search } = window.location;
    window.location.replace(pathname.replace(/\/preview\/gestao/, "/gestao") + search);
  }
  return <Fallback />;
}

/** Public code pages: the agency slug always comes from the DOMAIN. */
function CodePage({
  info,
  kind,
}: {
  info: AgencyDomainInfo;
  kind: "orcamento" | "roteiro" | "carteira" | "fatura";
}) {
  const { code } = useParams<{ code: string }>();
  if (!code) return <LinkUnavailable />;
  if (kind === "orcamento")
    return <OrcamentoPublicoV2 agencySlugOverride={info.agency_slug} accessCodeOverride={code} />;
  if (kind === "roteiro")
    return <RoteiroPublicoV2 agencySlugOverride={info.agency_slug} accessCodeOverride={code} />;
  if (kind === "carteira")
    return <CarteiraPublicaV2 agencySlugOverride={info.agency_slug} accessCodeOverride={code} />;
  return <FaturaPublica agencySlugOverride={info.agency_slug} codeOverride={code} />;
}

/**
 * Ferramentas/documentos públicos são standalone: nenhum wrapper extra além do
 * próprio componente (sem shell, sem padding/min-height herdado).
 */
function StandaloneTool({ info, kind }: { info: AgencyDomainInfo; kind: Parameters<typeof CodePage>[0]["kind"] }) {
  return <CodePage info={info} kind={kind} />;
}

/**
 * `basePath` é o prefixo do tenant no host compartilhado (`/{agency_slug}`).
 * Em domínio próprio ele é vazio e nada muda no comportamento atual.
 */
export default function AgencyDomainRoutes({
  info,
  basePath = "",
  onStartupReady,
}: {
  info: AgencyDomainInfo;
  basePath?: string;
  onStartupReady?: () => void;
}) {
  const finishStartup = useAgencyStartupFinish() ?? onStartupReady;
  const base = (basePath || "").replace(/\/+$/, "");
  /** Caminho interno (sem o prefixo do slug) usado nas decisões de rota. */
  const internalPath =
    typeof window === "undefined"
      ? "/"
      : base && window.location.pathname.startsWith(base)
        ? window.location.pathname.slice(base.length) || "/"
        : window.location.pathname;

  /**
   * Painel administrativo white label: decidido ANTES do BrowserRouter, pois a
   * área /gestao usa o workspace de abas internas (cada aba tem o seu próprio
   * router) — dois routers aninhados não são permitidos.
   */
  if (typeof window !== "undefined" && isAgencyAdminPath(internalPath)) {
    return (
      <Suspense fallback={<Fallback />}>
        <AgencyAdminArea hostname={info.hostname} basePath={base || undefined} />
      </Suspense>
    );
  }

  return (
    <BrowserRouter basename={base || undefined}>
      <Suspense fallback={finishStartup ? null : <Fallback />}>
        <AgencyDomainRoutesInner info={info} onStartupReady={finishStartup} />
      </Suspense>
    </BrowserRouter>
  );
}

function AgencyDomainRoutesInner({ info, onStartupReady }: { info: AgencyDomainInfo; onStartupReady?: () => void }) {
  /**
   * Indexação centralizada: host técnico compartilhado e áreas
   * privadas/técnicas ficam noindex; páginas institucionais públicas seguem
   * indexáveis conforme a configuração atual do tenant.
   */
  const { pathname } = useLocation();
  const serviceMode = typeof window === "undefined" ? null : agencyServiceLandingMode(info.hostname, window.location.hostname);
  const cruisesMode = typeof window === "undefined" ? null : cruisesLandingMode(info, window.location.hostname);
  const arena = resolveSiteProfile(info.hostname).key === "arenaOfficial";
  const pinkFriday = typeof window === "undefined" ? null : pinkFridayMode(info.hostname, window.location.hostname, window.location.search);
  /** Curti: endereços do site antigo ficam rastreáveis (noindex, follow) para saírem da busca. */
  const curtiLegacy = curtiLegacyPathKind(info.hostname, pathname);
  useNoindex(
    curtiLegacy === "discontinued" ||
      (typeof window !== "undefined" && shouldNoindexAgencyPath(window.location.hostname, pathname)),
    curtiLegacy === "discontinued" ? "noindex, follow" : undefined,
  );

  /**
   * O status governa a home. O bypass explícito de revisão (`?__agency_preview=1`)
   * só vale no hostname técnico de preview do Lovable — nunca no domínio real da
   * agência nem no domínio publicado.
   */
  const construction =
    typeof window === "undefined"
      ? true
      : shouldRenderUnderConstruction(
          info.hostname,
          window.location.hostname,
          window.location.search,
        );

  return (
      <AgencySitePasswordGate info={info} onPasswordScreenReady={onStartupReady}>
        <MundoSEO hostname={info.hostname} phone={info.phone} />
        <Routes>
          {/* Home em construção: página isolada, SEM cabeçalho/menu/rodapé do site. */}
          {construction && (
            <Route
              path="/"
              element={
                <AgencyStartupReady>
                  {resolveConstructionVariant(info.hostname) === "destinosComAJu" ? (
                    <DestinosComAJuComingSoon />
                  ) : resolveConstructionVariant(info.hostname) === "essyaTur" ? (
                    <EssyaTurComingSoon />
                  ) : (
                    <AgencyUnderConstruction info={info} />
                  )}
                </AgencyStartupReady>
              }
            />
          )}

          {/* Preview protegido por senha: tela isolada, sem o chrome do site. */}
          <Route path="/preview" element={<AgencyPreviewGate info={info} />} />
          {/* Atalho da prévia para o painel: /preview/gestao → /gestao (mesmo tenant). */}
          <Route path="/preview/gestao/*" element={<PreviewAdminRedirect />} />

          {/*
            Rotas públicas de ferramentas/documentos: renderizadas FORA do
            shell institucional (sem cabeçalho, menu, CTA e rodapé).
          */}
          {AGENCY_PUBLIC_TOOL_ROUTES.map((r) => (
            <Route
              key={r.path}
              path={r.path}
              element={<StandaloneTool info={info} kind={r.kind} />}
            />
          ))}

          {/* Página de links (bio) da agência: standalone, para todos os domínios. */}
          <Route path="/links" element={<AgencyLinksPage info={info} />} />

          {/* Landing institucional standalone, protegida pelo gate e isolada por perfil/hostname. */}
          {resolveSiteProfile(info.hostname).key === "editorialRose" && (
            <Route path="/xcaret" element={<XcaretLandingPage info={info} />} />
          )}
          {resolveSiteProfile(info.hostname).key === "mundoEmCoresBriefing14" && (
            <Route path="/xcaret" element={<XcaretLandingPage info={info} slots={MUNDO_EM_CORES_XCARET_SLOTS} textRewrites={MUNDO_EM_CORES_XCARET_REWRITES} cardImages={MUNDO_EM_CORES_XCARET_CARDS} showHeroMascot />} />
          )}
          {isUniversalLandingEnabled(info.hostname) && (
            <Route path="/universal" element={arena || resolveSiteProfile(info.hostname).key === "innovatiOfficial" ? <AgencySiteLayout info={info}><UniversalLandingPage info={info} embedded /></AgencySiteLayout> : <UniversalLandingPage info={info} />} />
          )}
          {isBagagemServiceLanding(info.hostname) && (
            <Route path="/guiamento-remoto-disney" element={<AgencySiteLayout info={info} noWhatsapp><Suspense fallback={<ContentFallback />}><BagagemDisneyGuidingPage /></Suspense></AgencySiteLayout>} />
          )}

          {/* Disney: liberada para todas as agências. */}
          {isDisneyPreviewRouteEnabled(info.hostname) && (
            <Route path="/disney" element={arena ? <AgencySiteLayout info={info}><DisneyLandingPage info={info} embedded /></AgencySiteLayout> : <DisneyLandingPage info={info} />} />
          )}

          {/* Página de oferta: mesmo chrome, porém SEM qualquer atalho para WhatsApp. */}
          <Route
            element={
              <AgencySiteLayout info={info} noWhatsapp={!arena}>
                <Suspense fallback={<ContentFallback />}><Outlet /></Suspense>
              </AgencySiteLayout>
            }
          >
            {typeof window !== "undefined" && flightSearchPilotEnabled(import.meta.env.DEV, window.location.hostname) && (
              <Route path={FLIGHT_SEARCH_PILOT_PATH} element={<FlightSearchPilotPage />} />
            )}
            {!construction && isChicagoInnovatiHost(info.hostname) && isChicagoInnovatiHost(window.location.hostname) && (
              <>
                <Route path={CHICAGO_PILOT_PATH} element={<InnovatiChicagoPilot hostname={info.hostname} />} />
                <Route path={CHICAGO_LEGACY_PATH} element={<ChicagoLegacyRedirect />} />
              </>
            )}
            <Route path="/ofertas/:slug" element={<AgencyOfferDetail info={info} />} />
            <Route path="/circuitos/:slug" element={<CircuitTourPage info={info} />} />
            {/* Página de navio (compartilhada por todas as agências; pedido entra no CRM do domínio). */}
            <Route path="/club-med-neve" element={<ClubMedSnowCollectionPage info={info} />} />
            <Route path="/club-med-neve/:slug" element={<ClubMedSnowResortPage info={info} />} />
            <Route path="/cruzeiros/temporada-brasileira-2026-2027/roteiros" element={<CruiseItinerariesPage info={info} />} />
            <Route path="/cruzeiros/encontre-seu-cruzeiro" element={<CruiseSeasonPage info={info} assistantOnly />} />
        <Route path="/cruzeiros/temporada-brasileira-2026-2027" element={<CruiseSeasonPage info={info} />} />
            <Route path="/cruzeiros/:line/:ship" element={<CruiseShipRoutePage info={info} />} />
          </Route>

          {/* Todas as demais rotas mantêm o chrome atual do site white label. */}
          <Route
            element={
              <AgencySiteLayout info={info}>
                <Suspense fallback={<ContentFallback />}><Outlet /></Suspense>
              </AgencySiteLayout>
            }
          >
            {!construction && <Route path="/" element={<AgencySiteHome info={info} onStartupReady={onStartupReady} />} />}
            {isImmHostname(info.hostname) && <Route path="/passagens-aereas" element={<ImmFlightSpotlight full />} />}
            {!construction && isDestinosJuFlightHost(info.hostname) && <Route path="/passagens-aereas" element={<ImmFlightSpotlight agency="ju" full />} />}
            {!construction && additionalFlightAgencyForHost(info.hostname) && <Route path="/passagens-aereas" element={<ImmFlightSpotlight agency={additionalFlightAgencyForHost(info.hostname)} full />} />}
            {serviceMode && <Route path={CAR_RENTAL_PATH} element={<ServiceLandingTheme info={info}><CarRentalPage hostname={info.hostname} info={info} preview={serviceMode === "preview"} /></ServiceLandingTheme>} />}
            {serviceMode && <Route path={TRAVEL_INSURANCE_PATH} element={<ServiceLandingTheme info={info}><TravelInsurancePage hostname={info.hostname} info={info} preview={serviceMode === "preview"} /></ServiceLandingTheme>} />}
            {cruisesMode && <Route path={CRUISES_PATH} element={<ServiceLandingTheme info={info}><CruisesLandingPage hostname={info.hostname} info={info} preview={cruisesMode === "preview"} /></ServiceLandingTheme>} />}
            <Route path="/area-do-cliente" element={<AgencyClientArea info={info} />} />
            {/* Detalhe da viagem: mesma tela autenticada, resolvida pelo path. */}
            <Route path="/area-do-cliente/viagens/:id" element={<AgencyClientArea info={info} />} />
            <Route path="/ofertas" element={<AgencyOffersPage info={info} />} />
            {pinkFriday && <Route path={PINK_FRIDAY_PATH} element={<PinkFridayPage info={info} preview={pinkFriday === "preview"} />} />}
            <Route path="/ingressos-orlando" element={<div className="wl-orlando-page"><OrlandoEditorialGallery hostname={info.hostname} />{resolveSiteProfile(info.hostname).key === "innovatiOfficial" && <div className="mx-auto max-w-6xl px-4 pt-4"><InnovatiTicketIntroduction /></div>}<OrlandoTicketsSection hostname={info.hostname} phone={info.phone} mode="page" /></div>} />
            {resolveSiteProfile(info.hostname).resortsMap?.enabled && (
              <Route path="/resorts-brasil" element={<div className="mx-auto max-w-6xl px-4 py-12 md:py-20"><CuratedResortsMap hostname={info.hostname} {...(resolveSiteProfile(info.hostname).key === "editorialDmc" ? { title: "Explore os resorts do Brasil com a 100 Limites" } : {})} resortHref={(slug) => agencySiteHref(`/resorts-brasil/${slug}`)} /></div>} />
            )}
            {resolveSiteProfile(info.hostname).resortsMap?.enabled && (
              <Route path="/resorts-brasil/:slug" element={<AgencyResortPage info={info} />} />
            )}
            {isUniversalLandingEnabled(info.hostname) && (
              <Route path="/universal/hoteis/:slug" element={<AgencyResortPage info={info} resolve={getUniversalHotelPage} backHref="/universal" kind="Hotel" />} />
            )}
            {isDisneyPreviewRouteEnabled(info.hostname) && (
              <Route path="/disney/hoteis/:slug" element={<DisneyHotelPage info={info} />} />
            )}
            {["editorialDmc", "curtiViagensOfficial", "curtiViagensBriefing20", "essyaOfficial", "innovatiOfficial"].includes(resolveSiteProfile(info.hostname).key) && (
              <Route path="/visto-americano" element={<UsVisaLandingPage info={info} />} />
            )}
            {(() => {
              const profile = resolveSiteProfile(info.hostname);
              const story = profile.key === "innovatiOfficial" ? profile.about?.fullStory : undefined;
              return story ? <Route path={INNOVATI_STORY_PATH} element={<InnovatiFounderStory story={story} />} /> : null;
            })()}
            {resolveSiteProfile(info.hostname).key === "editorialDmc" && (
              <Route path="/dmc-portugal" element={<DmcPortugalLandingPage info={info} />} />
            )}
            {resolveSiteProfile(info.hostname).key === "editorialDmc" &&
              Object.entries(DMC_LEGACY_REDIRECTS).map(([path, anchor]) => (
                <Route key={path} path={path} element={<DmcLegacyRedirect anchor={anchor} />} />
              ))}
            {/* Páginas institucionais declaradas pelo perfil do hostname. */}
            {resolveContentPages(info.hostname)
              .filter((p) => !(resolveSiteProfile(info.hostname).key === "editorialDmc" && p.path in DMC_LEGACY_REDIRECTS))
              .map((p) => (
              <Route key={p.path} path={p.path} element={<AgencyContentPage page={p} />} />
            ))}
            {/* Blog do site (módulo opcional): o servidor só entrega conteúdo publicado de agência habilitada. */}
            <Route path="/blog" element={<AgencyBlogPage info={info} />} />
            <Route path="/blog/:slug" element={<AgencyBlogPostPage info={info} />} />
            {/* 100 Limites: rascunho jurídico só em host técnico de prévia; produção mantém o texto atual. */}
            <Route path="/politicasdeprivacidade" element={isLimites100LegalPreviewActive(info.hostname) ? <Limites100LegalPreviewPage kind="privacy" /> : <PoliticasPrivacidade />} />
            <Route path="/termosdeuso" element={isLimites100LegalPreviewActive(info.hostname) ? <Limites100LegalPreviewPage kind="terms" /> : <TermosDeUso />} />
            {/* Curti Viagens: endereços do site antigo (lista exata, só neste domínio). */}
            {curtiLegacyPathKind(info.hostname, CURTI_LEGACY_REDIRECT_FROM) === "redirect" && (
              <Route path={CURTI_LEGACY_REDIRECT_FROM} element={<CurtiLegacyRedirect />} />
            )}
            {curtiLegacyPathKind(info.hostname, CURTI_LEGACY_REDIRECT_FROM) === "redirect" &&
              CURTI_DISCONTINUED_PATHS.map((path) => (
                <Route key={path} path={path} element={<DiscontinuedContent />} />
              ))}
            <Route path="*" element={<LinkUnavailable />} />
          </Route>
          {/* Cartão virtual individual da agência (ex.: /juliana); senão, indisponível. */}
          <Route path="/:cardSlug" element={<AgencyCardRoute info={info} />} />
        </Routes>
      </AgencySitePasswordGate>
  );
}