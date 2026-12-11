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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FinancialCutoffControl } from "./FinancialCutoffControl";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  dashboardCashSummary, financialCutoffKey, financialDateLabel, financialMonthBounds,
  isValidFinancialCutoff, localFinancialDate,
} from "@/lib/financialClosingPeriod";
import { useFinancial } from "@/hooks/useFinancial";
import { SalesOverviewCards } from "./SalesOverviewCards";
import { summarizeSalesPeriod } from "@/lib/salesPeriodMetrics";
import { cn } from "@/lib/utils";
import {
  getIncomeDueDate,
  getIncomeRemainingAmount,
  isIncomeOverdue,
} from "@/lib/financialMonthSummary";


interface SmartDashboardProps {
  viewMonth: number;
  viewYear: number;
  periodSelector?: ReactNode;
}

export function SmartDashboard({ viewMonth, viewYear, periodSelector }: SmartDashboardProps) {
  const [, setSearchParams] = useSearchParams();
  const { sales, saleProducts, expenseEntries, incomeEntries } = useFinancial();

  const { user } = useAuth();
  const now = new Date();
  const { showExport, setShowExport, agencyName } = useFinancialExport("Dashboard");

  const [exportKind, setExportKind] = useState<"sales" | "data">("data");
  const [exportSession, setExportSession] = useState(0);
  const openExport = (kind: typeof exportKind) => {
    setExportKind(kind);
    setShowExport(true);
    setExportSession(seq => seq + 1);
  };

  const handleExportDashboard = async (p: { start: Date; end: Date }, fmt: ExportFormat) => {
    const matchesOverview = localFinancialDate(p.start) === month.start && localFinancialDate(p.end) === periodEnd;
    const { columns, rows, totals } = exportKind === "sales"
      ? prepareSalesExport(sales, p)
      : prepareDashboardExport(sales, incomeEntries, expenseEntries, saleProducts, p, today, matchesOverview ? month : undefined);
    await exportFinancialData({ tabLabel: exportKind === "sales" ? "Vendas" : "Dashboard", columns, rows, period: p, agencyName, totals }, fmt);
  };

  const fmt = (v: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  const today = localFinancialDate(now);
  const month = financialMonthBounds(viewMonth, viewYear);
  const preferenceKey = financialCutoffKey(viewMonth, viewYear);
  const saved = user?.user_metadata?.[preferenceKey];
  const cutoff = isValidFinancialCutoff(saved, month.start, month.end) && saved !== month.end ? saved : null;
  const periodEnd = cutoff ?? month.end;
  const saveCutoff = async (date: string | null) => {
    if (!user || (date !== null && !isValidFinancialCutoff(date, month.start, month.end))) {
      throw new Error("Período inválido");
    }
    // One metadata field per month avoids replacing preferences from other months/devices.
    // The auth client updates only the logged-in account. No ledger writes.
    const { error } = await supabase.auth.updateUser({ data: { [preferenceKey]: date } });
    if (error) throw error;
  };

  const salesMetrics = useMemo(() => summarizeSalesPeriod(sales, saleProducts, viewMonth, viewYear), [sales, saleProducts, viewMonth, viewYear]);
  const { received: incomeReceived, pending: incomePending, overdue: overdueTotal, totalExpenses,
    expenseCount, forecastResult, actualResult } = useMemo(
    () => dashboardCashSummary(incomeEntries, expenseEntries, month.start, periodEnd, today),
    [incomeEntries, expenseEntries, month.start, periodEnd, today],
  );
  const overdueEntries = incomeEntries.filter(e => isIncomeOverdue(e, today));

  // Alerts
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);
  const in7days = localFinancialDate(nextWeek);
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
      <ExportModal key={exportSession} open={showExport} onOpenChange={setShowExport}
        tabName={exportKind === "sales" ? "vendas" : "dados"} onExport={handleExportDashboard}
        defaultRange={{ start: month.start, end: exportKind === "sales" ? month.end : periodEnd }} />

      {/* ===== RESUMO DO MÊS ===== */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground">Resumo do período</h3>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {financialDateLabel(month.start)} a {financialDateLabel(periodEnd)}
            </p>
          </div>
          {user && <FinancialCutoffControl key={`${user.id}:${preferenceKey}`} start={month.start} end={month.end}
            cutoff={cutoff} onSave={saveCutoff} />}
        </div>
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
            <p className="text-xs text-muted-foreground">Previsto no período</p>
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
              {overdueTotal > 0 ? `${overdueEntries.length} em aberto, de todos os meses` : "Nenhum atraso em aberto"}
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
              {expenseCount ? "Despesas registradas no período" : "Sem despesas cadastradas no período"}
            </p>
          </CardContent>
        </Card>

        <Card className={cn("ring-2 sm:col-span-2 xl:col-span-1", forecastResult >= 0 ? "ring-emerald-500/20" : "ring-destructive/20")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Resultado previsto</CardTitle>
            <div className={cn("p-2 rounded-lg", forecastResult >= 0 ? "bg-emerald-500/10" : "bg-destructive/10")}>
              <PiggyBank className={cn("h-4 w-4", forecastResult >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")} />
            </div>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", forecastResult >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>{fmt(forecastResult)}</div>
            <p className="text-xs text-muted-foreground">Recebido + a receber − despesas</p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Recebido menos despesas: <span className="font-semibold text-foreground">{fmt(actualResult)}</span>
            </p>
          </CardContent>
        </Card>
        </div>
      </div>

      {/* ===== VENDAS DO MÊS ===== */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground mb-3">Vendas do mês · pela data da venda</h3>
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
