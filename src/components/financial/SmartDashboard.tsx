import { useMemo, useState, type ReactNode } from "react";
import { FinancialSectionHeader } from "./FinancialSectionHeader";
import {
  Wallet, AlertTriangle, PiggyBank, ArrowDownCircle,
  Clock, ExternalLink, MoreHorizontal, Download,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useFinancialExport } from "@/hooks/useFinancialExport";
import { ExportModal, type ExportFormat } from "@/components/financial/ExportModal";
import { exportFinancialData, prepareDashboardExport, prepareSalesExport } from "@/utils/financialExport";
import { projectExpensesInRange } from "@/utils/expenseRecurrence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFinancial } from "@/hooks/useFinancial";
import { SalesOverviewCards } from "./SalesOverviewCards";
import { summarizeSalesPeriod } from "@/lib/salesPeriodMetrics";
import { cn } from "@/lib/utils";
import {
  computeMonthIncomeSummary,
  getIncomeDueDate,
  getIncomeRemainingAmount,
  isIncomeOverdue,
} from "@/lib/financialMonthSummary";


const MONTH_NAMES = [
  "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

interface SmartDashboardProps {
  viewMonth: number;
  viewYear: number;
  periodSelector?: ReactNode;
}

export function SmartDashboard({ viewMonth, viewYear, periodSelector }: SmartDashboardProps) {
  const [, setSearchParams] = useSearchParams();
  const { sales, saleProducts, expenseEntries, incomeEntries } = useFinancial();

  // Regras de status compartilhadas com o painel white label (fonte única).


  const now = new Date();
  const { showExport, setShowExport, agencyName } = useFinancialExport("Dashboard");

  const [exportKind, setExportKind] = useState<"sales" | "data">("data");
  const openExport = (kind: typeof exportKind) => {
    setExportKind(kind);
    setShowExport(true);
  };

  const handleExportDashboard = async (p: { start: Date; end: Date }, fmt: ExportFormat) => {
    const { columns, rows, totals } = exportKind === "sales"
      ? prepareSalesExport(sales, p)
      : prepareDashboardExport(sales, incomeEntries, expenseEntries, saleProducts, p);
    await exportFinancialData({ tabLabel: exportKind === "sales" ? "Vendas" : "Dashboard", columns, rows, period: p, agencyName, totals }, fmt);
  };

  const fmt = (v: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  const today = now.toISOString().split("T")[0];

  // Period boundaries based on selected month
  const periodStart = `${viewYear}-${String(viewMonth).padStart(2, "0")}-01`;
  const periodEnd = viewMonth === 12
    ? `${viewYear + 1}-01-01`
    : `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;

  const salesMetrics = useMemo(() => summarizeSalesPeriod(sales, saleProducts, viewMonth, viewYear), [sales, saleProducts, viewMonth, viewYear]);
  const periodExpenses = useMemo(() => {
    // periodEnd é exclusivo (primeiro dia do mês seguinte). projectExpensesInRange
    // espera uma data final inclusiva, então passamos o último dia do mês corrente.
    const lastDay = new Date(viewYear, viewMonth, 0).getDate();
    const endInclusive = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return projectExpensesInRange(expenseEntries, periodStart, endInclusive);
  }, [expenseEntries, periodStart, viewMonth, viewYear]);

  // KPIs
  const totalExpenses = periodExpenses.reduce((s, e) => s + Number(e.amount), 0);

  // Income statuses (mesmas regras do resumo financeiro do painel white label)
  const monthIncome = useMemo(
    () => computeMonthIncomeSummary(incomeEntries as any[], viewMonth, viewYear, today),
    [incomeEntries, viewMonth, viewYear, today],
  );
  const incomeReceived = monthIncome.received;
  const incomePending = monthIncome.pending;
  const overdueEntries = incomeEntries.filter(e => isIncomeOverdue(e, today));
  const overdueTotal = monthIncome.overdue;



  // Profit
  const currentProfit = salesMetrics.totalCommission - totalExpenses;

  // Alerts
  const salesWithoutProducts = sales.filter(s => !saleProducts.some(p => p.sale_id === s.id));
  const in7days = new Date(now.getTime() + 7 * 86400000).toISOString().split("T")[0];
  const upcomingIncome = incomeEntries.filter(e => {
    const due = getIncomeDueDate(e);
    return getIncomeRemainingAmount(e) > 0 && !!due && due >= today && due <= in7days;
  });


  const goToTab = (tab: string) => setSearchParams({ tab }, { replace: true });

  return (
    <div className="space-y-6">
      <FinancialSectionHeader title="Visão Geral" periodSelector={periodSelector} actions={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Mais ações">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[10rem]">
            <DropdownMenuItem onSelect={() => openExport("sales")} className="cursor-pointer">
              <Download className="h-4 w-4 mr-2" /> Exportar vendas
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openExport("data")} className="cursor-pointer">
              <Download className="h-4 w-4 mr-2" /> Exportar dados
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      } />
      <ExportModal open={showExport} onOpenChange={setShowExport} tabName={exportKind === "sales" ? "vendas" : "dados"} onExport={handleExportDashboard} />

      {/* ===== RESUMO DO MÊS ===== */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground mb-3">Resumo do mês</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recebido</CardTitle>
            <div className="p-2 rounded-lg bg-emerald-500/10"><Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{fmt(incomeReceived)}</div>
            <p className="text-xs text-muted-foreground">Já entrou no caixa</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">A Receber</CardTitle>
            <div className="p-2 rounded-lg bg-amber-500/10"><Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{fmt(incomePending)}</div>
            <p className="text-xs text-muted-foreground">Previsto para este mês</p>
          </CardContent>
        </Card>

        <Card className={cn(overdueTotal > 0 && "ring-1 ring-destructive/30")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Atrasado</CardTitle>
            <div className="p-2 rounded-lg bg-destructive/10"><AlertTriangle className="h-4 w-4 text-destructive" /></div>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", overdueTotal > 0 ? "text-destructive" : "text-muted-foreground")}>{fmt(overdueTotal)}</div>
            <p className="text-xs text-muted-foreground">
              {overdueTotal > 0 ? `${overdueEntries.length} pagamento${overdueEntries.length > 1 ? "s" : ""} vencido${overdueEntries.length > 1 ? "s" : ""}` : "Pagamentos vencidos"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de despesas</CardTitle>
            <div className="p-2 rounded-lg bg-destructive/10"><ArrowDownCircle className="h-4 w-4 text-destructive" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{fmt(totalExpenses)}</div>
            <p className="text-xs text-muted-foreground">
              {periodExpenses.length ? "No mês selecionado" : "Sem despesas no mês"}
            </p>
          </CardContent>
        </Card>

        <Card className={cn("ring-2 sm:col-span-2 xl:col-span-1", currentProfit >= 0 ? "ring-emerald-500/20" : "ring-destructive/20")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Lucro até agora</CardTitle>
            <div className={cn("p-2 rounded-lg", currentProfit >= 0 ? "bg-emerald-500/10" : "bg-destructive/10")}>
              <PiggyBank className={cn("h-4 w-4", currentProfit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")} />
            </div>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", currentProfit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>{fmt(currentProfit)}</div>
            <p className="text-xs text-muted-foreground">Comissões − despesas</p>
          </CardContent>
        </Card>
        </div>
      </div>

      {/* ===== VENDAS DO MÊS ===== */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground mb-3">Vendas do mês</h3>
        <SalesOverviewCards {...salesMetrics} />
      </div>

      {/* ===== PENDÊNCIAS ===== */}
      {(overdueEntries.length > 0 || upcomingIncome.length > 0) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Atenção
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {overdueEntries.slice(0, 3).map(e => (
              <button
                key={e.id}
                onClick={() => goToTab("entradas")}
                className="w-full flex items-center justify-between rounded-md border border-destructive/20 bg-destructive/5 p-2.5 text-xs text-destructive hover:bg-destructive/10 transition-colors"
              >
                <span>🚨 Comissão de {fmt(Number(e.amount))} atrasada — {(e as any).expected_date}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </button>
            ))}
            {upcomingIncome.slice(0, 3).map(e => (
              <button
                key={e.id}
                onClick={() => goToTab("entradas")}
                className="w-full flex items-center justify-between rounded-md border border-blue-500/20 bg-blue-500/5 p-2.5 text-xs text-blue-700 dark:text-blue-400 hover:bg-blue-500/10 transition-colors"
              >
                <span>📅 {fmt(Number(e.amount))} previsto para {(e as any).expected_date}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
