import { useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Loader2, DollarSign, LayoutDashboard, ArrowDownCircle,
  ShoppingBag, ArrowUpCircle, Receipt, Users,
  ChevronLeft, ChevronRight, Calendar, FileText, Truck,
  ReceiptText, FileSpreadsheet, FileSignature,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useIsTeamMember } from "@/contexts/TeamSessionContext";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/usePermissions";
import { PermissionGate } from "@/components/permissions/PermissionGate";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SmartDashboard } from "@/components/financial/SmartDashboard";
import { SmartExpenseManager } from "@/components/financial/SmartExpenseManager";
import { SalesManager } from "@/components/financial/SalesManager";
import { EntradasManager } from "@/components/financial/EntradasManager";
import { useFinancialTransition } from "@/hooks/useFinancialTransition";
import { normalizeFinancialTab } from "@/lib/unifiedIncome";
import { SellersManager } from "@/components/financial/SellersManager";
import { SellersCommissionReport } from "@/components/financial/SellersCommissionReport";
import { InvoicesManager } from "@/components/financial/invoices/InvoicesManager";
import { SuppliersManager } from "@/components/financial/SuppliersManager";
import { ReceiptsCenter } from "@/components/financial/receipts/ReceiptsCenter";
import { ContractsCenter } from "@/components/financial/contracts/ContractsCenter";
import { useFinancial } from "@/hooks/useFinancial";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAdminNav } from "@/lib/agencyAdminNav";

function Tip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" className="font-medium">{label}</TooltipContent>
    </Tooltip>
  );
}

const MONTH_NAMES = [
  "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/** Abas superiores (ordem exata). */
const ALL_TABS_DEF = [
  { key: "vendas", label: "Vendas", icon: ShoppingBag },
  { key: "entradas", label: "Entradas", icon: ArrowUpCircle },
  { key: "despesas", label: "Despesas", icon: ArrowDownCircle },
  { key: "comissoes", label: "Comissões", icon: Receipt },
  { key: "notas-fiscais", label: "Notas Fiscais", icon: FileSpreadsheet },
  { key: "fornecedores", label: "Fornecedores", icon: Truck },
  { key: "vendedores", label: "Vendedores", icon: Users, more: true },
  { key: "recibos", label: "Recibos", icon: ReceiptText, more: true },
  { key: "faturas", label: "Faturas", icon: FileText, more: true },
  { key: "contratos", label: "Contratos", icon: FileSignature, more: true },
] as const;
const MAIN_TABS = ALL_TABS_DEF.filter(t => !("more" in t));
const MORE_TABS = ALL_TABS_DEF.filter(t => "more" in t);

const ALL_TABS = ["dashboard", ...ALL_TABS_DEF.map(t => t.key)];


type PeriodPreset = "this_month" | "last_month" | "last_3_months";

function getPeriodBounds(preset: PeriodPreset) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0-indexed

  if (preset === "this_month") {
    return {
      start: new Date(y, m, 1),
      end: new Date(y, m + 1, 0),
      label: `${MONTH_NAMES[m + 1]} ${y}`,
    };
  }
  if (preset === "last_month") {
    const d = new Date(y, m - 1, 1);
    return {
      start: d,
      end: new Date(d.getFullYear(), d.getMonth() + 1, 0),
      label: `${MONTH_NAMES[d.getMonth() + 1]} ${d.getFullYear()}`,
    };
  }
  // last_3_months
  const d = new Date(y, m - 2, 1);
  return {
    start: d,
    end: new Date(y, m + 1, 0),
    label: `${MONTH_NAMES[d.getMonth() + 1]}/${d.getFullYear()} — ${MONTH_NAMES[m + 1]}/${y}`,
  };
}

export default function Financeiro() {
  const { isLoading } = useFinancial();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const normalizedParams = normalizeFinancialTab(searchParams);
  const normalizedTab = normalizedParams.get('tab');
  const activeTab = ALL_TABS.includes(normalizedTab as any) ? normalizedTab! : "dashboard";
  const transition = useFinancialTransition();
  useEffect(() => { if (normalizedParams.toString() !== searchParams.toString()) {
    setSearchParams(prev => { const next = normalizeFinancialTab(prev); if (prev.get('tab') === 'notas-fiscais') next.set('meses', 'todos'); return next; }, { replace: true });
  } }, [tabParam, setSearchParams]);
  const { user } = useAuth();
  const isTeam = useIsTeamMember();
  const { can } = usePermissions();
  const navigate = useNavigate();
  const nav = useAdminNav();

  // Bloqueio total para team member sem financial.access
  const hasFinancialAccess = can('financial.access');
  useEffect(() => {
    if (isTeam && !hasFinancialAccess) {
      navigate(nav.crm('clientes'), { replace: true });
    }
  }, [isTeam, hasFinancialAccess, navigate]);

  // Global period state — month navigator
  const now = new Date();
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const isCurrentMonth = viewMonth === now.getMonth() + 1 && viewYear === now.getFullYear();

  const goToPrevMonth = () => {
    if (viewMonth === 1) { setViewMonth(12); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  };
  const goToNextMonth = () => {
    if (viewMonth === 12) { setViewMonth(1); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  };
  const goToCurrentMonth = () => {
    setViewMonth(now.getMonth() + 1);
    setViewYear(now.getFullYear());
  };

  const periodLabel = `${MONTH_NAMES[viewMonth]} de ${viewYear}`;

  const handleTabChange = (value: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', value); next.delete('entrada'); next.delete('nf'); next.delete('origem');
      if (value === 'notas-fiscais') next.set('meses', 'todos');
      return normalizeFinancialTab(next);
    }, { replace: true });
  };

  const [showMore, setShowMore] = useState(false);
  const periodShort = `${MONTH_NAMES[viewMonth].slice(0, 3)}/${String(viewYear).slice(-2)}`;

  const TAB_COLOR: Record<string, string> = {
    dashboard: "--fin-dashboard", vendas: "--fin-vendas", entradas: "--fin-entradas",
    despesas: "--fin-despesas", comissoes: "--fin-comissoes", "notas-fiscais": "--fin-notas",
    fornecedores: "--fin-fornecedores",
  };
  const tabStyle = (key: string, isActive: boolean): CSSProperties => {
    const v = `var(${TAB_COLOR[key] ?? "--fin-extra"})`;
    return isActive
      ? { backgroundColor: `hsl(${v})`, color: "hsl(var(--primary-foreground))", boxShadow: `0 6px 16px -6px hsl(${v} / 0.6)` }
      : { backgroundColor: `hsl(${v} / 0.1)`, color: `hsl(${v})` };
  };
  const tabClass = (_isActive: boolean) =>
    "flex h-9 min-w-9 items-center justify-center gap-2 shrink-0 px-2 sm:h-10 sm:min-w-10 sm:px-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap hover:-translate-y-0.5 hover:shadow-md";

  const periodSelector = (
    <div className="flex shrink-0 items-center gap-2" role="group" aria-label="Selecionar mês">
      <div className="flex h-10 items-center gap-0.5 rounded-xl border bg-background p-0.5 shadow-sm sm:p-1">
        <Button variant="ghost" size="icon" className="h-8 w-7 rounded-lg hover:bg-primary/10 sm:w-8 hover:text-primary" onClick={goToPrevMonth} aria-label="Mês anterior">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="whitespace-nowrap px-1 text-center text-sm font-bold text-primary sm:px-2" title={periodLabel} aria-label={periodLabel} aria-live="polite">{periodShort}</span>
        <Button variant="ghost" size="icon" className="h-8 w-7 rounded-lg hover:bg-primary/10 sm:w-8 hover:text-primary" onClick={goToNextMonth} aria-label="Próximo mês">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      {!isCurrentMonth && (
        <Tip label="Voltar para o mês atual">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goToCurrentMonth} aria-label="Hoje">
            <Calendar className="h-4 w-4" />
          </Button>
        </Tip>
      )}
    </div>
  );

  const sectionPeriod = <TooltipProvider delayDuration={80}>{periodSelector}</TooltipProvider>;

  const overviewButton = (
      <Tip label="Visão Geral">
        <button
          className={tabClass(activeTab === "dashboard")}
          style={tabStyle("dashboard", activeTab === "dashboard")}
          onClick={() => handleTabChange("dashboard")}
          role="tab"
          aria-selected={activeTab === "dashboard"}
          aria-label="Visão Geral"
        >
          <LayoutDashboard className="h-5 w-5 2xl:h-[18px] 2xl:w-[18px]" />
        </button>
      </Tip>
  );

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-fade-in relative">
        <PermissionGate permission="financial.access">
        <TooltipProvider delayDuration={80}>
        <div className="flex min-w-0 flex-wrap items-start gap-3 md:flex-nowrap md:items-center">
          <div className="flex w-full min-w-0 items-center gap-2.5 md:w-auto">
            <DollarSign className="h-8 w-8 shrink-0 text-primary" />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold leading-tight">Gestão Financeira</h1>
              <p className="hidden truncate text-sm text-muted-foreground lg:block">Controle simples da sua agência</p>
            </div>
          </div>

          <div className="ml-auto min-w-0 max-w-full overflow-x-auto py-1">
            <div className="ml-auto flex w-max items-center gap-1 sm:gap-2"
              role="tablist"
              aria-label="Seções da Gestão Financeira"
            >
              {overviewButton}
              {[...MAIN_TABS.filter(t => transition.legacy || !["comissoes", "notas-fiscais"].includes(t.key)), ...MORE_TABS.filter(t => t.key === activeTab)].map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <Tip key={tab.key} label={["comissoes", "notas-fiscais"].includes(tab.key) ? `${tab.label} → Entradas` : tab.label}>
                    <button
                      role="tab"
                      aria-selected={isActive}
                      aria-label={tab.label}
                      onClick={() => handleTabChange(tab.key)}
                      className={tabClass(isActive)}
                      style={tabStyle(tab.key, isActive)}
                    >
                      <Icon className="h-5 w-5 shrink-0 2xl:h-[18px] 2xl:w-[18px]" />
                    </button>
                  </Tip>
                );
              })}
              <DropdownMenu open={showMore} onOpenChange={setShowMore}>
                <Tip label="Mais seções">
                  <DropdownMenuTrigger asChild>
                    <button
                      className="flex h-9 w-9 shrink-0 items-center justify-center sm:h-10 sm:w-10 rounded-xl border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                      aria-label="Mais seções"
                    >
                      <ChevronRight className={cn("h-5 w-5 transition-transform", showMore && "rotate-90")} />
                    </button>
                  </DropdownMenuTrigger>
                </Tip>
                <DropdownMenuContent align="end" className="w-52 p-1.5">
                  {MORE_TABS.map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.key;
                    return (
                      <DropdownMenuItem
                        key={tab.key}
                        onClick={() => handleTabChange(tab.key)}
                        className={cn("gap-2.5 rounded-lg py-2 font-medium", isActive && "bg-primary/10 text-primary")}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                        {tab.label}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
        </TooltipProvider>

        {activeTab === 'entradas' && transition.showNotice && <div role="status" className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-semibold">Comissões e notas fiscais agora estão em Entradas</p><p className="text-sm text-muted-foreground">Seus registros continuam aqui. Abra “Detalhes” para cuidar da comissão e do recebimento, ou “Nota fiscal” para atualizar a nota.</p></div>
          <Button variant="outline" size="sm" disabled={transition.dismissing} onClick={transition.dismiss}>Entendi</Button>
        </div>}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-4">
              {activeTab === "dashboard" && (
                <SmartDashboard viewMonth={viewMonth} viewYear={viewYear} periodSelector={sectionPeriod} />
              )}
              {activeTab === "entradas" && <EntradasManager viewMonth={viewMonth} viewYear={viewYear} periodSelector={sectionPeriod} />}
              {activeTab === "despesas" && <SmartExpenseManager viewMonth={viewMonth} viewYear={viewYear} periodSelector={sectionPeriod} />}
              {activeTab === "faturas" && <InvoicesManager viewMonth={viewMonth} viewYear={viewYear} periodSelector={sectionPeriod} />}
              {activeTab === "vendas" && <SalesManager periodSelector={sectionPeriod} viewMonth={viewMonth} viewYear={viewYear} onMonthChange={(m, y) => { setViewMonth(m); setViewYear(y); }} />}
              {activeTab === "recibos" && <ReceiptsCenter viewMonth={viewMonth} viewYear={viewYear} periodSelector={sectionPeriod} />}
              {activeTab === "contratos" && <ContractsCenter />}
              {activeTab === "fornecedores" && <SuppliersManager />}
              {activeTab === "vendedores" && (
                <div className="space-y-8">
                  <SellersManager periodSelector={sectionPeriod} />
                  <SellersCommissionReport viewMonth={viewMonth} viewYear={viewYear} />
                </div>
              )}
            </div>
          </div>
        )}
        </PermissionGate>
      </div>
    </DashboardLayout>
  );
}
