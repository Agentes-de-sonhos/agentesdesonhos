import { FinancialSectionHeader } from "./FinancialSectionHeader";
import { useId, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { usePermissions } from "@/hooks/usePermissions";
import { IncomeDetailsDialog, type IncomeDialogFocus } from "./IncomeDetailsDialog";
import { buildUnifiedIncome, incomeInMonth, matchesIncome, pendingInvoice, INVOICE_LABELS, localToday, manualIncomeValues, invoiceDisplayStatus, receiptDisplay, RECEIPT_LABELS, type ReceiptKey } from "@/lib/unifiedIncome";
import { format } from "date-fns";
import { parseLocalDate } from "@/lib/dateParsing";
import { useFinancialExport } from "@/hooks/useFinancialExport";
import { ExportModal, type ExportFormat } from "@/components/financial/ExportModal";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportFinancialData, prepareEntradasExport, prepareCommissionsExport } from "@/utils/financialExport";
import { ptBR } from "date-fns/locale";
import { Plus, Trash2, CheckCircle2, Clock, AlertTriangle, Loader2, Pencil, MoreHorizontal, Download, ArrowUpCircle, FileClock, FileText, MinusCircle, Ban, CircleDashed, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFinancial } from "@/hooks/useFinancial";
import { PAYMENT_METHODS } from "@/types/financial";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  computeMonthIncomeSummary,
  getIncomeStatus,
  getIncomeReceivedAmount,
  getIncomeRemainingAmount,
  isIncomeOverdue,
  isAutoIncomeEntry,
} from "@/lib/financialMonthSummary";


export function EntradasManager({ viewMonth, viewYear, periodSelector }: { viewMonth?: number; viewYear?: number; periodSelector?: ReactNode } = {}) {
  const { incomeEntries: storedEntries, saleProducts, sales, createIncome, updateIncome, deleteIncome, isCreating, isUpdating, financialError } = useFinancial();
  const [params, setParams] = useSearchParams();
  const { can } = usePermissions();
  const canManage = can('financial.income.manage');
  const canViewProduct = can('financial.commissions.view');
  const canManageProduct = can('financial.commissions.manage');
  const [detailView, setDetailView] = useState<{ id: string; focus: IncomeDialogFocus } | null>(null);
  const setDetailId = (id: string | null) => setDetailView(id ? { id, focus: 'all' } : null);
  const allIncomeEntries = buildUnifiedIncome(storedEntries, saleProducts, sales);
  const allMonths = params.get('meses') === 'todos';
  const incomeEntries = (!viewMonth || !viewYear || allMonths) ? allIncomeEntries : allIncomeEntries.filter(e => incomeInMonth(e, viewMonth, viewYear));
  const invoiceFilter = params.get('nf') || 'all';
  const search = params.get('busca') || '';
  const searchId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const entryTab = params.get('entrada') || 'todas';
  const setFilter = (key: string, value: string) => setParams(prev => { const next = new URLSearchParams(prev); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  const filteredEntries = incomeEntries.filter(e => matchesIncome(e, search, invoiceFilter));
  const detail = allIncomeEntries.find(e => e.id === detailView?.id);
  const editDetailSale = detail?.product?.sale_id && canManageProduct ? () => {
    const next = new URLSearchParams(params);
    next.set('tab', 'vendas');
    next.set('sale', detail.product.sale_id);
    next.set('service', detail.product.id);
    next.delete('action');
    setDetailView(null);
    setParams(next);
  } : undefined;
  const [exportKind, setExportKind] = useState<"Entradas" | "Comissões">("Entradas");
  const { showExport, setShowExport, agencyName } = useFinancialExport("Entradas");
  const handleExportEntradas = async (period: { start: Date; end: Date }, fmt: ExportFormat) => {
    const commissions = filteredEntries.filter(e => e.product).map(e => ({ ...e.product, commission_amount: e.amount, client_name: e.sale?.client_name || '—', destination: e.sale?.destination || '', sale_date: e.sale?.sale_date || '', status: e.product.commission_status }));
    const { columns, rows, totals } = exportKind === 'Comissões' ? prepareCommissionsExport(commissions, period) : prepareEntradasExport(filteredEntries as any, sales, period);
    await exportFinancialData({ tabLabel: exportKind, columns, rows, period, agencyName, totals }, fmt);
  };
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    sale_id: "" as string | null,
    amount: 0,
    entry_date: new Date().toISOString().split("T")[0],
    payment_method: "pix",
    notes: "",
    status: "received" as string,
    expected_date: "",
  });

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

  const today = localToday();

  const received = filteredEntries.filter(e => {
    const s = getIncomeStatus(e);
    return s === "received" || s === "partial";
  });
  const pending = filteredEntries.filter(e => {
    const s = getIncomeStatus(e);
    return (s === "pending" || s === "partial") && getIncomeRemainingAmount(e) > 0;
  });
  const overdue = filteredEntries.filter(e => isIncomeOverdue(e, today));

  const summary = computeMonthIncomeSummary(allIncomeEntries, viewMonth || new Date().getMonth() + 1, viewYear || new Date().getFullYear(), today);
  const totalReceived = allMonths ? allIncomeEntries.reduce((sum, e) => sum + getIncomeReceivedAmount(e), 0) : summary.received;
  const totalPending = allMonths ? allIncomeEntries.reduce((sum, e) => sum + getIncomeRemainingAmount(e), 0) : summary.pending;
  const totalOverdue = allIncomeEntries.filter(e => isIncomeOverdue(e, today)).reduce((sum, e) => sum + getIncomeRemainingAmount(e), 0);


  const resetForm = () => {
    setFormData({ sale_id: null, amount: 0, entry_date: new Date().toISOString().split("T")[0], payment_method: "pix", notes: "", status: "received", expected_date: "" });
    setEditingId(null);
  };

  const openEdit = (entry: typeof incomeEntries[0]) => {
    if (isAutoIncomeEntry(entry)) { setDetailId(entry.id); return; }
    setEditingId(entry.id);
    setFormData({
      sale_id: entry.sale_id || null,
      amount: Number(entry.amount),
      entry_date: entry.entry_date,
      payment_method: entry.payment_method,
      notes: entry.notes || "",
      status: getIncomeStatus(entry),
      expected_date: (entry as any).expected_date || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const payload = manualIncomeValues(formData, storedEntries.find(e => e.id === editingId) as any);
      if (editingId) await updateIncome({ id: editingId, ...payload });
      else await createIncome(payload);
      setIsDialogOpen(false); resetForm();
    } catch (error) { toast({ title: "Não foi possível salvar a entrada", description: (error as Error).message, variant: "destructive" }); }
  };

  const invalidateFinancial = () => {
    queryClient.invalidateQueries({ queryKey: ["income_entries"] });
    queryClient.invalidateQueries({ queryKey: ["commissions-receivable"] });
    queryClient.invalidateQueries({ queryKey: ["sale_products"] });
    queryClient.invalidateQueries({ queryKey: ["sales"] });
  };

  const requestDelete = (entry: any) => {
    if (isAutoIncomeEntry(entry)) {
      toast({
        title: "Entrada automática",
        description: "Abra os detalhes para ajustar o recebimento; a venda e seus serviços são preservados.",
      });
      return;
    }
    setDeleteId(entry.id);
  };

  const handleDelete = async () => { if (deleteId) { await deleteIncome(deleteId); setDeleteId(null); } };
  const isSaving = isCreating || isUpdating;

  const COLS = "md:grid-cols-[minmax(0,2fr)_minmax(0,0.65fr)_minmax(0,1.1fr)_minmax(0,1.05fr)_2.25rem]";
  const cellLabel = "md:hidden text-[11px] font-medium uppercase tracking-wide text-muted-foreground";
  const shortDate = (value: string) => format(parseLocalDate(value), "dd/MM/yyyy", { locale: ptBR });
  const RECEIPT_STYLE: Record<ReceiptKey, { icon: typeof Clock; className: string }> = {
    received: { icon: CheckCircle2, className: "text-emerald-600 dark:text-emerald-400" },
    pending: { icon: Clock, className: "text-amber-600 dark:text-amber-400" },
    partial: { icon: CircleDashed, className: "text-blue-600 dark:text-blue-400" },
    overdue: { icon: AlertTriangle, className: "text-destructive" },
    cancelled: { icon: Ban, className: "text-muted-foreground" },
  };
  const INVOICE_STYLE: Record<string, { icon: typeof Clock; className: string }> = {
    a_emitir: { icon: FileClock, className: "text-amber-600 dark:text-amber-400" },
    emitida: { icon: FileText, className: "text-blue-600 dark:text-blue-400" },
    enviada: { icon: CheckCircle2, className: "text-emerald-600 dark:text-emerald-400" },
    dispensada: { icon: MinusCircle, className: "text-muted-foreground" },
  };
  const stop = (action: () => void) => (event: ReactMouseEvent) => { event.stopPropagation(); action(); };

  // Clicar na linha abre a ficha completa; recebimento e nota fiscal só mudam pelo lápis de cada coluna.
  const renderEntryList = (entries: typeof incomeEntries) => (
    <div className="space-y-2">
      {entries.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">Nenhuma entrada encontrada</div>
      ) : (<>
        <div className={cn("hidden md:grid gap-4 px-4 pb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground", COLS)}>
          <span>Cliente e serviço</span><span>Comissão</span><span>Recebimento</span><span>Nota fiscal</span><span className="sr-only">Ações</span>
        </div>
        {entries.map((entry) => {
          const auto = isAutoIncomeEntry(entry);
          const title = entry.sale?.client_name || entry.notes || "Entrada manual";
          const receipt = receiptDisplay(entry, today);
          const ReceiptIcon = RECEIPT_STYLE[receipt.key]?.icon || Clock;
          const invoiceStatus = canViewProduct ? invoiceDisplayStatus(entry) : null;
          const InvoiceIcon = invoiceStatus ? INVOICE_STYLE[invoiceStatus]?.icon || FileText : null;
          const canOpen = auto ? !!entry.product && canViewProduct : canManage;
          const open = () => { if (auto) setDetailView({ id: entry.id, focus: 'all' }); else openEdit(entry); };
          const serviceName = entry.product ? entry.product.description || entry.product.service_label || entry.product.product_type : title;
          return (
          <div key={entry.id} data-testid={`income-${entry.id}`} onClick={canOpen ? open : undefined}
            className={cn("grid gap-3 md:gap-4 md:items-center rounded-xl border bg-card p-4 transition-colors", COLS, canOpen && "cursor-pointer hover:bg-muted/40")}>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {canOpen
                  ? <button type="button" className="font-medium text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded" aria-label={`Abrir detalhes de ${serviceName}`} onClick={stop(open)}>{title}</button>
                  : <span className="font-medium">{title}</span>}
                {!auto && <Badge variant="outline" className="text-xs">Manual</Badge>}
              </div>
              {entry.product && <p className="text-sm text-muted-foreground mt-1 break-words">{serviceName} · {entry.product.supplier_name || 'Fornecedor não informado'}</p>}
              <p className="text-sm text-muted-foreground mt-1">
                {PAYMENT_METHODS[entry.payment_method] || entry.payment_method}{entry.sale?.destination ? ` • ${entry.sale.destination}` : ''}
              </p>
            </div>

            <div>
              <p className={cellLabel}>Comissão</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(Number(entry.amount))}</p>
            </div>

            <div className="min-w-0">
              <div className="min-w-0">
                <p className={cellLabel}>Recebimento</p>
                <div className="flex items-center gap-1">
                <p className={cn("flex items-center gap-1.5 text-sm font-medium", RECEIPT_STYLE[receipt.key]?.className)}><ReceiptIcon className="h-4 w-4 shrink-0" />{RECEIPT_LABELS[receipt.key] || receipt.key}</p>
                {canOpen && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Editar recebimento de ${serviceName}`}
                  onClick={stop(() => { if (auto) setDetailView({ id: entry.id, focus: 'receipt' }); else openEdit(entry); })}>
                  <Pencil className="h-4 w-4 text-muted-foreground" />
                </Button>}
                </div>
                {receipt.date && <p className="text-xs text-muted-foreground mt-0.5">{receipt.dateLabel} {shortDate(receipt.date)}</p>}
                {receipt.balance !== null && <p className="text-xs text-muted-foreground mt-0.5">Saldo pendente: <span className="font-medium text-foreground">{formatCurrency(receipt.balance)}</span></p>}
              </div>
            </div>

            <div className="min-w-0">
              <div className="min-w-0">
                <p className={cellLabel}>Nota fiscal</p>
                {invoiceStatus && InvoiceIcon ? <>
                  <div className="flex items-center gap-1">
                  <p className={cn("flex items-center gap-1.5 text-sm font-medium", INVOICE_STYLE[invoiceStatus]?.className)}><InvoiceIcon className="h-4 w-4 shrink-0" />{INVOICE_LABELS[invoiceStatus] || invoiceStatus}</p>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Editar nota fiscal de ${serviceName}`}
                    onClick={stop(() => setDetailView({ id: entry.id, focus: 'invoice' }))}>
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  </div>
                  {entry.product.requires_invoice && entry.product.invoice_number && <p className="text-xs text-muted-foreground mt-0.5">Nº {entry.product.invoice_number}</p>}
                </> : <p className="text-sm text-muted-foreground">Não se aplica</p>}
              </div>
            </div>

            <div className="flex md:justify-end">
              {!auto && canManage && <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Excluir entrada" onClick={stop(() => requestDelete(entry))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>}
            </div>
          </div>
          );
        })}
      </>)}
    </div>
  );


  return (
    <div className="space-y-4">
      {!financialError && allIncomeEntries.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Já no bolso</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalReceived)}</div><p className="text-xs text-muted-foreground">{allMonths ? "todos os meses" : "no mês selecionado"}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4 text-amber-500" />A caminho</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-amber-600 dark:text-amber-400">{formatCurrency(totalPending)}</div><p className="text-xs text-muted-foreground">{pending.length} pendente{pending.length !== 1 ? "s" : ""}</p></CardContent></Card>
          <Card className={cn(totalOverdue > 0 && "ring-1 ring-destructive/30")}><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" />Atrasadas</CardTitle></CardHeader><CardContent><div className={cn("text-xl font-bold", totalOverdue > 0 ? "text-destructive" : "text-muted-foreground")}>{formatCurrency(totalOverdue)}</div><p className="text-xs text-muted-foreground">{overdue.length} entrada{overdue.length !== 1 ? "s" : ""}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Pendentes de nota fiscal</CardTitle></CardHeader><CardContent><div className="text-xl font-bold">{incomeEntries.filter(pendingInvoice).length}</div><Button size="sm" variant="link" onClick={() => { setFilter('nf', 'pending'); }}>Ver pendências</Button></CardContent></Card>
        </div>
      )}
      <FinancialSectionHeader title="Entradas" periodSelector={periodSelector} />
      {financialError ? <div role="alert" className="rounded-xl border p-6">Não foi possível carregar as entradas. <Button variant="outline" onClick={() => invalidateFinancial()}>Tentar novamente</Button></div> : allIncomeEntries.length === 0 ? (
        <div className="border border-dashed rounded-lg p-10 text-center space-y-3">
          <ArrowUpCircle className="h-8 w-8 mx-auto text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Você ainda não possui entradas cadastradas.</p>
            <p className="text-xs text-muted-foreground">
              Registre entradas para acompanhar os valores recebidos pela agência.
            </p>
          </div>
          <Button disabled={!canManage} onClick={() => { resetForm(); setIsDialogOpen(true); }} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Nova Entrada
          </Button>
        </div>
      ) : (<>
      <Tabs value={entryTab} onValueChange={v => setFilter('entrada', v)} className="space-y-3">
        <div role="group" aria-label="Filtros e ações de entradas" className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 p-0.5">
          <TabsList aria-label="Status do recebimento" className="grid h-auto w-full min-w-0 grid-cols-2 sm:inline-flex sm:w-auto [&>button]:min-w-0 [&>button]:px-2">
            <TabsTrigger value="todas">Todas</TabsTrigger>
            <TabsTrigger value="pendentes" className="gap-1">
              A Receber
              {pending.length > 0 && <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">{pending.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="recebidas">Recebidas</TabsTrigger>
            <TabsTrigger value="atrasadas">Atrasadas</TabsTrigger>
          </TabsList>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant={search.trim() ? "default" : "outline"}
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label={search.trim() ? "Buscar entradas (busca ativa)" : "Buscar entradas"}
                title={search.trim() ? "Busca ativa" : "Buscar entradas"}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" collisionPadding={12} className="w-[min(22rem,calc(100vw-1.5rem))] space-y-2 p-3" aria-labelledby={searchId + "-label"}>
              <Label id={searchId + "-label"} htmlFor={searchId}>Buscar entradas</Label>
              <div className="relative">
                <Input
                  id={searchId}
                  ref={searchInput}
                  type="text"
                  className="h-9 pr-10"
                  placeholder="Cliente, fornecedor ou descrição"
                  value={search}
                  onChange={event => setFilter('busca', event.target.value)}
                />
                {search && <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-9 w-9"
                  aria-label="Limpar busca"
                  onClick={() => {
                    setFilter('busca', '');
                    searchInput.current?.focus();
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>}
              </div>
            </PopoverContent>
          </Popover>
          <Select value={invoiceFilter} onValueChange={v => setFilter('nf', v)}><SelectTrigger className="h-9 w-44 shrink-0 px-2.5" aria-label="Filtrar notas fiscais"><SelectValue /></SelectTrigger><SelectContent className="min-w-[12rem]">
            <SelectItem value="all">Todas as notas fiscais</SelectItem><SelectItem value="required">Serviços com nota fiscal</SelectItem><SelectItem value="pending">Pendentes de NF</SelectItem>
            {Object.entries(INVOICE_LABELS).map(([key,label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
          </SelectContent></Select>
          <Button size="sm" className="shrink-0" variant={invoiceFilter === 'pending' ? 'default' : 'outline'} aria-pressed={invoiceFilter === 'pending'} onClick={() => setFilter('nf', invoiceFilter === 'pending' ? 'all' : 'pending')}>Pendentes de NF</Button>
          <Button size="sm" className="shrink-0" variant={allMonths ? 'default' : 'outline'} aria-pressed={allMonths} onClick={() => setFilter('meses', allMonths ? '' : 'todos')}>Todos os meses</Button>
          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            <Button size="sm" disabled={!canManage} onClick={() => { resetForm(); setIsDialogOpen(true); }}>
              <Plus className="h-4 w-4" /> Nova Entrada
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Mais ações de entradas">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => { setExportKind("Entradas"); setShowExport(true); }}>
                  <Download className="h-4 w-4 mr-2" /> Exportar entradas
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setExportKind("Comissões"); setShowExport(true); }}>Exportar detalhes de comissões</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <TabsContent value="todas">{renderEntryList(filteredEntries)}</TabsContent>
        <TabsContent value="pendentes">{renderEntryList(pending)}</TabsContent>
        <TabsContent value="recebidas">{renderEntryList(received)}</TabsContent>
        <TabsContent value="atrasadas">{renderEntryList(overdue)}</TabsContent>
      </Tabs>
      </>)}

      {detail?.product && canViewProduct && <IncomeDetailsDialog key={`${detail.id}:${detailView?.focus}`} entry={detail} focus={detailView?.focus} canManage={canManageProduct} onEditSale={editDetailSale} onClose={() => setDetailView(null)} />}
      <ExportModal open={showExport} onOpenChange={setShowExport} tabName={exportKind} onExport={handleExportEntradas} />

      <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Entrada" : "Nova Entrada"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="received">💰 Já recebi</SelectItem>
                  <SelectItem value="pending">⏳ Vou receber</SelectItem>
                  {formData.status === 'partial' && <SelectItem value="partial" disabled>Recebimento parcial (mantido)</SelectItem>}
                  {formData.status === 'cancelled' && <SelectItem value="cancelled" disabled>Cancelada (mantida)</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            {sales.length > 0 && (
              <div className="space-y-2">
                <Label>Venda vinculada (opcional)</Label>
                <Select value={formData.sale_id || "none"} onValueChange={(v) => setFormData({ ...formData, sale_id: v === "none" ? null : v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione uma venda" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem vínculo</SelectItem>
                    {sales.map((sale) => (<SelectItem key={sale.id} value={sale.id}>{sale.client_name} - {sale.destination} ({formatCurrency(Number(sale.sale_amount))})</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Valor</Label>
                <Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })} placeholder="0,00" />
              </div>
              <div className="space-y-2">
                <Label>{formData.status === "pending" ? "Data prevista" : "Data"}</Label>
                <Input type="date" value={formData.status === "pending" ? formData.expected_date || formData.entry_date : formData.entry_date}
                  onChange={(e) => {
                    if (formData.status === "pending") setFormData({ ...formData, expected_date: e.target.value });
                    else setFormData({ ...formData, entry_date: e.target.value });
                  }} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Forma de pagamento</Label>
              <Select value={formData.payment_method} onValueChange={(v) => setFormData({ ...formData, payment_method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(PAYMENT_METHODS).map(([key, label]) => (<SelectItem key={key} value={key}>{label}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="manual-notes">Descrição / Observações</Label>
              <Textarea id="manual-notes" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="De onde vem esse dinheiro?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={!canManage || isSaving || formData.amount <= 0}>
              {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingId ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir entrada?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
