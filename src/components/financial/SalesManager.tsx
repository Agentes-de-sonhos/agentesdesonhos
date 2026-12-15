import type { PendingCRMService } from "@/types/financial";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useState, useMemo, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { FinancialSectionHeader } from "./FinancialSectionHeader";
import { useSearchParams } from "react-router-dom";
import { format, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, MapPin, User, Download, Loader2, ChevronDown, ChevronRight, Package, Pencil, FileText, FileSignature, Users, ShoppingBag, MoreHorizontal, Search, Sparkles } from "lucide-react";
import { SaleContractDialog } from "@/components/financial/contracts/SaleContractDialog";
import { useFinancialExport } from "@/hooks/useFinancialExport";
import { ExportModal, type ExportFormat } from "@/components/financial/ExportModal";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportFinancialData, prepareSalesExport } from "@/utils/financialExport";
import { SupplierSelector } from "@/components/financial/SupplierSelector";
import { useAgencySupplierTerms } from "@/hooks/useAgencySupplierTerms";
import { ServiceSelect } from "@/components/financial/commission/ServiceSelect";
import { SaleCommissionFields, useCommissionSuggestion } from "@/components/financial/commission/SaleCommissionFields";
import { finalizeProductCommission, kindFromStored, legacyServiceKey, validateSaleCommission } from "@/lib/supplierCommissionRules";
import { SaleAiImportDialog } from "./import/SaleAiImportDialog";
import { saleDraftPayload, type ImportedSaleDraft } from "@/lib/saleAiImport";
import { saveSaleAiProduct } from "@/lib/saveSaleAiProduct";
import { NewSaleWizard } from "@/components/financial/NewSaleWizard";
import { SaleFormDialog } from "@/components/financial/SaleFormDialog";
import { parseLocalDate } from "@/lib/dateParsing";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useFinancial, useClosedOpportunities } from "@/hooks/useFinancial";
import { useRecordDeepLink } from "@/hooks/useRecordDeepLink";
import { mergeDirectRecord, shouldDropDirectRecord, directRecordAfterUpdate, directRecordAfterDelete } from "@/lib/deepLinkRecords";
import { useSellers } from "@/hooks/useSellers";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import type { Sale, SaleFormData, SaleProductFormData, ProductType } from "@/types/financial";
import { PRODUCT_TYPES } from "@/types/financial";
import { isInMonth } from "@/utils/monthFilter";
import { SalesOverviewCards } from "./SalesOverviewCards";
import { saleMatchesClient, saleProductCommission, summarizeSalesPeriod } from "@/lib/salesPeriodMetrics";
import { saleFinancialGap, SALE_GAP_MESSAGE } from "@/lib/saleFinancialStatus";
import { toast } from "sonner";

const PRODUCT_STEPS = ["Dados do produto", "Comissão", "Recebimento", "Nota fiscal"] as const;
const isInvoicePaymentRule = (rule: string) => rule === "after_invoice_issued" || rule === "after_invoice_sent";

export function SalesManager({ viewMonth, viewYear, onMonthChange, periodSelector }: { viewMonth?: number; viewYear?: number; onMonthChange?: (month: number, year: number) => void; periodSelector?: ReactNode } = {}) {
  const { sales: allSales, saleProducts, isLoading: salesLoading, isFetching: salesFetching, createSale, updateSale, deleteSale, createSaleProduct, updateSaleProduct, deleteSaleProduct, isCreating, isUpdating } = useFinancial();
  // Venda aberta por link direto "?sale=<id>": fica visível mesmo fora do limite
  // da lista, sem duplicar e SOMENTE no mês a que pertence (ou sem filtro).
  const [directSale, setDirectSale] = useState<Sale | null>(null);
  const sales = useMemo(() => {
    const base = (!viewMonth || !viewYear)
      ? allSales
      : allSales.filter(s => isInMonth(s.sale_date, viewMonth, viewYear));
    return mergeDirectRecord(base, directSale, (s) =>
      !viewMonth || !viewYear || isInMonth(s.sale_date, viewMonth, viewYear));
  }, [allSales, viewMonth, viewYear, directSale]);
  // A cópia direta é descartada quando a lista passa a trazer a venda (autoridade
  // do cache) — evita manter um registro obsoleto depois de editar ou excluir.
  useEffect(() => {
    if (shouldDropDirectRecord(directSale, allSales)) setDirectSale(null);
  }, [directSale, allSales]);
  const [clientSearch, setClientSearch] = useState("");
  const visibleSales = useMemo(() => sales.filter(sale => saleMatchesClient(sale.client_name, clientSearch)), [sales, clientSearch]);
  const salesMetrics = useMemo(() => summarizeSalesPeriod(allSales, saleProducts, viewMonth, viewYear), [allSales, saleProducts, viewMonth, viewYear]);
  const { closedOpportunities } = useClosedOpportunities();
  const { sellers } = useSellers();
  const { user } = useAuth();
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const { data: termsData } = useAgencySupplierTerms();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [aiSaleId, setAiSaleId] = useState<string | null>(null);
  const aiSavedProducts = useRef(new Set<string>());
  const canImportAi = can("financial.access") && can("sales.edit") && can("ai.use");
  const [expandedSales, setExpandedSales] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [contractSale, setContractSale] = useState<Sale | null>(null);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productStep, setProductStep] = useState(0);
  const defaultProductForm: SaleProductFormData = {
    product_type: "aereo", description: "", sale_price: 0,
    cost_price: 0, non_commissionable_taxes: 0, commission_type: "percentage", commission_value: 0,
    service_key: null, service_label: null, commission_kind: null, commission_rule_source: null,
    payment_rule: "after_sale", payment_days: 30, requires_invoice: false,
    supplier_name: "", operator_id: null,
  };
  const [pendingCRMService, setPendingCRMService] = useState<PendingCRMService | null>(null);
  const [productFormData, setProductFormData] = useState<SaleProductFormData>(defaultProductForm);

  // Auto-open wizard when action=new. Depends on the primitive value so the
  // effect cannot re-run on every searchParams object identity change.
  const actionParam = searchParams.get("action");
  useEffect(() => {
    if (actionParam === "new") {
      setIsWizardOpen(true);
      setSearchParams({ tab: "vendas" }, { replace: true });
    }
  }, [actionParam, setSearchParams]);

  // Link direto "?sale=<id>" (vindo da confirmação de venda no processo de
  // reserva): abre a venda exata. A lista carregada é limitada e pode estar
  // velha, então quando o ID não está nela buscamos direto no servidor.
  const saleParam = searchParams.get("sale");
  const serviceParam = searchParams.get("service");
  useRecordDeepLink<Sale>({
    param: saleParam,
    listReady: !salesLoading && !salesFetching,
    list: allSales,
    fetchById: async (id) => {
      const { data, error } = await (supabase as any)
        .from("sales")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      return { data: (data as Sale | null) ?? null, error };
    },
    onOpen: (sale, fromList) => {
      // A venda buscada direto entra na coleção renderizada (sem duplicar),
      // mesmo fora do mês exibido ou do limite da lista.
      if (!fromList) {
        setDirectSale(sale);
        queryClient.invalidateQueries({ queryKey: ["sales"] });
      }
      setExpandedSales((prev) => new Set(prev).add(sale.id));
      if (serviceParam) {
        const product = can('financial.commissions.manage')
          ? saleProducts.find(p => p.id === serviceParam && p.sale_id === sale.id)
          : undefined;
        if (product) openEditProduct(product);
        else toast.error('Não foi possível editar o serviço desta venda.');
      }
      if (sale.sale_date) {
        const d = parseLocalDate(sale.sale_date);
        if (d) onMonthChange?.(d.getMonth() + 1, d.getFullYear());
      }
    },
    onClear: () => setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('sale');
      next.delete('service');
      return next;
    }, { replace: true }),
    messages: {
      transient: "Não conseguimos abrir esta venda agora.",
      exhausted: "Não conseguimos abrir esta venda depois de várias tentativas. Tente novamente mais tarde.",
      missing: "Não encontramos esta venda na sua conta. Ela pode ter sido removida ou pertencer a outra conta.",
    },
  });



  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

  const setSaleExpanded = (saleId: string, open: boolean) => {
    setExpandedSales(previous => {
      const next = new Set(previous);
      if (open) next.add(saleId);
      else next.delete(saleId);
      return next;
    });
  };

  const getProductsForSale = (saleId: string) => saleProducts.filter(p => p.sale_id === saleId);

  const resetProductForm = () => {
    setPendingCRMService(null);
    setProductStep(0);
    setProductFormData({ ...defaultProductForm });
    setEditingProductId(null);
  };

  // Sync seller commission expense
  const syncSellerExpense = async (saleId: string, saleData: SaleFormData, selId: string, selComm: number) => {
    if (!user || !selId || selComm <= 0 || !saleData.sale_amount) return;
    const seller = sellers.find(s => s.id === selId);
    if (!seller) return;
    const commissionAmount = Number(saleData.sale_amount) * selComm / 100;
    if (commissionAmount <= 0) return;

    // Remove existing seller expense for this sale
    await supabase.from("expense_entries").delete().eq("sale_id", saleId).eq("category", "comissao").eq("user_id", user.id);

    // Create new expense with sale_id
    await supabase.from("expense_entries").insert({
      user_id: user.id,
      description: `Comissão - ${seller.name}`,
      category: "comissao",
      amount: commissionAmount,
      entry_date: saleData.sale_date,
      notes: `Comissão de ${selComm}% sobre venda de ${saleData.client_name}`,
      sale_id: saleId,
    });

    queryClient.invalidateQueries({ queryKey: ["expense_entries"] });
  };

  const handleSubmit = async (
    formData: SaleFormData,
    sellerId: string,
    sellerCommission: number,
  ) => {
    if (editingSaleId) {
      /* A cópia aberta por link direto só é trocada DEPOIS do sucesso: se a
         gravação falhar, a venda continua visível como estava. */
      const updated = await updateSale({ id: editingSaleId, ...formData, seller_id: sellerId || null, seller_commission_percent: sellerId ? sellerCommission : null } as any);
      setDirectSale((prev) => directRecordAfterUpdate(prev, editingSaleId, updated as Partial<Sale> | null));
      if (sellerId) {
        await syncSellerExpense(editingSaleId, formData, sellerId, sellerCommission);
      } else {
        // Remove seller expense if seller was cleared
        if (user) {
          await supabase.from("expense_entries").delete().eq("sale_id", editingSaleId).eq("category", "comissao").eq("user_id", user.id);
          queryClient.invalidateQueries({ queryKey: ["expense_entries"] });
        }
      }
    } else {
      const result = await createSale({ ...formData, seller_id: sellerId || undefined, seller_commission_percent: sellerId ? sellerCommission : undefined } as any);
      if (result && sellerId) {
        await syncSellerExpense(result.id, formData, sellerId, sellerCommission);
      }
    }
    setIsDialogOpen(false);
    setEditingSaleId(null);
  };

  const handleProductSubmit = async () => {
    if ((!selectedSaleId && !editingProductId) || isSaving) return;
    if ((editingProductId || pendingCRMService) && productFormData.sale_price <= 0) {
      setProductStep(0);
      toast.error("Informe o preço de venda do produto.");
      return;
    }
    if (editingProductId && productFormData.requires_invoice
      && productFormData.invoice_issued_date && productFormData.invoice_sent_date
      && productFormData.invoice_sent_date < productFormData.invoice_issued_date) {
      toast.error("A data de envio da nota não pode ser anterior à emissão.");
      return;
    }
    let payload: SaleProductFormData;
    try {
      payload = finalizeProductCommission(productFormData as any) as SaleProductFormData;
    } catch {
      if (editingProductId) setProductStep(1);
      return; // mensagem de validação exibida na etapa de comissão
    }
    if (editingProductId && !payload.requires_invoice) {
      // Hidden invoice fields are not saved over fiscal history when a note is waived.
      delete payload.invoice_number;
      delete payload.invoice_issued_date;
      delete payload.invoice_sent_date;
      payload.invoice_status = "dispensada";
      if (switchWaivedPaymentToManual) payload.payment_rule = "manual";
    }
    try {
      if (editingProductId) {
        await updateSaleProduct({ id: editingProductId, ...payload });
      } else {
        await createSaleProduct({
          saleId: selectedSaleId!, ...payload,
          ...(pendingCRMService ? { source_kind: pendingCRMService.kind, source_service_id: pendingCRMService.id,
            source_provenance: { origin: "crm_close", resolution: "price_review" } } : {}),
        });
      }
    } catch {
      return; // A mutação já informa o erro; mantenha o formulário e os dados.
    }
    setIsProductDialogOpen(false);
    resetProductForm();
    setSelectedSaleId(null);
  };

  const openEditSale = (sale: Sale) => {
    setEditingSaleId(sale.id);
    setIsDialogOpen(true);
  };

  const openEditProduct = (product: typeof saleProducts[0]) => {
    setProductStep(0);
    setEditingProductId(product.id);
    setProductFormData({
      product_type: product.product_type, description: product.description || "",
      sale_price: Number(product.sale_price), cost_price: Number(product.cost_price),
      non_commissionable_taxes: Number((product as any).non_commissionable_taxes) || 0,
      commission_type: product.commission_type, commission_value: Number(product.commission_value),
      // Abre os valores gravados (snapshot) sem reaplicar regras do fornecedor.
      service_key: (product as any).service_key || legacyServiceKey(product.product_type),
      service_label: (product as any).service_label || null,
      commission_kind: kindFromStored(product as any),
      commission_rule_source: (product as any).commission_rule_source || null,
      supplier_name: (product as any).supplier_name || "",
      operator_id: (product as any).operator_id || null,
      payment_rule: (product as any).payment_rule || "after_sale",
      payment_days: (product as any).payment_days ?? 30,
      expected_date: (product as any).expected_date || "",
      requires_invoice: (product as any).requires_invoice || false,
      invoice_status: (product as any).invoice_status || "a_emitir",
      invoice_number: (product as any).invoice_number || "",
      invoice_issued_date: (product as any).invoice_issued_date || "",
      invoice_sent_date: (product as any).invoice_sent_date || "",
    });
    setIsProductDialogOpen(true);
  };

  const openAddProduct = (saleId: string, pending?: PendingCRMService) => {
    resetProductForm();
    if (pending) {
      setPendingCRMService(pending);
      setProductFormData({ ...defaultProductForm, product_type: pending.product_type,
        description: pending.description, supplier_name: pending.supplier_name || "", operator_id: pending.operator_id || null });
    }
    setSelectedSaleId(saleId);
    setIsProductDialogOpen(true);
  };

  const importProductsToSale = async (items: ImportedSaleDraft[]) => {
    if (!aiSaleId || !canImportAi) throw new Error("Você não pode importar para esta venda.");
    // Keep successful IDs on a partial failure, so retrying saves only what is missing.
    for (const item of items) {
      if (aiSavedProducts.current.has(item._tempId)) continue;
      try {
        await saveSaleAiProduct(createSaleProduct, aiSaleId, item._tempId, saleDraftPayload(item));
        aiSavedProducts.current.add(item._tempId);
      } catch {
        const saved = items.filter(d => aiSavedProducts.current.has(d._tempId)).length;
        throw new Error(saved ? `${saved} de ${items.length} serviço(s) já foram salvos. Tente novamente para salvar os restantes sem duplicar.` : "Nenhum serviço deste lote foi salvo. Confira a conexão e tente novamente.");
      }
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    // A cópia direta só sai de cena depois da exclusão concluir com sucesso.
    await deleteSale(deleteId);
    setDirectSale((prev) => directRecordAfterDelete(prev, deleteId));
    setDeleteId(null);
  };
  const handleDeleteProduct = async () => { if (deleteProductId) { await deleteSaleProduct(deleteProductId); setDeleteProductId(null); } };

  const importedOpportunityIds = sales.map(s => s.opportunity_id).filter(Boolean);
  const availableOpportunities = closedOpportunities.filter(o => !importedOpportunityIds.includes(o.id));
  const isSaving = isCreating || isUpdating;
  const taxes = Number(productFormData.non_commissionable_taxes) || 0;
  const commissionBase = (Number(productFormData.sale_price) || 0) - taxes;
  const estimatedCommission = productFormData.commission_type === "percentage"
    ? commissionBase * (Number(productFormData.commission_value) || 0) / 100
    : Number(productFormData.commission_value) || 0;

  const patchProduct = (p: Partial<SaleProductFormData>) => setProductFormData((prev) => ({ ...prev, ...p }));
  const { dialog: commissionConfirmDialog } = useCommissionSuggestion(
    productFormData, patchProduct, `${isProductDialogOpen}-${editingProductId ?? "new"}-${selectedSaleId ?? ""}`,
  );
  const productCommissionError = validateSaleCommission(
    productFormData.commission_kind, productFormData.commission_value,
    Number(productFormData.sale_price) || 0, Number(productFormData.non_commissionable_taxes) || 0,
  );

  const originalProduct = (editingProductId ? saleProducts.find(p => p.id === editingProductId) : undefined) as
    | (typeof saleProducts[number] & { requires_invoice?: boolean | null; payment_rule?: string | null })
    | undefined;
  const switchWaivedPaymentToManual = !!originalProduct && !productFormData.requires_invoice
    && isInvoicePaymentRule(productFormData.payment_rule)
    && (originalProduct.requires_invoice || productFormData.payment_rule !== originalProduct.payment_rule);

  // Auto-calculate expected_date based on payment_rule
  const currentSaleForProduct = useMemo(() => {
    if (editingProductId) {
      const product = saleProducts.find(p => p.id === editingProductId);
      return product ? sales.find(s => s.id === product.sale_id) : null;
    }
    return selectedSaleId ? sales.find(s => s.id === selectedSaleId) : null;
  }, [editingProductId, selectedSaleId, sales, saleProducts]);

  useEffect(() => {
    if (productFormData.payment_rule === "manual" || switchWaivedPaymentToManual) return;

    let baseDate: string | null = null;
    const rule = productFormData.payment_rule;

    if (rule === "after_sale" && currentSaleForProduct?.sale_date) {
      baseDate = currentSaleForProduct.sale_date;
    } else if (rule === "after_travel" && currentSaleForProduct) {
      baseDate = (currentSaleForProduct as any).end_date || currentSaleForProduct.sale_date;
    } else if (rule === "after_invoice_issued" && productFormData.invoice_issued_date) {
      baseDate = productFormData.invoice_issued_date;
    } else if (rule === "after_invoice_sent" && productFormData.invoice_sent_date) {
      baseDate = productFormData.invoice_sent_date;
    }

    if (baseDate) {
      const [y, m, d] = baseDate.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      const expected = addDays(date, Number(productFormData.payment_days) || 0);
      const formatted = format(expected, "yyyy-MM-dd");
      if (formatted !== productFormData.expected_date) {
        setProductFormData(prev => ({ ...prev, expected_date: formatted }));
      }
    }
  }, [
    productFormData.payment_rule,
    switchWaivedPaymentToManual,
    productFormData.payment_days,
    productFormData.invoice_issued_date,
    productFormData.invoice_sent_date,
    currentSaleForProduct,
  ]);

  const renderSectionHeader = (step: number, title: string, description: string) => (
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {step}
        </span>
        <div>
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
    </div>
  );

  const { showExport, setShowExport, agencyName } = useFinancialExport("Vendas");
  const handleExportSales = async (period: { start: Date; end: Date }, fmt: ExportFormat) => {
    const { columns, rows, totals } = prepareSalesExport(sales, period);
    await exportFinancialData({ tabLabel: "Vendas", columns, rows, period, agencyName, totals }, fmt);
  };

  const productReceiptFields = <>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="sale-payment-rule">Regra de recebimento</Label>
        <Select value={productFormData.payment_rule} onValueChange={(v) => setProductFormData({ ...productFormData, payment_rule: v })}>
          <SelectTrigger id="sale-payment-rule"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="after_sale">Após a venda</SelectItem>
            <SelectItem value="after_travel">Após a viagem</SelectItem>
            <SelectItem value="after_invoice_issued">Após emissão da NF</SelectItem>
            <SelectItem value="after_invoice_sent">Após envio da NF</SelectItem>
            <SelectItem value="manual">Data manual</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="sale-payment-days">Prazo em dias</Label>
        <Input id="sale-payment-days" type="number" value={productFormData.payment_days} onChange={(e) => setProductFormData({ ...productFormData, payment_days: Number(e.target.value) })} placeholder="30" />
      </div>
    </div>
    <div className="space-y-2">
      <Label htmlFor="sale-expected-date">Data prevista de recebimento</Label>
      <Input id="sale-expected-date" type="date" value={productFormData.expected_date || ""} onChange={(e) => setProductFormData({ ...productFormData, expected_date: e.target.value })} />
      <p className="text-xs text-muted-foreground">Calculada automaticamente ou informe manualmente</p>
    </div>
  </>;

  const productInvoiceFields = (
    <div className="space-y-4 rounded-lg border border-dashed border-border bg-muted/30 p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <FileText className="h-4 w-4" /> Dados da Nota Fiscal
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sale-invoice-status">Status da Nota</Label>
          <Select value={productFormData.invoice_status || "a_emitir"} onValueChange={(v) => setProductFormData({ ...productFormData, invoice_status: v })}>
            <SelectTrigger id="sale-invoice-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="a_emitir">A emitir</SelectItem>
              <SelectItem value="emitida">Emitida</SelectItem>
              <SelectItem value="enviada">Enviada</SelectItem>
              {productFormData.invoice_status === "dispensada" && <SelectItem value="dispensada">Dispensada</SelectItem>}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sale-invoice-number">Número da Nota</Label>
          <Input id="sale-invoice-number" value={productFormData.invoice_number || ""} onChange={(e) => setProductFormData({ ...productFormData, invoice_number: e.target.value })} placeholder="Nº da NF" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sale-invoice-issued">Data de Emissão</Label>
          <Input id="sale-invoice-issued" type="date" value={productFormData.invoice_issued_date || ""} onChange={(e) => setProductFormData({ ...productFormData, invoice_issued_date: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sale-invoice-sent">Data de Envio</Label>
          <Input id="sale-invoice-sent" type="date" value={productFormData.invoice_sent_date || ""} onChange={(e) => setProductFormData({ ...productFormData, invoice_sent_date: e.target.value })} />
        </div>
      </div>
    </div>
  );

  const actions = allSales.length > 0 ? (
    <div className="flex items-center gap-1.5">
      <TooltipProvider delayDuration={80}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button className="h-10 min-w-10 gap-2 rounded-xl px-2.5 font-semibold shadow-md transition-all hover:-translate-y-0.5 2xl:px-4" onClick={() => setIsWizardOpen(true)} aria-label="Nova Venda">
              <Plus className="h-5 w-5" /> <span className="hidden lg:inline">Nova Venda</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="lg:hidden font-medium">Nova Venda</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" aria-label="Mais ações">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setShowExport(true)}>
            <Download className="h-4 w-4 mr-2" /> Exportar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ) : undefined;

  return (
    <div className="space-y-4">
      <ExportModal open={showExport} onOpenChange={setShowExport} tabName="Vendas" onExport={handleExportSales} />

      <NewSaleWizard
        open={isWizardOpen}
        onOpenChange={setIsWizardOpen}
        onCreated={(id) => setExpandedSales((prev) => new Set(prev).add(id))}
      />

      <section aria-label="Indicadores de vendas"><SalesOverviewCards {...salesMetrics} /></section>

      <section className="space-y-2" aria-labelledby="finance-sales-heading">
        <FinancialSectionHeader title="Vendas" id="finance-sales-heading" periodSelector={periodSelector} actions={actions}>
          <div className="relative w-full min-w-0 sm:w-64">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" className="h-10 pl-9" aria-label="Buscar pelo nome do cliente" placeholder="Buscar pelo nome do cliente"
              value={clientSearch} onChange={event => setClientSearch(event.target.value)} />
          </div>
        </FinancialSectionHeader>
        <p className="pt-1 text-sm text-muted-foreground">Clique em uma venda para ver ou adicionar serviços.</p>
        <div className="space-y-2">
        {sales.length === 0 ? (
          <div className="border border-dashed rounded-lg p-10 text-center space-y-3">
            <ShoppingBag className="h-8 w-8 mx-auto text-muted-foreground/60" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {allSales.length === 0
                  ? "Você ainda não possui vendas cadastradas."
                  : "Nenhuma venda neste mês."}
              </p>
              <p className="text-xs text-muted-foreground">
                {allSales.length === 0
                  ? "Comece registrando uma venda para acompanhar comissões, recebimentos e notas fiscais."
                  : "Navegue para outro mês ou registre uma nova venda."}
              </p>
            </div>
            <Button onClick={() => setIsWizardOpen(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" /> Nova Venda
            </Button>
          </div>
        ) : visibleSales.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground" role="status">
            Nenhuma venda encontrada para esse nome no período.
          </div>
        ) : (<>
          {visibleSales.map((sale) => {
            const products = getProductsForSale(sale.id);
            const isExpanded = expandedSales.has(sale.id);
            const totalCommission = products.reduce((sum, product) => sum + saleProductCommission(product), 0);
            const gap = saleFinancialGap(products.length, totalCommission);
            const crmImport = sale.import_provenance?.origin === "crm_close" ? sale.import_provenance : null;
            const pendingServices = (crmImport?.pending_services ?? []).filter((item) => !products.some((product) =>
              product.source_kind === item.kind && product.source_service_id === item.id));
            const serviceTotal = products.reduce((sum, product) => sum + Number(product.sale_price ?? 0), 0);
            const needsPriceReview = crmImport?.review === "review_amount" &&
              (pendingServices.length > 0 ||
                Math.abs(Number(sale.sale_amount ?? 0) - serviceTotal) >= 0.01);
            const crmImportMessage = crmImport?.review === "multiple_sources" && products.length === 0
              ? "Mais de uma fonte vinculada. Confira qual orçamento, operação ou carteira corresponde à venda."
              : crmImport?.review === "quote_options_pending"
                ? "Opções não selecionadas no orçamento não foram incluídas automaticamente."
                : needsPriceReview ? "Confira os valores dos serviços. O fechamento não converte moedas nem estima valores faltantes."
                : crmImport && products.length > 0 ? "Serviços trazidos da oportunidade." : null;

            return (
              <Collapsible key={sale.id} open={isExpanded} onOpenChange={open => setSaleExpanded(sale.id, open)}>
                <div className="border rounded-xl overflow-hidden bg-card shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-stretch transition-colors hover:bg-muted/40">
                    <CollapsibleTrigger asChild>
                      <button type="button" aria-label={`${isExpanded ? "Recolher serviços de" : "Ver serviços de"} ${sale.client_name}`}
                        className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-6 gap-y-2 p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-4">
                        <span className="min-w-0 flex-[1_1_15rem]">
                          <span className="flex items-center gap-2">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground"
                              style={{ backgroundImage: "linear-gradient(135deg, hsl(var(--fin-vendas)), hsl(var(--fin-comissoes)))" }}
                            >
                              {(sale.client_name || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase()}
                            </span>
                            <span className="min-w-0 break-words font-semibold text-foreground">{sale.client_name}</span>
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" /> {sale.destination}
                            <span aria-hidden="true">•</span>
                            {format(parseLocalDate(sale.sale_date), "dd/MM/yyyy", { locale: ptBR })}
                            {(sale as any).seller_id && (() => {
                              const seller = sellers.find(s => s.id === (sale as any).seller_id);
                              return seller ? <><span aria-hidden="true">•</span><Users className="h-3 w-3" />{seller.name}</> : null;
                            })()}
                          </span>
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <span className="whitespace-nowrap font-semibold tabular-nums">{formatCurrency(Number(sale.sale_amount))}</span>
                            {products.length > 0 && <span className="whitespace-nowrap text-primary">Comissão: {formatCurrency(totalCommission)}</span>}
                            <span data-testid={products.length === 0 ? "sale-financial-gap" : undefined} className="rounded bg-muted px-2 py-1 text-xs text-muted-foreground">
                              {products.length === 0 ? "Nenhum produto cadastrado" : `${products.length} ${products.length === 1 ? "produto" : "produtos"}`}
                            </span>
                            <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-primary">
                              {isExpanded ? "Recolher" : "Ver serviços"}
                              <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                            </span>
                          </span>
                          {gap && products.length > 0 && <span className="mt-1 block text-xs text-muted-foreground" data-testid="sale-financial-gap">{SALE_GAP_MESSAGE[gap]}</span>}
                        </span>
                      </button>
                    </CollapsibleTrigger>
                    <div className="flex shrink-0 items-center gap-0.5 pr-2 sm:pr-3">
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Editar venda de ${sale.client_name}`} onClick={() => openEditSale(sale)}>
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Excluir venda de ${sale.client_name}`} onClick={() => setDeleteId(sale.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>

                  <CollapsibleContent>
                    <div className="border-t bg-muted/30 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h4 className="flex items-center gap-2 text-sm font-medium"><Package className="h-4 w-4" /> Serviços da venda</h4>
                        <div className="flex flex-wrap gap-2">
                          <Button variant={products.length === 0 ? "default" : "outline"} size="sm" onClick={() => openAddProduct(sale.id)}>
                            <Plus className="h-3 w-3 mr-1" /> {products.length === 0 ? "Adicionar primeiro produto" : "Adicionar produto"}
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => setContractSale(sale)}>
                            <FileSignature className="h-3 w-3 mr-1" /> Contrato
                          </Button>
                        </div>
                      </div>
                      
                      {crmImportMessage && <p role="status" className="mb-3 text-sm text-muted-foreground">{crmImportMessage}</p>}
                      {pendingServices.length > 0 && (
                        <div className="mb-3 rounded-lg border bg-card p-3">
                          <p className="text-sm font-medium">Serviços vinculados aguardando valor em reais</p>
                          {pendingServices.map((item) => (
                            <div key={`${item.kind}:${item.id}`} className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm">{item.description}</span>
                              <Button size="sm" variant="outline" onClick={() => openAddProduct(sale.id, item)}>Informar valor</Button>
                            </div>
                          ))}
                        </div>
                      )}
                      {products.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">Nenhum produto cadastrado. Adicione produtos para calcular custos e comissões.</p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Tipo</TableHead>
                              <TableHead>Descrição</TableHead>
                              <TableHead className="text-right">Preço Venda</TableHead>
                              <TableHead className="text-right">Comissão</TableHead>
                              <TableHead>Fornecedor</TableHead>
                              <TableHead className="w-[80px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {products.map((product) => {
                              const commission = saleProductCommission(product);
                              return (
                                <TableRow key={product.id}>
                                  <TableCell className="font-medium">{(product as any).service_label || PRODUCT_TYPES[product.product_type]}</TableCell>
                                  <TableCell className="text-muted-foreground">{product.description || "-"}</TableCell>
                                  <TableCell className="text-right">{formatCurrency(Number(product.sale_price))}</TableCell>
                                  <TableCell className="text-right text-primary">
                                    {formatCurrency(commission)}
                                    {product.commission_type === 'percentage' && <span className="text-xs text-muted-foreground ml-1">({product.commission_value}%)</span>}
                                  </TableCell>
                                  <TableCell className="text-muted-foreground">{(product as any).supplier_name || "-"}</TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-0.5">
                                      <Button variant="ghost" size="icon" onClick={() => openEditProduct(product)}>
                                        <Pencil className="h-3 w-3 text-muted-foreground" />
                                      </Button>
                                      <Button variant="ghost" size="icon" onClick={() => setDeleteProductId(product.id)}>
                                        <Trash2 className="h-3 w-3 text-destructive" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })}
        </>)}
        </div>
      </section>

      {/* Sale Dialog (Create/Edit) — isolated component with local state */}
      {isDialogOpen && (
        <SaleFormDialog
          key={editingSaleId ?? "new"}
          open={isDialogOpen}
          onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingSaleId(null); }}
          sale={editingSaleId ? (sales.find((s) => s.id === editingSaleId) ?? null) : null}
          sellers={sellers}
          opportunities={availableOpportunities}
          isSaving={isSaving}
          onSubmit={handleSubmit}
        />
      )}

      {/* Product Dialog (Create/Edit) */}
      <Dialog open={isProductDialogOpen} onOpenChange={(open) => { setIsProductDialogOpen(open); if (!open) resetProductForm(); }}>
        <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProductId ? "Editar Produto" : "Adicionar Produto"}</DialogTitle>
            {!editingProductId && selectedSaleId && canImportAi && <Button type="button" size="sm" variant="outline" className="self-start"
              onClick={() => { aiSavedProducts.current.clear(); setAiSaleId(selectedSaleId); }}>
              <Sparkles className="h-4 w-4" /> Importar com IA
            </Button>}
            {editingProductId && <DialogDescription>Revise o serviço e salve na última etapa.</DialogDescription>}
          </DialogHeader>

          {editingProductId && <nav aria-label="Etapas da edição do produto">
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRODUCT_STEPS.map((label, index) => <li key={label} className="min-w-0">
                <button type="button" aria-current={index === productStep ? "step" : undefined} disabled={isSaving}
                  onClick={() => setProductStep(index)}
                  className={`flex h-full w-full items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition-colors sm:rounded-full ${index === productStep ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/60"}`}>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${index === productStep ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{index + 1}</span>
                  <span>{label}</span>
                </button>
              </li>)}
            </ol>
          </nav>}

          <div className="space-y-5">
            <section hidden={!!editingProductId && productStep !== 0} className="space-y-4">
              {renderSectionHeader(1, "Dados do produto", "Tipo, descrição e valor da venda")}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Serviço</Label>
                  <ServiceSelect
                    value={productFormData.service_key}
                    onChange={(o) => patchProduct({ service_key: o.key, service_label: o.label, product_type: o.baseCategory })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sale-product-description">Descrição</Label>
                  <Input id="sale-product-description" value={productFormData.description || ""} onChange={(e) => setProductFormData({ ...productFormData, description: e.target.value })} placeholder="Ex: Hotel XYZ, 5 noites" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Fornecedor</Label>
                  <SupplierSelector
                    value={{
                      operator_id: productFormData.operator_id ?? null,
                      supplier_name: productFormData.supplier_name || "",
                    }}
                    onChange={(v) => {
                      setProductFormData((prev) => {
                        const next: SaleProductFormData = {
                          ...prev,
                          supplier_name: v.supplier_name,
                          operator_id: v.operator_id,
                        };
                        // Auto-fill from agency_supplier_terms only when creating a new product
                        // and the supplier actually changed to a structured one.
                        const changedOperator = v.operator_id && v.operator_id !== prev.operator_id;
                        if (!editingProductId && changedOperator) {
                          const t = termsData?.byOperator.get(v.operator_id!);
                          if (t) {
                            // Comissão vem da regra fornecedor+serviço (useCommissionSuggestion).
                            if (t.payment_rule && t.payment_rule !== 'manual') {
                              next.payment_rule = t.payment_rule as any;
                            }
                            if (t.payment_days != null) {
                              next.payment_days = Number(t.payment_days);
                            }
                            next.requires_invoice = !!t.requires_invoice;
                          }
                        }
                        return next;
                      });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sale-product-price">Preço de Venda *</Label>
                  <Input id="sale-product-price" type="number" value={productFormData.sale_price} onChange={(e) => setProductFormData({ ...productFormData, sale_price: Number(e.target.value) })} placeholder="0,00" />
                </div>
              </div>
            </section>

            <section hidden={!!editingProductId && productStep !== 1} className="space-y-4">
              {renderSectionHeader(2, "Comissão", "Quanto você recebe")}
              <SaleCommissionFields data={productFormData} onPatch={patchProduct} />
            </section>
            {commissionConfirmDialog}

            {editingProductId ? <>
              <section hidden={productStep !== 2} className="space-y-4">
                {renderSectionHeader(3, "Recebimento", "Regra, prazo e previsão de pagamento")}
                {productReceiptFields}
              </section>
              <section hidden={productStep !== 3} className="space-y-4">
                {renderSectionHeader(4, "Nota fiscal", "Acompanhe a emissão e o envio")}
                <div className="flex items-center gap-2">
                  <Checkbox id="sale-invoice-waived" checked={!productFormData.requires_invoice}
                    onCheckedChange={checked => patchProduct({
                      requires_invoice: checked !== true,
                      ...(checked !== true && productFormData.invoice_status === "dispensada" ? { invoice_status: "a_emitir" } : {}),
                    })} />
                  <Label htmlFor="sale-invoice-waived" className="cursor-pointer">Não exige nota fiscal</Label>
                </div>
                {productFormData.requires_invoice ? productInvoiceFields : <p className="text-sm text-muted-foreground">
                  A nota aparecerá como dispensada em Entradas, sem pendência de emissão. Dados fiscais já salvos serão preservados.
                  {switchWaivedPaymentToManual && " Como a regra de recebimento depende da nota, ela passará para Data manual, mantendo a previsão atual."}
                </p>}
              </section>
            </> : <Collapsible>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground gap-1 w-full justify-start">
                  <ChevronRight className="h-3 w-3 transition-transform [[data-state=open]_&]:rotate-90" />
                  Recebimento e Nota Fiscal (avançado)
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 pt-3">
                {productReceiptFields}
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox
                    id="requires_invoice"
                    checked={productFormData.requires_invoice}
                    onCheckedChange={(checked) => setProductFormData({ ...productFormData, requires_invoice: !!checked })}
                  />
                  <Label htmlFor="requires_invoice" className="text-sm font-medium cursor-pointer">Exige nota fiscal?</Label>
                </div>
                {productFormData.requires_invoice && productInvoiceFields}
              </CollapsibleContent>
            </Collapsible>}
          </div>

          {editingProductId ? <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" aria-label="Navegação da edição">
            <Button type="button" variant="outline" disabled={isSaving} onClick={() => {
              if (productStep > 0) setProductStep(step => step - 1);
              else { setIsProductDialogOpen(false); resetProductForm(); }
            }}>{productStep > 0 ? "Voltar" : "Cancelar"}</Button>
            <span className="text-xs text-muted-foreground">Etapa {productStep + 1} de {PRODUCT_STEPS.length}</span>
            {productStep < PRODUCT_STEPS.length - 1
              ? <Button type="button" disabled={isSaving} onClick={() => setProductStep(step => step + 1)}>Próxima etapa</Button>
              : <Button type="button" onClick={handleProductSubmit} disabled={isSaving}>
                  {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Salvar
                </Button>}
          </div> : <DialogFooter className="pt-2 border-t">
            <Button variant="outline" onClick={() => { setIsProductDialogOpen(false); resetProductForm(); }}>Cancelar</Button>
            <Button onClick={handleProductSubmit} disabled={isSaving || productFormData.sale_price <= 0 || !!productCommissionError}>
              {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Adicionar
            </Button>
          </DialogFooter>}
        </DialogContent>
      </Dialog>

      {aiSaleId && <SaleAiImportDialog mode="edit" onClose={() => setAiSaleId(null)} onConfirm={importProductsToSale} />}


      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir venda?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. Todos os produtos e pagamentos vinculados também serão removidos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteProductId} onOpenChange={() => setDeleteProductId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir produto?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProduct}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SaleContractDialog
        sale={contractSale}
        open={!!contractSale}
        onOpenChange={(o) => !o && setContractSale(null)}
      />
    </div>
  );
}
