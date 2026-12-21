import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { isSiteLabAdminPath } from "@/lib/sitelabModels";
import { NOVEMBER_CAMPAIGN_PATH } from "@/lib/novemberCampaignAccess";
import { isTechnicalPreviewHost } from "@/lib/agencyDomains";
const CruiseShipsPreview = lazy(() => import("@/pages/whitelabel/CruiseShipsPreview"));
const CruiseShipLovablePreview = lazy(() => import("@/pages/whitelabel/CruiseShipLovablePreview"));
const DisneyCruiseDraftPreview = lazy(() => import("@/pages/whitelabel/DisneyCruiseDraftPreview"));
const ElasViajamPreview = lazy(() => import("@/pages/whitelabel/ElasViajamPreview"));
const NovemberCampaignPreview = lazy(() => import("@/pages/whitelabel/NovemberCampaignPreview"));

import { AuthProvider } from "@/hooks/useAuth";
import { SubscriptionProvider } from "@/hooks/useSubscription";
import { TeamSessionProvider } from "@/contexts/TeamSessionContext";
import { RoutePermissionGuard } from "@/components/permissions/RoutePermissionGuard";
import { TeamRouteGuard } from "@/components/team/TeamRouteGuard";
import { DirectoryDetailScrollTop } from "@/components/mapa-turismo/DirectoryDetailScrollTop";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ProtectedShell } from "@/components/auth/ProtectedShell";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { LaunchOverlay } from "./components/launch/LaunchOverlay";
import { ImpersonationBanner } from "./components/admin/ImpersonationBanner";
import { Loader2 } from "lucide-react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoadingScreen } from "./components/auth/LoadingScreen";
import { NewLeadAlertProvider } from "./components/leads/NewLeadAlertProvider";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import SurveyPreview from "./pages/SurveyPreview";
import { WorkspaceGate } from "@/workspace/WorkspaceGate";
import { AppUpdateModal } from "./components/common/AppUpdateModal";
import { AgencyDomainGate } from "@/components/routing/AgencyDomainGate";
import { DemoDatesRefresher } from "@/components/demo/DemoDatesRefresher";

// ── Lazy-loaded pages ──────────────────────────────────────
const LandingPage = lazy(() => import("./pages/LandingPage"));
const Agende = lazy(() => import("./pages/Agende"));
const DemonstracaoCrm = lazy(() => import("./pages/DemonstracaoCrm"));
const ModeloResortsBrasil = lazy(() => import("./pages/ModeloResortsBrasil"));
const ModeloHotel = lazy(() => import("./pages/ModeloHotel"));
const ModeloNannai = lazy(() => import("./pages/ModeloNannai"));
const ModeloResort = lazy(() => import("./pages/ModeloResort"));
const OrlandoMagicLandingPage = lazy(() => import("./pages/OrlandoMagicLandingPage"));
const ComandatubaLandingPage = lazy(() => import("./pages/ComandatubaLandingPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const StartDashboard = lazy(() => import("./pages/StartDashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminCRM = lazy(() => import("./pages/AdminCRM"));
const SiteGeneratorPage = lazy(() => import("./pages/admin/SiteGeneratorPage"));
const SiteGeneratorPreviewPage = lazy(() => import("./pages/admin/SiteGeneratorPreviewPage"));
const FerramentasIA = lazy(() => import("./pages/FerramentasIA"));
const GerarOrcamento = lazy(() => import("./pages/GerarOrcamento"));
const CriarOrcamentoIA = lazy(() => import("./pages/CriarOrcamentoIA"));
const CriarRoteiro = lazy(() => import("./pages/CriarRoteiro"));
const ModelosRoteiros = lazy(() => import("./pages/ModelosRoteiros"));
const CriarConteudo = lazy(() => import("./pages/CriarConteudo"));
const RoteiroPublico = lazy(() => import("./pages/RoteiroPublico"));
const CriarCarteiraIA = lazy(() => import("./pages/CriarCarteiraIA"));
const CadastrarClienteIA = lazy(() => import("./pages/CadastrarClienteIA"));
const CriarRoteiroIA = lazy(() => import("./pages/CriarRoteiroIA"));
const TripWallet = lazy(() => import("./pages/TripWallet"));
const ViagemPublica = lazy(() => import("./pages/ViagemPublica"));
const CarteiraPublica = lazy(() => import("./pages/CarteiraPublica"));
const ShortCodeRedirect = lazy(() => import("./pages/ShortCodeRedirect"));
const CarteiraPublicaV2 = lazy(() => import("./pages/CarteiraPublicaV2"));
const PublicCodeResolver = lazy(() => import("./components/routing/PublicCodeResolver"));
const MapaTurismo = lazy(() => import("./pages/MapaTurismo"));
const SupplierDetail = lazy(() => import("./pages/SupplierDetail"));
const OperadoraDetail = lazy(() => import("./pages/OperadoraDetail"));
const CruisesPage = lazy(() => import("./pages/CruisesPage"));
const CruiseDetailPage = lazy(() => import("./pages/CruiseDetailPage"));
const Noticias = lazy(() => import("./pages/Noticias"));
const Perfil = lazy(() => import("./pages/Perfil"));
const MinhaConta = lazy(() => import("./pages/MinhaConta"));
const AssinaturasComerciais = lazy(() => import("./pages/AssinaturasComerciais"));
const ConfiguracoesCarteira = lazy(() => import("./pages/ConfiguracoesCarteira"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Auth = lazy(() => import("./pages/Auth"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const Materiais = lazy(() => import("./pages/Materiais"));
const MeusMateriais = lazy(() => import("./pages/MeusMateriais"));
const BibliotecaImagens = lazy(() => import("./pages/BibliotecaImagens"));
const BloqueiosAereos = lazy(() => import("./pages/BloqueiosAereos"));
const Calculadora = lazy(() => import("./pages/Calculadora"));
const Agenda = lazy(() => import("./pages/Agenda"));
const BlocoNotas = lazy(() => import("./pages/BlocoNotas"));

const Financeiro = lazy(() => import("./pages/Financeiro"));

const GestaoClientes = lazy(() => import("./pages/GestaoClientes"));
const EducaAcademy = lazy(() => import("./pages/EducaAcademy"));
const Community = lazy(() => import("./pages/Community"));
const MinhaRede = lazy(() => import("./pages/MinhaRede"));
const MinhasDenuncias = lazy(() => import("./pages/MinhasDenuncias"));

const Beneficios = lazy(() => import("./pages/Beneficios"));
const Mentorias = lazy(() => import("./pages/Mentorias"));
const MentoriaDetail = lazy(() => import("./pages/MentoriaDetail"));
const PlaybookViewer = lazy(() => import("./components/playbook/PlaybookViewer"));
const PerguntasRespostas = lazy(() => import("./pages/PerguntasRespostas"));
const DreamAdvisor = lazy(() => import("./pages/DreamAdvisor"));
const MinhaVitrine = lazy(() => import("./pages/MinhaVitrine"));
const MeuCartao = lazy(() => import("./pages/MeuCartao"));
const MeuCartaoEditor = lazy(() => import("./pages/MeuCartaoEditor"));
const CriarCartao = lazy(() => import("./pages/CriarCartao"));
const VitrinePublica = lazy(() => import("./pages/VitrinePublica"));
const CartaoPublico = lazy(() => import("./pages/CartaoPublico"));
const SlugResolver = lazy(() => import("./components/routing/SlugResolver"));
const ProductLandingResolver = lazy(() => import("./components/routing/ProductLandingResolver"));
import { productForHostname } from "@/config/landingProducts";

// White-label product landing hosts (e.g. comandatuba.proximaviagem.tur.br).
// The hostname selects the product; the first path segment selects the agency.
const isProductLandingHost = !!productForHostname(
  typeof window !== "undefined" ? window.location.hostname : ""
);

function ProductLandingHome() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="max-w-md space-y-2 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Link incompleto</h1>
        <p className="text-sm text-slate-500">
          Use o link completo enviado pelo seu consultor de viagens para acessar a página.
        </p>
      </div>
    </div>
  );
}
const NotFound = lazy(() => import("./pages/NotFound"));
const OrcamentoPublico = lazy(() => import("./pages/OrcamentoPublico"));
const CertificateTest = lazy(() => import("./pages/CertificateTest"));
const Gamificacao = lazy(() => import("./pages/Gamificacao"));
const Pesquisa = lazy(() => import("./pages/Pesquisa"));
const AtivarCartao = lazy(() => import("./pages/AtivarCartao"));
const PoliticasPrivacidade = lazy(() => import("./pages/PoliticasPrivacidade"));
const TermosDeUso = lazy(() => import("./pages/TermosDeUso"));
const GoogleCalendarIntegracao = lazy(() => import("./pages/GoogleCalendarIntegracao"));
const GoogleCalendarRetorno = lazy(() => import("./pages/GoogleCalendarRetorno"));
const Atualizacoes = lazy(() => import("./pages/Atualizacoes"));
const PersonalizadorLaminas = lazy(() => import("./pages/PersonalizadorLaminas"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AceitarConvite = lazy(() => import("./pages/AceitarConvite"));
const CadastroLink = lazy(() => import("./pages/CadastroLink"));
const LeadFormPublic = lazy(() => import("./pages/LeadFormPublic"));
const MeusLeads = lazy(() => import("./pages/MeusLeads"));
const CaptacaoLeads = lazy(() => import("./pages/CaptacaoLeads"));
const SalesLandings = lazy(() => import("./pages/SalesLandings"));
const SalesLandingEditor = lazy(() => import("./pages/SalesLandingEditor"));
const SalesLandingPublic = lazy(() => import("./pages/SalesLandingPublic"));
const Suporte = lazy(() => import("./pages/Suporte"));
const TradeConnectHub = lazy(() => import("./pages/TradeConnectHub"));
const TradeConnectProfile = lazy(() => import("./pages/TradeConnectProfile"));
const TradeConnectCommunities = lazy(() => import("./pages/TradeConnectCommunities"));
const AgentProfile = lazy(() => import("./pages/AgentProfile"));
const CursosMarketplace = lazy(() => import("./pages/CursosMarketplace"));
const CursoDetalhe = lazy(() => import("./pages/CursoDetalhe"));
const CursoEditar = lazy(() => import("./pages/CursoEditar"));
const Planos = lazy(() => import("./pages/Planos"));
const Desconto30Off = lazy(() => import("./pages/Desconto30Off"));
const HotelRaioX = lazy(() => import("./pages/HotelRaioX"));
const CampanhaIndicacao = lazy(() => import("./pages/CampanhaIndicacao"));
const MeusProjetos = lazy(() => import("./pages/MeusProjetos"));
const BlogPanel = lazy(() => import("./pages/site/BlogPanel"));
const ResortsCurationPanel = lazy(() => import("./pages/site/ResortsCurationPanel"));
const BlogEditorPage = lazy(() => import("./pages/site/BlogEditorPage"));
const BlogPreviewPage = lazy(() => import("./pages/site/BlogPreviewPage"));
const ProcessoReserva = lazy(() => import("./pages/ProcessoReserva"));
const CentralReservas = lazy(() => import("./pages/CentralReservas"));
const ProximasViagens = lazy(() => import("./pages/ProximasViagens"));
const Sorteador = lazy(() => import("./pages/Sorteador"));
const CadastroFornecedor = lazy(() => import("./pages/CadastroFornecedor"));
const CadastroGuia = lazy(() => import("./pages/CadastroGuia"));
const GuideDetail = lazy(() => import("./pages/GuideDetail"));
const SupplierProfileEdit = lazy(() => import("./pages/SupplierProfileEdit"));
const RequisitosViagem = lazy(() => import("./pages/RequisitosViagem"));
const Blog = lazy(() => import("./pages/Blog"));
const DashboardFornecedor = lazy(() => import("./pages/DashboardFornecedor"));
const AgendaTrade = lazy(() => import("./pages/AgendaTrade"));
const FaturaPublica = lazy(() => import("./pages/FaturaPublica"));
const AdsBriefingPreview = lazy(() => import("./pages/adsPreview/AdsBriefingPreview"));
const BiatourHomePreview = lazy(() => import("./pages/adsPreview/BiatourHomePreview"));
import { FLIGHT_SEARCH_PILOT_PATH, flightSearchPilotEnabled } from "@/lib/flightSearchPilot";
const FlightSearchPilotPage = lazy(() => import("@/pages/whitelabel/FlightSearchPilotPage"));
const SiteLabRoot = lazy(() => import("./pages/sitelab/SiteLabRoot"));
const SiteLabAdminEntry = lazy(() => import("./pages/sitelab/SiteLabAdminEntry"));
/** Converte navegação SPA para /sitelab-base/gestao* em carregamento real. */
function SiteLabAdminReload() {
  useEffect(() => {
    window.location.replace(window.location.href);
  }, []);
  return null;
}
/** Demos internas (SiteLab Base, Casa Nova Tur, Agência Teste ADS) desativadas a pedido do Fernando; código mantido para testes. */
const DEMO_LABS_ENABLED = false;
// ── Fallback spinner ───────────────────────────────────────
function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const App = () => {
  // Exact homepage-only Biatour review bypasses all live tenant and auth providers.
  if (/^\/ads-briefing-preview\/briefing-32-v1\/?$/.test(window.location.pathname)) {
    return <ErrorBoundary><BrowserRouter><Suspense fallback={<PageFallback />}><BiatourHomePreview /></Suspense></BrowserRouter></ErrorBoundary>;
  }
  if (/^\/preview\/roteiros\/elas-viajam(?:\/|$)/.test(window.location.pathname)) {
    return <QueryClientProvider client={queryClient}><TooltipProvider><ErrorBoundary><BrowserRouter><Suspense fallback={<PageFallback />}><Routes><Route path="/preview/roteiros/elas-viajam/:slug?" element={<ElasViajamPreview />} /></Routes></Suspense></BrowserRouter></ErrorBoundary></TooltipProvider></QueryClientProvider>;
  }
  // Disney editorial drafts never mount real tenant, auth, billing or workspace providers.
  if (isTechnicalPreviewHost(window.location.hostname) && /^\/(?:cruzeiros|preview\/navios)\/disney-cruise-line\/disney-[a-z]+\/?$/.test(window.location.pathname)) {
    return <QueryClientProvider client={queryClient}><TooltipProvider><ErrorBoundary><BrowserRouter><Suspense fallback={<PageFallback />}><Routes><Route path="/cruzeiros/disney-cruise-line/:ship" element={<DisneyCruiseDraftPreview />} /><Route path="/preview/navios/disney-cruise-line/:ship" element={<DisneyCruiseDraftPreview />} /></Routes></Suspense></BrowserRouter></ErrorBoundary></TooltipProvider></QueryClientProvider>;
  }
  // Authenticated generator iframe has no workspace, tenant or billing surface.
  if (/^\/admin\/gerar-sites\/previa\/[a-z0-9-]+\/?$/.test(window.location.pathname)) {
    return <QueryClientProvider client={queryClient}><TooltipProvider><Toaster /><Sonner /><ErrorBoundary><AuthProvider><BrowserRouter><Suspense fallback={<PageFallback />}><Routes><Route path="/admin/gerar-sites/previa/:id" element={<AdminRoute><SiteGeneratorPreviewPage /></AdminRoute>} /></Routes></Suspense></BrowserRouter></AuthProvider></ErrorBoundary></TooltipProvider></QueryClientProvider>;
  }
  // This draft must never mount tenant/auth/billing providers, even with an override query.
  if (/^\/ads-briefing-preview\/imm-passagens-v1(?:\/|$)/.test(window.location.pathname) || /^\/ads-briefing-preview\/briefing-(?:27|28|29)-v1(?:\/|$)/.test(window.location.pathname) || /^\/ads-briefing-preview\/briefing-3[01]-v1(?:\/|$)/.test(window.location.pathname)) {
    return <QueryClientProvider client={queryClient}><TooltipProvider><Toaster /><Sonner /><ErrorBoundary><BrowserRouter><Suspense fallback={<PageFallback />}><Routes><Route path="/ads-briefing-preview/:jobId/*" element={<AdsBriefingPreview />} /></Routes></Suspense></BrowserRouter></ErrorBoundary></TooltipProvider></QueryClientProvider>;
  }
  // Isolated campaign route: archived on Mundo production hosts; technical preview stays scoped.
  if (window.location.pathname.replace(/\/+$/, "") === NOVEMBER_CAMPAIGN_PATH) {
    return <QueryClientProvider client={queryClient}><TooltipProvider><ErrorBoundary><Suspense fallback={<PageFallback />}><NovemberCampaignPreview /></Suspense></ErrorBoundary></TooltipProvider></QueryClientProvider>;
  }
  /**
   * GESTÃO DO SITELAB — decidida ANTES de qualquer router do App.
   *
   * O painel real usa o workspace de abas (um router por aba). Se ele fosse
   * montado dentro do WorkspaceGate/Routes, haveria Router dentro de Router.
   * É o mesmo padrão já usado por `AgencyDomainRoutes` nos domínios próprios.
   */
  if (typeof window !== "undefined" && DEMO_LABS_ENABLED && isSiteLabAdminPath(window.location.pathname)) {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <SiteLabAdminEntry />
            </Suspense>
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    );
  }

  return (
  <QueryClientProvider client={queryClient}>

    <TooltipProvider>
      <LaunchOverlay />
      <DemoDatesRefresher />
      <Toaster />
      <Sonner />
      <AppUpdateModal />
        <ErrorBoundary>
        <AgencyDomainGate>
        <AuthProvider>
          <TeamSessionProvider>
          <SubscriptionProvider>
          <WorkspaceGate>
          <ImpersonationBanner />
          <NewLeadAlertProvider>
          <Suspense fallback={<LoadingScreen />}>
          <TeamRouteGuard />
          <DirectoryDetailScrollTop />
          <RoutePermissionGuard>
          <Routes>

            {flightSearchPilotEnabled(import.meta.env.DEV, window.location.hostname) && (
              <Route path={FLIGHT_SEARCH_PILOT_PATH} element={<FlightSearchPilotPage />} />
            )}
            <Route path="/auth" element={
              window.location.hostname.startsWith("ativar-cartao") ? (
                <AtivarCartao />
              ) : (
                <Auth />
              )
            } />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route
              path="/"
              element={
                window.location.hostname.startsWith("ativar-cartao") ? (
                  <AtivarCartao />
                ) : isProductLandingHost ? (
                  <ProductLandingHome />
                ) : window.location.hostname.startsWith("lp.") ? (
                  <SalesLandingPublic />
                ) : (
                  <LandingPage />
                )
              }
            />
            <Route path="/agende" element={<Agende />} />
            <Route path="/planos" element={<Planos />} />
            <Route path="/demonstracao-crm" element={<DemonstracaoCrm />} />
            <Route path="/modelos/resorts-brasil" element={<ModeloResortsBrasil />} />
            <Route path="/modelos/hotel" element={<ModeloHotel />} />
            <Route path="/modelos/hotel/nannai" element={<ModeloNannai />} />
            <Route path="/modelos/hotel/:slug" element={<ModeloResort />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/experiencias/orlando-magic/demo" element={<OrlandoMagicLandingPage />} />
            <Route path="/experiencias/transamerica-comandatuba/demo" element={<ComandatubaLandingPage />} />
            <Route path="/desconto30off" element={<Desconto30Off />} />
            <Route path="/cadastro-fornecedor" element={<CadastroFornecedor />} />
            <Route path="/cadastro-guia" element={<CadastroGuia />} />
            <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
            <Route path="/admin/crm" element={<AdminRoute><AdminCRM /></AdminRoute>} />
            <Route path="/admin/gerar-sites" element={<AdminRoute><SiteGeneratorPage /></AdminRoute>} />
            <Route path="/admin/gerar-sites/previa/:id" element={<AdminRoute><SiteGeneratorPreviewPage /></AdminRoute>} />
            <Route path="/roteiro/:token" element={<RoteiroPublico />} />
            <Route path="/viagem/:token" element={<ViagemPublica />} />
            <Route path="/c/:slug" element={<CarteiraPublica />} />
            <Route path="/v/:code" element={<ShortCodeRedirect />} />
            
            {/* Redirects from old routes */}
            <Route path="/trade-connect" element={<Navigate to="/comunidade" replace />} />
            <Route path="/trade-connect/perfil" element={<Navigate to="/comunidade/perfil" replace />} />
            <Route path="/trade-connect/comunidades" element={<Navigate to="/comunidade/comunidades" replace />} />
            <Route path="/politicasdeprivacidade" element={<PoliticasPrivacidade />} />
            <Route path="/termosdeuso" element={<TermosDeUso />} />
            <Route path="/google-calendar" element={<GoogleCalendarIntegracao />} />
            <Route path="/google-calendar/retorno" element={<GoogleCalendarRetorno />} />
            <Route path="/pesquisa/:slug" element={<Pesquisa />} />
            <Route path="/orcamento/:token" element={<OrcamentoPublico />} />
            <Route path="/fatura/:agencySlug/:code" element={<FaturaPublica />} />
            <Route path="/cadastro/:token" element={<CadastroLink />} />
            <Route path="/formulario/:token" element={<LeadFormPublic />} />
            <Route path="/lp/:slug" element={<SalesLandingPublic />} />
            <Route path="/ativar-cartao" element={<AtivarCartao />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/convite/:token" element={<AceitarConvite />} />
            <Route path="/criar-cartao" element={<CriarCartao />} />
            <Route path="/certificate-test" element={<CertificateTest />} />
            {/* SiteLab — laboratório privado, sempre ANTES dos catch-alls dinâmicos. */}
            {/* Prévias técnicas ADS: fixtures locais isoladas; só no host id-preview, demais hosts = 404. */}
            <Route path="/ads-briefing-preview/ads-email-test-v1/*" element={<Navigate to="/" replace />} />
            <Route path="/ads-briefing-preview/:jobId/*" element={<AdsBriefingPreview />} />
            <Route path="/preview/navios" element={<CruiseShipsPreview />} />
            <Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} />
            <Route path="/preview/enquete" element={<SurveyPreview />} />
            <Route path="/sitelab-base/*" element={<Navigate to="/" replace />} />

            <Route path="/:slug/ofertas" element={<VitrinePublica />} />
            <Route path="/:agencySlug/:accessCode" element={<PublicCodeResolver />} />
            <Route
              path="/:slug"
              element={
                isProductLandingHost ? (
                  <ProductLandingResolver />
                ) : window.location.hostname.startsWith("lp.") ? (
                  <SalesLandingPublic />
                ) : (
                  <SlugResolver />
                )
              }
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route element={<ProtectedShell />}>
              <Route path="/meu-perfil-empresa" element={<DashboardLayout><SupplierProfileEdit /></DashboardLayout>} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard-start" element={<StartDashboard />} />
              <Route path="/dashboard-fornecedor" element={<DashboardFornecedor />} />
              <Route path="/agenda-trade" element={<AgendaTrade />} />
              <Route path="/ferramentas-ia" element={<FerramentasIA />} />
              <Route path="/meus-projetos" element={<MeusProjetos />} />
              <Route path="/site/blog" element={<BlogPanel />} />
              <Route path="/site/resorts" element={<ResortsCurationPanel />} />
              <Route path="/site/blog/:id" element={<BlogEditorPage />} />
              <Route path="/site/blog/:id/previa" element={<BlogPreviewPage />} />
              <Route path="/reservas" element={<CentralReservas />} />
              <Route path="/reservas/:id" element={<ProcessoReserva />} />
              <Route path="/proximas-viagens" element={<ProximasViagens />} />
              <Route path="/sorteador" element={<Sorteador />} />
              <Route path="/ferramentas-ia/criar-roteiro-ia" element={<CriarRoteiroIA />} />
              <Route path="/ferramentas-ia/criar-roteiro" element={<CriarRoteiro />} />
              <Route path="/ferramentas-ia/criar-roteiro/:id" element={<CriarRoteiro />} />
              <Route path="/ferramentas-ia/modelos-roteiros" element={<ModelosRoteiros />} />
              <Route path="/ferramentas-ia/criar-conteudo" element={<CriarConteudo />} />
              <Route path="/ferramentas-ia/criar-orcamento-ia" element={<CriarOrcamentoIA />} />
              <Route path="/ferramentas-ia/gerar-orcamento" element={<GerarOrcamento />} />
              <Route path="/ferramentas-ia/gerar-orcamento/:id" element={<GerarOrcamento />} />
              <Route path="/ferramentas-ia/criar-carteira-ia" element={<CriarCarteiraIA />} />
              <Route path="/ferramentas-ia/cadastrar-cliente-ia" element={<CadastrarClienteIA />} />
              <Route path="/ferramentas-ia/trip-wallet" element={<TripWallet />} />
              <Route path="/ferramentas-ia/trip-wallet/:id" element={<TripWallet />} />
              <Route path="/mapa-turismo" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/cruzeiros" element={<CruisesPage />} />
              <Route path="/mapa-turismo/cruzeiros/:id" element={<CruiseDetailPage />} />
              <Route path="/mapa-turismo/operadoras" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/consolidadoras" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/companhias-aereas" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/hospedagem" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/locadoras" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/seguros" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/parques" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/receptivos" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/guias" element={<MapaTurismo />} />
              <Route path="/mapa-turismo/operadora/:id" element={<OperadoraDetail />} />
              <Route path="/mapa-turismo/guia/:id" element={<GuideDetail />} />
              <Route path="/mapa-turismo/:id" element={<SupplierDetail />} />
              <Route path="/noticias" element={<Noticias />} />
              <Route path="/materiais" element={<Materiais />} />
              <Route path="/meus-materiais" element={<MeusMateriais />} />
              <Route path="/bloqueios-aereos" element={<BloqueiosAereos />} />
              <Route path="/agenda" element={<Agenda />} />
              <Route path="/bloco-notas" element={<BlocoNotas />} />
              <Route path="/biblioteca-imagens" element={<BibliotecaImagens />} />
              <Route path="/calculadora" element={<Calculadora />} />
              <Route path="/perfil" element={<Perfil />} />
              <Route path="/minha-conta" element={<MinhaConta />} />
              <Route path="/assinaturas-comerciais" element={<AssinaturasComerciais />} />
              <Route path="/configuracoes/carteira" element={<ConfiguracoesCarteira />} />
              <Route path="/onboarding" element={<Onboarding />} />
              {/* Rota legada: /crm foi substituída por /gestao-clientes/funil.
                  Redireciona com replace para não poluir o histórico nem criar loop. */}
              <Route path="/crm" element={<Navigate to="/gestao-clientes/funil" replace />} />
              <Route path="/financeiro" element={<Financeiro />} />
              <Route path="/hotel-raio-x" element={<HotelRaioX />} />
              <Route path="/requisitos-viagem" element={<RequisitosViagem />} />
              <Route path="/campanha-indicacao" element={<CampanhaIndicacao />} />
              <Route path="/gestao-clientes" element={<GestaoClientes />} />
              <Route path="/gestao-clientes/dashboard" element={<GestaoClientes />} />
              <Route path="/gestao-clientes/clientes" element={<GestaoClientes />} />
              <Route path="/gestao-clientes/funil" element={<GestaoClientes />} />
              <Route path="/gestao-clientes/metas" element={<GestaoClientes />} />
              <Route path="/gestao-clientes/operacoes" element={<GestaoClientes />} />
              <Route path="/educa-academy" element={<EducaAcademy />} />
              <Route path="/comunidade" element={<Community />} />
              <Route path="/comunidade/chat" element={<Navigate to="/comunidade" replace />} />
              <Route path="/comunidade/feed" element={<Community />} />
              <Route path="/comunidade/membros" element={<Community />} />
              <Route path="/comunidade/minha-rede" element={<MinhaRede />} />
              <Route path="/comunidade/minhas-denuncias" element={<MinhasDenuncias />} />

              <Route path="/comunidade/encontros" element={<Community />} />
              <Route path="/comunidade/destaques" element={<Community />} />
              <Route path="/comunidade/oportunidades" element={<Navigate to="/comunidade/destaques" replace />} />
              <Route path="/comunidade/hub" element={<TradeConnectHub />} />
              <Route path="/comunidade/perfil" element={<TradeConnectProfile />} />
              <Route path="/comunidade/comunidades" element={<TradeConnectCommunities />} />
              <Route path="/comunidade/agente/:userId" element={<AgentProfile />} />
              <Route path="/trade-connect/agente/:userId" element={<AgentProfile />} />
              <Route path="/beneficios" element={<Beneficios />} />
              <Route path="/mentorias" element={<Mentorias />} />
              <Route path="/mentorias/:id" element={<MentoriaDetail />} />
              <Route path="/cursos" element={<CursosMarketplace />} />
              <Route path="/cursos/:id" element={<CursoDetalhe />} />
              <Route path="/cursos/:id/editar" element={<CursoEditar />} />
              <Route path="/playbook/:slug" element={<PlaybookViewer />} />
              <Route path="/perguntas-respostas" element={<PerguntasRespostas />} />
              <Route path="/dream-advisor" element={<DreamAdvisor />} />
              <Route path="/minha-vitrine" element={<MinhaVitrine />} />
              <Route path="/meu-cartao" element={<MeuCartao />} />
              <Route path="/meu-cartao/:id" element={<MeuCartaoEditor />} />
              <Route path="/gamificacao" element={<Gamificacao />} />
              <Route path="/personalizador-laminas" element={<PersonalizadorLaminas />} />
              <Route path="/atualizacoes" element={<Atualizacoes />} />
              <Route path="/meus-leads" element={<CaptacaoLeads />} />
              <Route path="/meus-leads/conversacional" element={<MeusLeads />} />
              <Route path="/meus-leads/landings" element={<SalesLandings />} />
              <Route path="/meus-leads/landings/nova" element={<SalesLandingEditor />} />
              <Route path="/meus-leads/landings/:id/editar" element={<SalesLandingEditor />} />
              <Route path="/suporte" element={<Suporte />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          
</Routes>
          </RoutePermissionGuard>
          </Suspense>
          </NewLeadAlertProvider>
          </WorkspaceGate>
          </SubscriptionProvider>
          </TeamSessionProvider>
        </AuthProvider>
        </AgencyDomainGate>
        </ErrorBoundary>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
