import { ComponentType, lazy, useCallback, useMemo } from "react";
import { BrowserRouter, Navigate, useParams, useRoutes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { TeamSessionProvider } from "@/contexts/TeamSessionContext";
import { SubscriptionProvider } from "@/hooks/useSubscription";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CriticalErrorState } from "@/components/common/CriticalErrorState";
import { AgencyAdminShell } from "./AgencyAdminShell";
import { AgencyAdminLayout } from "./AgencyAdminLayout";
import AgencyAdminLogin from "@/pages/whitelabel/admin/AgencyAdminLogin";
import {
  AGENCY_ADMIN_HOME,
  AGENCY_ADMIN_LOGIN,
  agencyAdminMount,
  type AgencyAdminPortalInfo,
} from "@/lib/agencyAdmin";
import { AgencyAdminNavProvider } from "@/lib/agencyAdminNav";
import { agencyContextHref } from "@/lib/agencyContextLink";
import { usePermissions } from "@/hooks/usePermissions";
import { WorkspaceProvider } from "@/workspace/WorkspaceProvider";
import { buildAgencyAdminPinnedGuard } from "@/workspace/pinnedRestoreGuard";
import { WorkspaceShell } from "@/workspace/WorkspaceShell";
import { titleForPath } from "@/workspace/routeTitle";
import { AgencyCommunityGate } from "./AgencyCommunityGate";
import { isSiteLabDemoHost } from "@/lib/sitelabModels";
import { NewSiteRequestAlert } from "@/components/leads/NewSiteRequestAlert";
import { MustChangePasswordDialog } from "@/components/auth/MustChangePasswordDialog";
import { WeeklySummaryModal } from "@/components/popup/WeeklySummaryModal";
import { canPreviewImmFlightSearch, IMM_FLIGHT_SEARCH_PILOT_PATH } from "@/lib/flightSearchPilot";

/**
 * Páginas administrativas reutilizadas da plataforma. Comunidade, Academy,
 * Notícias e Gamificação ficam de fora por definição do escopo (Etapa 1).
 */
const ImmFlightSearchPilot = lazy(() => import("@/pages/whitelabel/FlightSearchPilotPage").then(
  ({ ImmFlightSearchPilotPage }) => ({ default: ImmFlightSearchPilotPage }),
));
const AgencyAdminHome = lazy(() => import("@/pages/whitelabel/admin/AgencyAdminHome"));
const MeusProjetos = lazy(() => import("@/pages/MeusProjetos"));
const Agenda = lazy(() => import("@/pages/Agenda"));
const GestaoClientes = lazy(() => import("@/pages/GestaoClientes"));
const Financeiro = lazy(() => import("@/pages/Financeiro"));
const GerarOrcamento = lazy(() => import("@/pages/GerarOrcamento"));
const CriarOrcamentoIA = lazy(() => import("@/pages/CriarOrcamentoIA"));
const CriarCarteiraIA = lazy(() => import("@/pages/CriarCarteiraIA"));
const CadastrarClienteIA = lazy(() => import("@/pages/CadastrarClienteIA"));
const CriarRoteiroIA = lazy(() => import("@/pages/CriarRoteiroIA"));
const TripWallet = lazy(() => import("@/pages/TripWallet"));
const CriarRoteiro = lazy(() => import("@/pages/CriarRoteiro"));
const ModelosRoteiros = lazy(() => import("@/pages/ModelosRoteiros"));
const Perfil = lazy(() => import("@/pages/Perfil"));
const MinhaConta = lazy(() => import("@/pages/MinhaConta"));
const Suporte = lazy(() => import("@/pages/Suporte"));
const AssinaturasComerciais = lazy(() => import("@/pages/AssinaturasComerciais"));
const ConfiguracoesCarteira = lazy(() => import("@/pages/ConfiguracoesCarteira"));
const AgencyReservas = lazy(() => import("@/pages/whitelabel/admin/AgencyReservas"));
const ProcessoReserva = lazy(() => import("@/pages/ProcessoReserva"));
const AgencyAdminNotFound = lazy(() => import("@/pages/whitelabel/admin/AgencyAdminNotFound"));
const ResortsCurationPanel = lazy(() => import("@/pages/site/ResortsCurationPanel"));
const BlogPanel = lazy(() => import("@/pages/site/BlogPanel"));
const BlogEditorPage = lazy(() => import("@/pages/site/BlogEditorPage"));
const BlogPreviewPage = lazy(() => import("@/pages/site/BlogPreviewPage"));
const Community = lazy(() => import("@/pages/Community"));

/** Alias legado /reservas/:id → rota administrativa equivalente. */
function LegacyReservaRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={id ? `/gestao/reservas/${id}` : "/gestao/reservas"} replace />;
}

function e(Page: ComponentType, element = <Page />) {
  return (
    <ErrorBoundary
      fallback={
        <CriticalErrorState
          description="Esta área não carregou corretamente. Você pode tentar novamente sem perder o restante do painel."
          retryLabel="Atualizar área"
          onRetry={() => window.location.reload()}
        />
      }
    >
      {element}
    </ErrorBoundary>
  );
}

/**
 * Rotas internas do painel. Cada caminho /gestao/* tem um alias absoluto
 * equivalente para que links internos das páginas existentes (que apontam
 * para caminhos como /meus-projetos ou /perfil) continuem funcionando no
 * MESMO domínio e dentro do mesmo guard — nunca indo parar no app da
 * plataforma.
 *
 * Cada aba do workspace monta esta árvore no seu próprio router de memória,
 * exatamente como a plataforma principal faz com o DashboardLayout.
 */
function AgencyAdminPages({ info, siteLab = false }: { info: AgencyAdminPortalInfo; siteLab?: boolean }) {
  const { user } = useAuth();
  const immPilot = canPreviewImmFlightSearch({
    requestHost: typeof window === "undefined" ? "" : window.location.hostname,
    portalHost: info.hostname,
    ownerId: info.user_id,
    userId: user?.id,
    siteLab,
  });
  const community = (
    <AgencyCommunityGate siteLab={siteLab || isSiteLabDemoHost(info.hostname)}>
      {e(Community)}
    </AgencyCommunityGate>
  );
  const pagePairs: Array<[string, ComponentType]> = [
    ["meus-projetos", MeusProjetos],
    ["agenda", Agenda],
    ["crm/funil", GestaoClientes],
    ["crm/operacoes", GestaoClientes],
    ["crm/clientes", GestaoClientes],
    ["crm/dashboard", GestaoClientes],
    ["crm/metas", GestaoClientes],
    ["crm/agenda", GestaoClientes],
    ["crm/documentos", GestaoClientes],
    ["reservas", AgencyReservas],
    ["reservas/:id", ProcessoReserva],
    ["financeiro", Financeiro],
    ["criar/orcamento-ia", CriarOrcamentoIA],
    ["criar/orcamento", GerarOrcamento],
    ["criar/orcamento/:id", GerarOrcamento],
    ["criar/carteira-ia", CriarCarteiraIA],
    ["criar/cliente-ia", CadastrarClienteIA],
    ["criar/carteira", TripWallet],
    ["criar/carteira/:id", TripWallet],
    ["criar/roteiro-ia", CriarRoteiroIA],
    ["criar/roteiro", CriarRoteiro],
    ["criar/roteiro/:id", CriarRoteiro],
    ["criar/modelos-roteiros", ModelosRoteiros],
    ["perfil", Perfil],
    ["minha-conta", MinhaConta],
    ["suporte", Suporte],
    ["assinaturas-comerciais", AssinaturasComerciais],
    ["configuracoes/carteira", ConfiguracoesCarteira],
    ["site/resorts", ResortsCurationPanel],
    ["site/blog", BlogPanel],
    ["site/blog/:id", BlogEditorPage],
    ["site/blog/:id/previa", BlogPreviewPage],
  ];

  const aliasPairs: Array<[string, ComponentType]> = [
    ["/meus-projetos", MeusProjetos],
    ["/agenda", Agenda],
    ["/gestao-clientes", GestaoClientes],
    ["/gestao-clientes/dashboard", GestaoClientes],
    ["/gestao-clientes/metas", GestaoClientes],
    ["/financeiro", Financeiro],
    ["/perfil", Perfil],
    ["/minha-conta", MinhaConta],
    ["/suporte", Suporte],
    ["/assinaturas-comerciais", AssinaturasComerciais],
    ["/configuracoes/carteira", ConfiguracoesCarteira],
    ["/ferramentas-ia/criar-orcamento-ia", CriarOrcamentoIA],
    ["/ferramentas-ia/gerar-orcamento", GerarOrcamento],
    ["/ferramentas-ia/gerar-orcamento/:id", GerarOrcamento],
    ["/ferramentas-ia/criar-carteira-ia", CriarCarteiraIA],
    ["/ferramentas-ia/cadastrar-cliente-ia", CadastrarClienteIA],
    ["/ferramentas-ia/trip-wallet", TripWallet],
    ["/ferramentas-ia/trip-wallet/:id", TripWallet],
    ["/ferramentas-ia/criar-roteiro-ia", CriarRoteiroIA],
    ["/ferramentas-ia/criar-roteiro", CriarRoteiro],
    ["/ferramentas-ia/criar-roteiro/:id", CriarRoteiro],
    ["/ferramentas-ia/modelos-roteiros", ModelosRoteiros],
    ["/reservas", AgencyReservas],
    ["/site/resorts", ResortsCurationPanel],
    ["/site/blog", BlogPanel],
    ["/site/blog/:id", BlogEditorPage],
    ["/site/blog/:id/previa", BlogPreviewPage],
  ];

  const pageElement = (Page: ComponentType) =>
    Page === Agenda && !siteLab
      ? e(Agenda, <Agenda portalHostname={info.hostname} />)
      : e(Page);

  const home = <AgencyAdminHome info={info} />;

  const routes = useRoutes([
    { path: AGENCY_ADMIN_HOME, element: home },
    { path: "/dashboard", element: home },
    ...(immPilot ? [{ path: IMM_FLIGHT_SEARCH_PILOT_PATH, element: e(ImmFlightSearchPilot) }] : []),
    { path: "/gestao/comunidade", element: community },
    { path: "/comunidade/*", element: community },
    ...pagePairs.map(([sub, Page]) => ({ path: `/gestao/${sub}`, element: pageElement(Page) })),
    ...aliasPairs.map(([path, Page]) => ({ path, element: pageElement(Page) })),
    // Alias legado com id: direciona para a rota administrativa segura.
    { path: "/reservas/:id", element: <LegacyReservaRedirect /> },
    // Rotas administrativas desconhecidas: 404 white label (sem redirect
    // silencioso), ainda dentro do shell e do guard de domínio/usuário.
    { path: "*", element: e(AgencyAdminNotFound) },
  ]);

  return (
    <AgencyAdminLayout info={info}>
      {routes}
      {/* Aviso em tempo real das solicitações recebidas pelo site da agência. */}
      {!siteLab && <NewSiteRequestAlert key={info.user_id} agencyOwnerId={info.user_id} />}
    </AgencyAdminLayout>
  );
}

/** Caminho inicial da primeira janela, a partir da URL real do navegador. */
function initialWorkspacePath(): string {
  const path = `${window.location.pathname}${window.location.search}`;
  const clean = window.location.pathname.replace(/\/+$/, "") || "/";
  if (clean === AGENCY_ADMIN_HOME || clean === "/" || clean === "/dashboard") {
    return AGENCY_ADMIN_HOME;
  }
  return path;
}

/**
 * Ambiente autenticado do painel: reutiliza integralmente o workspace de abas
 * internas da plataforma principal (WorkspaceProvider + WorkspaceShell), com
 * a barra de abas renderizada pelo layout da agência.
 */
function AgencyAdminWorkspace({
  info,
  entryPath,
  toExternalPath,
  tenantKey,
  siteLab = false,
}: {
  info: AgencyAdminPortalInfo;
  entryPath?: string;
  toExternalPath?: (path: string) => string;
  /** Tenant das preferências de abas fixadas (hostname + prefixo de montagem). */
  tenantKey: string;
  siteLab?: boolean;
}) {
  const initialPath = entryPath ?? initialWorkspacePath();
  const { user } = useAuth();
  const { can, loading: permLoading } = usePermissions();
  const pinnedGuard = useMemo(() => buildAgencyAdminPinnedGuard({ can }), [can]);
  return (
    <WorkspaceProvider
      initialPath={initialPath}
      initialTitle={titleForPath(initialPath)}
      homePath={AGENCY_ADMIN_HOME}
      pinnedScope={{ product: "wl", tenant: tenantKey, userId: user?.id ?? null }}
      pinnedRestoreReady={!permLoading}
      canRestorePinnedPath={pinnedGuard}
    >
      <WorkspaceShell showTabBar={false} toExternalPath={toExternalPath}>
        <AgencyAdminPages info={info} siteLab={siteLab} />
      </WorkspaceShell>
    </WorkspaceProvider>
  );
}

/**
 * Entrada do painel decidida pela URL real, SEM router externo: a área
 * autenticada usa o workspace de abas (cada aba tem o seu próprio router de
 * memória) e o React Router não permite routers aninhados. O login, que é uma
 * página isolada, monta o seu próprio BrowserRouter.
 */
function AgencyAdminEntry({
  hostname,
  basePath,
  hasOuterRouter = false,
}: {
  hostname: string;
  basePath?: string;
  /** True quando já existe um BrowserRouter acima (Site Lab dentro do App). */
  hasOuterRouter?: boolean;
}) {
  const mount = agencyAdminMount(basePath);
  /* Estável entre renders: o shell usa a função como dependência de efeito. */
  const toExternal = useCallback(
    (path: string) => agencyContextHref(agencyAdminMount(basePath).toExternal(path)),
    [basePath],
  );
  const real = window.location.pathname.replace(/\/+$/, "") || "/";
  const clean = mount.toInternal(real);
  const entryPath = mount.base
    ? `${clean}${window.location.search}${window.location.hash}`
    : undefined;
  if (clean === AGENCY_ADMIN_LOGIN) {
    // Só dispensa o BrowserRouter quando existe um router acima (Site Lab).
    // No host compartilhado `/{slug}/gestao/login` há prefixo mas NÃO há router
    // externo: aí o login monta o seu próprio router com o basename do tenant.
    if (hasOuterRouter) {
      return <AgencyAdminLogin hostname={hostname} basePath={mount.base} />;
    }
    return (
      <BrowserRouter basename={mount.base || undefined}>
        <AgencyAdminLogin hostname={hostname} basePath={mount.base} />
      </BrowserRouter>
    );
  }
  return (
    <AgencyAdminShell hostname={hostname} basePath={mount.base}>
      {(info) => (
        <>
          <AgencyAdminWorkspace
            info={info}
            entryPath={entryPath}
            toExternalPath={toExternal}
            tenantKey={`${window.location.hostname}${mount.base}`}
            siteLab={hasOuterRouter}
          />
          {/* Senha provisória definida pelo administrador: mesma troca obrigatória do app principal. */}
          <MustChangePasswordDialog />
          {/* Resumo semanal também no painel do domínio da agência. */}
          <WeeklySummaryModal />
        </>
      )}
    </AgencyAdminShell>
  );
}

/**
 * Ponto de entrada do painel: monta os providers necessários (Auth, Equipe e
 * Assinatura) que no app da plataforma vivem acima do AgencyDomainGate — por
 * isso precisam existir aqui para as páginas reutilizadas funcionarem no
 * domínio da agência.
 */
export default function AgencyAdminArea({
  hostname,
  /**
   * Prefixo de URL sob o qual o painel está montado (ex.: `/sitelab-base`).
   * Sem ele o comportamento é exatamente o atual dos domínios das agências.
   *
   * REGRA: o Site Lab é consumidor mestre deste MESMO painel — não existe
   * cópia paralela, nem etapa de "promover" para as agências.
   */
  basePath,
  /** True apenas quando este painel é montado dentro de um router existente. */
  hasOuterRouter,
}: {
  hostname: string;
  basePath?: string;
  hasOuterRouter?: boolean;
}) {
  return (
    <AuthProvider>
      <TeamSessionProvider>
        <SubscriptionProvider>
          {/* Navegação contextual: páginas reutilizadas geram caminhos /gestao/*. */}
          <AgencyAdminNavProvider>
            <AgencyAdminEntry
              hostname={hostname}
              basePath={basePath}
              hasOuterRouter={hasOuterRouter}
            />
          </AgencyAdminNavProvider>
        </SubscriptionProvider>
      </TeamSessionProvider>
    </AuthProvider>
  );
}
