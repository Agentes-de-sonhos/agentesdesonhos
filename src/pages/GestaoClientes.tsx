import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Users, Kanban, Briefcase, LayoutDashboard } from "lucide-react";
import { ClientsModule } from "@/components/crm/ClientsModule";
import { KanbanBoard } from "@/components/crm/KanbanBoard";
import { SalesGoalsModule } from "@/components/crm/SalesGoalsModule";
import { OperationsModule } from "@/components/crm/operations/OperationsModule";
import { DashboardModule } from "@/components/crm/DashboardModule";
import { useLocation, useNavigate } from "react-router-dom";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { usePermissions } from "@/hooks/usePermissions";
import { PermissionGate } from "@/components/permissions/PermissionGate";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { KanbanMaximizeProvider, useKanbanMaximize } from "@/components/crm/kanban/KanbanMaximizeContext";
import { KanbanMaximizeSurface } from "@/components/crm/kanban/KanbanMaximizeSurface";
import { useAdminNav, type CrmTab } from "@/lib/agencyAdminNav";

/** Botões coloridos no padrão da Gestão Financeira (reaproveita os tokens --fin-*). */
const CRM_TABS = [
  { key: "clientes", label: "Clientes", icon: Users, perm: "clients.view", color: "[--crm-tab-color:var(--fin-vendas)]" },
  { key: "funil", label: "Oportunidades", icon: Kanban, perm: "opportunities.view", color: "[--crm-tab-color:var(--fin-notas)]" },
  { key: "operacoes", label: "Operações", icon: Briefcase, perm: "operations.view", color: "[--crm-tab-color:var(--fin-entradas)]" },
  { key: "dashboard", label: "Visão Geral", icon: LayoutDashboard, perm: "dashboard.view", color: "[--crm-tab-color:var(--fin-dashboard)]" },
] as const;

/** Título e subtítulo identificam a área ativa. */
const HEADER: Record<string, { title: string; subtitle: string; icon: typeof Users }> = {
  clientes: { title: "Gestão de Clientes", subtitle: "Base de contatos, histórico e cadastro de viajantes.", icon: Users },
  funil: { title: "Gestão de Oportunidades", subtitle: "Negociações, orçamentos e fechamento de viagens.", icon: Kanban },
  operacoes: { title: "Gestão de Operações", subtitle: "Reservas, emissões, embarques e pós-viagem.", icon: Briefcase },
  dashboard: { title: "Visão Geral", subtitle: "Resumo do desempenho: atendimento, conversão e metas.", icon: LayoutDashboard },
};

export default function GestaoClientes() {
  return (
    <SubscriptionGuard feature="crm_basic">
      <GestaoClientesContent />
    </SubscriptionGuard>
  );
}

function GestaoClientesContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { can, isTeamMember } = usePermissions();
  // Rotas das abas seguem o contexto: /gestao/crm/* no painel white label,
  // /gestao-clientes/* na plataforma tradicional.
  const nav = useAdminNav();
  const tabRoute = (tab: string) => nav.crm(tab as CrmTab);

  const tabPermission: Record<string, string> = {
    dashboard: 'dashboard.view',
    clientes: 'clients.view',
    funil: 'opportunities.view',
    operacoes: 'operations.view',
    metas: 'goals.view',
  };

  const getCurrentTab = () => {
    if (location.pathname.includes('/dashboard')) return 'dashboard';
    if (location.pathname.includes('/funil')) return 'funil';
    if (location.pathname.includes('/metas')) return 'metas';
    if (location.pathname.includes('/operacoes')) return 'operacoes';
    if (location.pathname.includes('/clientes')) return 'clientes';
    return 'funil';
  };

  const handleTabChange = (value: string) => {
    navigate(tabRoute(value || 'dashboard'));
  };

  const visibleTabs = (['funil','operacoes','clientes','dashboard','metas'] as const).filter(t => can(tabPermission[t]));
  const currentTab = getCurrentTab();

  // Redireciona para a primeira tab permitida se a atual estiver bloqueada
  useEffect(() => {
    if (!isTeamMember) return;
    if (visibleTabs.length === 0) {
      navigate(nav.financeiro, { replace: true });
      return;
    }
    if (!visibleTabs.includes(currentTab as any)) {
      navigate(tabRoute(visibleTabs[0]), { replace: true });
    }
  }, [isTeamMember, currentTab, visibleTabs.join(','), navigate]);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <KanbanMaximizeProvider>
          <KanbanTabsSurface currentTab={currentTab} onTabChange={handleTabChange} can={can} />
        </KanbanMaximizeProvider>

      </div>
    </DashboardLayout>

  );
}

function KanbanTabsSurface({
  currentTab,
  onTabChange,
  can,
}: {
  currentTab: string;
  onTabChange: (v: string) => void;
  can: (p: string) => boolean;
}) {
  const { isMaximized, setToolbarEl } = useKanbanMaximize();

  return (
    <KanbanMaximizeSurface className={cn(!isMaximized && "flex w-full flex-col")}>
      <Tabs
        value={currentTab}
        onValueChange={onTabChange}
        className={cn("flex w-full min-h-0 flex-1 flex-col")}
      >

        {/* Cabeçalho único; ações da aba ativa em uma linha independente abaixo. */}
        <div className="mb-3 grid grid-cols-1 items-start gap-4 border-b border-border/40 pb-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <PageHeader
              pageKey="gestao-clientes"
              title={HEADER[currentTab]?.title ?? HEADER.clientes.title}
              subtitle={HEADER[currentTab]?.subtitle ?? HEADER.clientes.subtitle}
              icon={HEADER[currentTab]?.icon ?? Users}
              className="[&>div:first-child>div:first-child]:w-full [&>div:first-child>div:first-child]:shrink [&_h1]:flex-nowrap [&_h1]:items-start [&_h1]:text-2xl [&_h1]:leading-8 [&_h1>span]:min-w-0 [&_h1>span]:break-words [&_h1+p]:text-sm"
            />
          </div>
        <div className="flex items-start justify-end">
          <TooltipProvider delayDuration={80}>
          <div role="tablist" aria-label="Seções do CRM" className="flex shrink-0 flex-nowrap items-center gap-2">
            {CRM_TABS.filter(t => can(t.perm)).map(t => {
              const Icon = t.icon;
              const active = currentTab === t.key;
              return (
                <Tooltip key={t.key}>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      role="tab"
                      value={t.key}
                      aria-selected={active}
                      aria-label={t.label}
                      onClick={() => onTabChange(t.key)}
                      variant="ghost"
                      size="icon"
                      className={cn("h-14 w-14 shrink-0 rounded-lg [&_svg]:size-7", t.color,
                        active ? "bg-[hsl(var(--crm-tab-color))] text-primary-foreground shadow-sm hover:bg-[hsl(var(--crm-tab-color)/0.9)] hover:text-primary-foreground"
                          : "bg-[hsl(var(--crm-tab-color)/0.1)] text-[hsl(var(--crm-tab-color))] hover:bg-[hsl(var(--crm-tab-color)/0.2)] hover:text-[hsl(var(--crm-tab-color))]")}
                    >
                      <Icon />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="font-medium">{t.label}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
          </TooltipProvider>
        </div>
        </div>

          {/* Ações alinhadas ao início do conteúdo, sem depender do título. */}
          <div
            ref={setToolbarEl}
            data-testid="crm-toolbar-slot"
            className="flex w-full min-w-0 items-center empty:hidden [&_button]:h-[38px] [&_input]:h-[38px]"
          />



        <TabsContent
          value="funil"
          className="mt-4 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <PermissionGate permission="opportunities.view"><KanbanBoard /></PermissionGate>
        </TabsContent>
        <TabsContent
          value="operacoes"
          className="mt-4 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <PermissionGate permission="operations.view"><OperationsModule /></PermissionGate>
        </TabsContent>

        <TabsContent value="clientes" className="mt-4">
          <PermissionGate permission="clients.view"><ClientsModule /></PermissionGate>
        </TabsContent>
        <TabsContent value="dashboard" className="mt-4">
          <PermissionGate permission="dashboard.view"><DashboardModule /></PermissionGate>
        </TabsContent>
        <TabsContent value="metas" className="mt-4">
          <PermissionGate permission="goals.view"><SalesGoalsModule /></PermissionGate>
        </TabsContent>
      </Tabs>
    </KanbanMaximizeSurface>
  );
}