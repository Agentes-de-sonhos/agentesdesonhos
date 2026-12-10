import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePermissions } from "@/hooks/usePermissions";
import { useIncomeActions } from "@/hooks/useIncomeActions";
import { IncomeDetailsDialog } from "./IncomeDetailsDialog";
import { buildUnifiedIncome, incomeInMonth, matchesIncome, pendingInvoice, requiresInvoice, INVOICE_LABELS, invoiceValues, localToday, manualIncomeValues } from "@/lib/unifiedIncome";
import { format } from "date-fns";
import { parseLocalDate } from "@/lib/dateParsing";
import { useFinancialExport } from "@/hooks/useFinancialExport";
import { ExportModal, type ExportFormat } from "@/components/financial/ExportModal";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportFinancialData, prepareEntradasExport, prepareCommissionsExport } from "@/utils/financialExport";
import { ptBR } from "date-fns/locale";
import { Plus, Trash2, CheckCircle2, Clock, AlertTriangle, Loader2, Pencil, MoreHorizontal, Download, ArrowUpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { supabase } from "@/integrations/supabase/client";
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


export function EntradasManager({ viewMonth, viewYear }: { viewMonth?: number; viewYear?: number } = {}) {
  const { incomeEntries: storedEntries, saleProducts, sales, createIncome, updateIncome, deleteIncome, isCreating, isUpdating, financialError } = useFinancial();
  const [params, setParams] = useSearchParams();
  const { can } = usePermissions();
  const canManage = can('financial.income.manage');
  const canViewProduct = can('financial.commissions.view');
  const canManageProduct = can('financial.commissions.manage');
  const mutation = useIncomeActions();
  const [detailId, setDetailId] = useState<string | null>(null);
  const allIncomeEntries = buildUnifiedIncome(storedEntries, saleProducts, sales);
  const allMonths = params.get('meses') === 'todos';
  const incomeEntries = (!viewMonth || !viewYear || allMonths) ? allIncomeEntries : allIncomeEntries.filter(e => incomeInMonth(e, viewMonth, viewYear));
  const invoiceFilter = params.get('nf') || 'all';
  const search = params.get('busca') || '';
  const entryTab = params.get('entrada') || 'todas';
  const setFilter = (key: string, value: string) => setParams(prev => { const next = new URLSearchParams(prev); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  const filteredEntries = incomeEntries.filter(e => matchesIncome(e, search, invoiceFilter));
  const detail = allIncomeEntries.find(e => e.id === detailId);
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

  // Entradas automáticas: a comissão é a fonte de verdade; atualizamos sale_products
  // e o banco sincroniza a entrada. Entradas manuais seguem atualizadas direto.
  const markAsReceived = async (entry: any) => {
    const auto = isAutoIncomeEntry(entry);
    const { error } = auto
      ? await supabase
          .from("sale_products")
          .update({ received_amount: Number(entry.amount), received_date: today } as any)
          .eq("id", entry.sale_product_id)
      : await supabase
          .from("income_entries")
          .update({ status: "received", entry_date: today, received_amount: Number(entry.amount), received_date: today } as any)
          .eq("id", entry.id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      invalidateFinancial();
      toast({ title: "✅ Entrada recebida!", description: "Valor marcado como recebido." });
    }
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

  const getStatusBadge = (entry: any) => {
    const status = getIncomeStatus(entry);
    if (status === "cancelled") {
      return <Badge className="bg-muted text-muted-foreground border-border gap-1">Cancelada</Badge>;
    }
    if (isIncomeOverdue(entry, today)) {
      return <Badge className="bg-destructive/10 text-destructive border-destructive/20 gap-1"><AlertTriangle className="h-3 w-3" />Atrasada</Badge>;
    }
    if (status === "partial") {
      return <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 gap-1"><Clock className="h-3 w-3" />Parcial</Badge>;
    }
    if (status === "pending") {
      return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1"><Clock className="h-3 w-3" />A receber</Badge>;
    }
    return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1"><CheckCircle2 className="h-3 w-3" />Recebida</Badge>;
  };

  const renderEntryList = (entries: typeof incomeEntries, showMarkButton = false) => (
    <div className="space-y-2">
      {entries.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">Nenhuma entrada encontrada</div>
      ) : (
        entries.map((entry) => {
          const status = getIncomeStatus(entry);
          const remaining = getIncomeRemainingAmount(entry);
          const receivedAmount = getIncomeReceivedAmount(entry);
          const auto = isAutoIncomeEntry(entry);
          return (
          <div key={entry.id} className="border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4" data-testid={`income-${entry.id}`}>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium">{entry.sale?.client_name || entry.notes || "Entrada manual"}</span>
                {getStatusBadge(entry)}
                {auto && (
                  <Badge variant="outline" className="text-xs gap-1 border-primary/30 text-primary">⚡ Automática</Badge>
                )}
              </div>
              {entry.product && <p className="text-sm text-muted-foreground mt-1">{entry.product.description || entry.product.service_label || entry.product.product_type} · {entry.product.supplier_name || 'Fornecedor não informado'}</p>}
              <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                <span>{format(parseLocalDate(entry.entry_date), "dd/MM/yyyy", { locale: ptBR })}</span>
                {(entry as any).expected_date && remaining > 0 && (
                  <><span>•</span><span>Previsto: {format(new Date((entry as any).expected_date + "T12:00:00"), "dd/MM/yyyy", { locale: ptBR })}</span></>
                )}
                {status === "partial" && (
                  <><span>•</span><span>Recebido: {formatCurrency(receivedAmount)} • Saldo: {formatCurrency(remaining)}</span></>
                )}
                <span>•</span>
                <span>{PAYMENT_METHODS[entry.payment_method] || entry.payment_method}</span>
                {entry.sale?.destination && (<><span>•</span><span>{entry.sale.destination}</span></>)}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(Number(entry.amount))}</span>
              {requiresInvoice(entry) && canViewProduct && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" disabled={!canManageProduct || mutation.isPending} aria-label={`Status da nota de ${entry.product.description || entry.product.product_type}`}>{INVOICE_LABELS[entry.product.invoice_status || 'a_emitir']}</Button></DropdownMenuTrigger><DropdownMenuContent align="end">
                {Object.entries(INVOICE_LABELS).map(([key,label]) => <DropdownMenuItem key={key} onClick={() => mutation.mutate({ id: entry.product.id, values: invoiceValues(entry.product, key, localToday()) })}>{label}</DropdownMenuItem>)}
              </DropdownMenuContent></DropdownMenu>}
              {auto && entry.product && canViewProduct && <Button size="sm" variant="outline" onClick={() => setDetailId(entry.id)}>Detalhes</Button>}
              {requiresInvoice(entry) && canViewProduct && <Button size="sm" variant="ghost" onClick={() => setDetailId(entry.id)}>Nota fiscal</Button>}
              {showMarkButton && canManage && !auto && remaining > 0 && status !== "cancelled" && (
                <Button variant="outline" size="sm" className="text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10" onClick={() => markAsReceived(entry)}>
                  <CheckCircle2 className="h-4 w-4 mr-1" /> Recebido
                </Button>
              )}
              {!auto && canManage && (
                <>
                  <Button variant="ghost" size="icon" aria-label="Editar entrada" onClick={() => openEdit(entry)}>
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Excluir entrada" onClick={() => requestDelete(entry)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </>
              )}
            </div>
          </div>
          );
        })
      )}
    </div>
  );


  return (
    <div className="space-y-4">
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Já no bolso</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalReceived)}</div><p className="text-xs text-muted-foreground">{allMonths ? "todos os meses" : "no mês selecionado"}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4 text-amber-500" />A caminho</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-amber-600 dark:text-amber-400">{formatCurrency(totalPending)}</div><p className="text-xs text-muted-foreground">{pending.length} pendente{pending.length !== 1 ? "s" : ""}</p></CardContent></Card>
        <Card className={cn(totalOverdue > 0 && "ring-1 ring-destructive/30")}><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" />Atrasadas</CardTitle></CardHeader><CardContent><div className={cn("text-xl font-bold", totalOverdue > 0 ? "text-destructive" : "text-muted-foreground")}>{formatCurrency(totalOverdue)}</div><p className="text-xs text-muted-foreground">{overdue.length} entrada{overdue.length !== 1 ? "s" : ""}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Pendentes de nota fiscal</CardTitle></CardHeader><CardContent><div className="text-xl font-bold">{incomeEntries.filter(pendingInvoice).length}</div><Button size="sm" variant="link" onClick={() => { setFilter('nf', 'pending'); }}>Ver pendências</Button></CardContent></Card>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input className="w-full sm:max-w-xs" aria-label="Buscar entradas" placeholder="Cliente, fornecedor ou descrição" value={search} onChange={e => setFilter('busca', e.target.value)} />
        <Select value={invoiceFilter} onValueChange={v => setFilter('nf', v)}><SelectTrigger className="w-52" aria-label="Filtrar notas fiscais"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="all">Todas as entradas</SelectItem><SelectItem value="required">Serviços com nota fiscal</SelectItem><SelectItem value="pending">Pendentes de NF</SelectItem>
          {Object.entries(INVOICE_LABELS).map(([key,label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
        </SelectContent></Select>
        <Button variant={invoiceFilter === 'pending' ? 'default' : 'outline'} aria-pressed={invoiceFilter === 'pending'} onClick={() => setFilter('nf', invoiceFilter === 'pending' ? 'all' : 'pending')}>Pendentes de NF</Button>
        <Button variant={allMonths ? 'default' : 'outline'} aria-pressed={allMonths} onClick={() => setFilter('meses', allMonths ? '' : 'todos')}>Todos os meses</Button>
      </div>
      <Tabs value={entryTab} onValueChange={v => setFilter('entrada', v)} className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-semibold">Entradas</h3>
            <TabsList>
              <TabsTrigger value="todas">Todas</TabsTrigger>
              <TabsTrigger value="pendentes" className="gap-1">
                A Receber
                {pending.length > 0 && <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">{pending.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="recebidas">Recebidas</TabsTrigger>
              <TabsTrigger value="atrasadas">Atrasadas</TabsTrigger>
            </TabsList>
          </div>
          <div className="flex items-center gap-2">
            <Button disabled={!canManage} onClick={() => { resetForm(); setIsDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" /> Nova Entrada
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mais ações de entradas">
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
        <TabsContent value="todas">{renderEntryList(filteredEntries, true)}</TabsContent>
        <TabsContent value="pendentes">{renderEntryList(pending, true)}</TabsContent>
        <TabsContent value="recebidas">{renderEntryList(received)}</TabsContent>
        <TabsContent value="atrasadas">{renderEntryList(overdue, true)}</TabsContent>
      </Tabs>
      </>)}

      {detail?.product && canViewProduct && <IncomeDetailsDialog key={detail.id} entry={detail} canManage={canManageProduct} onClose={() => setDetailId(null)} />}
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
