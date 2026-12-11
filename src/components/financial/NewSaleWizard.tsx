import { useEffect, useMemo, useRef, useState } from "react";
import { format, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, ArrowRight, Calendar as CalendarIcon, Check, ChevronRight,
  Download, FileText, Loader2, MapPin, Package, Pencil, Plus, Receipt, Search, Wallet,
  Trash2, User as UserIcon, Users, Wand2, Sparkles,
} from "lucide-react";

import { SaleAiImportDialog } from "./import/SaleAiImportDialog";
import { saleDraftPayload, type ImportedSaleDraft } from "@/lib/saleAiImport";
import { saveSaleAiProduct } from "@/lib/saveSaleAiProduct";
import { usePermissions } from "@/hooks/usePermissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { ClientSelector } from "@/components/shared/ClientSelector";
import { PlacesAutocomplete } from "@/components/ui/PlacesAutocomplete";
import { SupplierSelector } from "@/components/financial/SupplierSelector";

import { useFinancial } from "@/hooks/useFinancial";
import { useOperationSearch, useOperationBundle, type OperationCandidate } from "@/hooks/useOperationSources";
import { StepLocateOperation, StepOperationSources } from "@/components/financial/import/OperationImportSteps";
import {
  DEFAULT_PRECEDENCE, buildDraftFromPair, buildImportFingerprint, detectDivergences,
  matchServices, type Precedence, type ServicePair,
} from "@/lib/saleImport";
import { useSellers } from "@/hooks/useSellers";
import { useAuth } from "@/hooks/useAuth";
import { useAgencySupplierTerms, type SupplierTerms } from "@/hooks/useAgencySupplierTerms";
import { useSupplierServiceRules } from "@/hooks/useSupplierServiceCatalog";
import { ServiceSelect } from "@/components/financial/commission/ServiceSelect";
import { SaleCommissionFields, suggestionToPatch, useCommissionSuggestion } from "@/components/financial/commission/SaleCommissionFields";
import { calcCommission, finalizeProductCommission, legacyServiceKey, resolveCommissionSuggestion, validateSaleCommission } from "@/lib/supplierCommissionRules";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

import type { SaleProductFormData, ProductType } from "@/types/financial";
import { PRODUCT_TYPES } from "@/types/financial";

// ------------- types -------------

type SaleOrigin = "manual" | "crm" | "ai";

type WizardStep = "origin" | "locate" | "sources" | "confirm" | "client" | "destination" | "date" | "products" | "review";
const MANUAL_STEPS: WizardStep[] = ["origin", "client", "destination", "date", "products", "review"];
const CRM_STEPS: WizardStep[] = ["origin", "locate", "sources", "confirm", "review"];
const CRM_STEPS_WITH_PRODUCTS: WizardStep[] = ["origin", "locate", "sources", "confirm", "products", "review"];

/**
 * Carteira Digital e Orçamento são opcionais: a operação pode não ter nenhuma
 * fonte com serviços. Nesse caso o fluxo de importação ganha a etapa Produtos,
 * reutilizando o cadastro manual já existente, e o bloqueio da venda passa a
 * ocorrer em Produtos/Revisão — nunca na etapa Fontes.
 */
export function crmStepsFor(hasImportableProducts: boolean): WizardStep[] {
  return hasImportableProducts ? CRM_STEPS : CRM_STEPS_WITH_PRODUCTS;
}

const STEP_LABELS: Record<WizardStep, string> = {
  origin: "Origem",
  locate: "Operação",
  sources: "Fontes",
  confirm: "Confirmar",
  client: "Cliente",
  destination: "Destino",
  date: "Data",
  products: "Produtos",
  review: "Revisão",
};

type DraftProduct = SaleProductFormData & {
  _tempId: string;
  source_kind?: string;
  source_service_id?: string | null;
  source_provenance?: Record<string, unknown>;
  _fromAi?: boolean;
};

const defaultProduct = (): DraftProduct => ({
  _tempId: crypto.randomUUID(),
  product_type: "aereo",
  description: "",
  sale_price: 0,
  cost_price: 0,
  non_commissionable_taxes: 0,
  commission_type: "percentage",
  commission_value: 0,
  service_key: null,
  service_label: null,
  commission_kind: null,
  commission_rule_source: null,
  supplier_name: "",
  operator_id: null,
  payment_rule: "after_sale",
  payment_days: 30,
  requires_invoice: false,
  invoice_status: "a_emitir",
  invoice_number: "",
  invoice_issued_date: "",
  invoice_sent_date: "",
});

const fmtCurrency = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const productCommission = (p: SaleProductFormData) =>
  calcCommission(p.commission_kind ?? null, p.commission_value, Number(p.sale_price) || 0, Number(p.non_commissionable_taxes) || 0).amount;

const productCommissionMissing = (p: SaleProductFormData) =>
  !!validateSaleCommission(p.commission_kind, p.commission_value, Number(p.sale_price) || 0, Number(p.non_commissionable_taxes) || 0);

// Map a quote_service/trip_service into a DraftProduct, applying agency
// supplier terms when the source already references a structured operator.
function mapServiceTypeToProduct(t?: string): ProductType {
  switch ((t || "").toLowerCase()) {
    case "flight": return "aereo";
    case "hotel": return "hotel";
    case "car_rental": return "locacao";
    case "transfer": return "transfer";
    case "attraction": return "atracao";
    case "insurance": return "seguro";
    case "cruise": return "cruzeiro";
    case "train":
    case "circuit":
    case "other":
    default: return "outro";
  }
}

function extractServicePrice(s: any, source: "trip" | "quote"): number {
  if (source === "quote") return Number(s?.amount) || 0;
  const d = s?.service_data || {};
  return Number(d.total_price ?? d.total ?? d.price ?? d.value ?? d.amount ?? 0) || 0;
}

function extractServiceDescription(s: any): string {
  const d = s?.service_data || {};
  return (
    d.title || d.name || d.hotel_name || d.cruise_name || d.attraction_name ||
    d.transfer_name || d.car_model || d.insurance_name || d.description ||
    s?.description || ""
  );
}

function serviceToDraftProduct(
  s: any,
  source: "trip" | "quote",
  termsByOperator?: Map<string, SupplierTerms>,
): DraftProduct {
  const d = s?.service_data || {};
  const productType = mapServiceTypeToProduct(s?.service_type);
  const draft: DraftProduct = {
    ...defaultProduct(),
    product_type: productType,
    description: extractServiceDescription(s) || PRODUCT_TYPES[productType],
    sale_price: extractServicePrice(s, source),
    supplier_name: d.supplier_name || "",
    operator_id: d.supplier_operator_id || null,
  };
  // Apply agency commercial rules when the supplier is structured
  if (draft.operator_id && termsByOperator) {
    const t = termsByOperator.get(draft.operator_id);
    if (t) {
      if (t.payment_rule && t.payment_rule !== "manual") {
        draft.payment_rule = t.payment_rule as any;
      }
      if (t.payment_days != null) draft.payment_days = Number(t.payment_days);
      draft.requires_invoice = !!t.requires_invoice;
    }
  }
  return draft;
}

// ------------- main component -------------

interface NewSaleWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (saleId: string) => void;
}

export function NewSaleWizard({ open, onOpenChange, onCreated }: NewSaleWizardProps) {
  const { createSale, createSaleProduct } = useFinancial();
  const { sellers } = useSellers();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: termsData } = useAgencySupplierTerms();
  const { data: serviceRules } = useSupplierServiceRules();
  const [step, setStep] = useState<WizardStep>("origin");
  const [submitting, setSubmitting] = useState(false);
  const { can } = usePermissions();
  const canImportAi = can("financial.access") && can("sales.create") && can("ai.use");
  const [aiSource, setAiSource] = useState<"origin" | "products" | null>(null);
  const persistedSale = useRef<string | null>(null);
  const requestedSaleId = useRef<string | null>(null);
  const savedProducts = useRef(new Set<string>());
  const persistedProductIds = useRef(new Map<string, string>());
  const isSubmitting = useRef(false);

  // step 1
  const [origin, setOrigin] = useState<SaleOrigin>("manual");
  // multi-source import state
  const [searchTerm, setSearchTerm] = useState("");
  const [candidate, setCandidate] = useState<OperationCandidate | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [precedence, setPrecedence] = useState<Precedence>(DEFAULT_PRECEDENCE);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  // step 2
  const [client, setClient] = useState<{ id: string; name: string } | null>(null);
  // step 3
  const [destination, setDestination] = useState("");
  // step 4
  const [saleDate, setSaleDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [dateMode, setDateMode] = useState<"today" | "custom">("today");
  // step 5
  const [products, setProducts] = useState<DraftProduct[]>([]);
  const [editingProduct, setEditingProduct] = useState<DraftProduct | null>(null);
  // step 6
  const [notes, setNotes] = useState("");
  const [sellerId, setSellerId] = useState<string>("");
  const [sellerCommission, setSellerCommission] = useState<number>(0);

  // reset on open
  useEffect(() => {
    if (open) {
      setStep("origin");
      setOrigin("manual");
      setAiSource(null);
      persistedSale.current = null;
      requestedSaleId.current = null;
      savedProducts.current.clear();
      persistedProductIds.current.clear();
      isSubmitting.current = false;
      setClient(null);
      setDestination("");
      setSaleDate(new Date().toISOString().split("T")[0]);
      setDateMode("today");
      setProducts([]);
      setEditingProduct(null);
      setNotes("");
      setSellerId("");
      setSellerCommission(0);
      setSubmitting(false);
      setSearchTerm("");
      setCandidate(null);
      setWalletId(null);
      setQuoteId(null);
      setPrecedence(DEFAULT_PRECEDENCE);
      setExcluded(new Set());
    }
  }, [open]);


  const totals = useMemo(() => {
    const sale = products.reduce((s, p) => s + (Number(p.sale_price) || 0), 0);
    const taxes = products.reduce((s, p) => s + (Number(p.non_commissionable_taxes) || 0), 0);
    const commission = products.reduce((s, p) => s + productCommission(p), 0);
    return { sale, taxes, base: sale - taxes, commission };
  }, [products]);

  // ---------- multi-source import ----------
  const { data: searchResults = [], isFetching: searching } = useOperationSearch(searchTerm);
  const { data: bundle = null, isFetching: bundleLoading } = useOperationBundle(candidate);

  const selectedWallet = useMemo(
    () => bundle?.wallets.find((w) => w.id === walletId) || null,
    [bundle, walletId],
  );
  const selectedQuote = useMemo(
    () => bundle?.quotes.find((q) => q.id === quoteId) || null,
    [bundle, quoteId],
  );

  // Auto-select the most recent source of each kind when the bundle resolves
  useEffect(() => {
    if (!bundle) return;
    setWalletId(bundle.wallets[0]?.id || null);
    setQuoteId(bundle.quotes[0]?.id || null);
    setExcluded(new Set());
  }, [bundle]);

  const pairs: ServicePair[] = useMemo(() => {
    if (!selectedWallet && !selectedQuote) return [];
    return matchServices(selectedWallet?.services || [], selectedQuote?.services || []);
  }, [selectedWallet, selectedQuote]);

  const divergences = useMemo(
    () => (selectedWallet && selectedQuote ? detectDivergences(pairs) : []),
    [pairs, selectedWallet, selectedQuote],
  );

  /** Sem serviços importáveis (nenhuma fonte, ou fontes sem serviços) → etapa Produtos. */
  const hasImportableProducts = pairs.length > 0;
  const stepOrder = origin === "crm" ? crmStepsFor(hasImportableProducts) : MANUAL_STEPS;
  const stepIndex = stepOrder.indexOf(step);
  const progress = ((Math.max(stepIndex, 0) + 1) / stepOrder.length) * 100;



  const importSourceLabel = useMemo(() => {
    const parts: string[] = [];
    if (selectedWallet) parts.push("Carteira Digital");
    if (selectedQuote) parts.push("Orçamento");
    if (candidate?.hasOpportunity) parts.push("CRM");
    return parts.join(" + ");
  }, [selectedWallet, selectedQuote, candidate]);

  // Build draft products from the selected sources, honoring precedence rules.
  useEffect(() => {
    if (origin !== "crm") return;
    const drafts = pairs
      .filter((p) => !excluded.has(p.key))
      .map((p) => buildDraftFromPair(p, precedence) as DraftProduct)
      .map((d) => {
        const terms = d.operator_id ? termsData?.byOperator.get(d.operator_id) : undefined;
        const next: DraftProduct = { ...d, service_key: d.service_key || legacyServiceKey(d.product_type) };
        // Comissão: regra fornecedor+serviço > comissão geral antiga (identificada) > sem regra (exige definição).
        const patch = suggestionToPatch(resolveCommissionSuggestion({
          operatorId: next.operator_id, serviceKey: next.service_key, rules: serviceRules || [], legacy: terms ?? null,
        }));
        Object.assign(next, patch ?? { commission_kind: null, commission_rule_source: null });
        if (!terms) return next;
        if (terms.payment_rule && terms.payment_rule !== "manual") next.payment_rule = terms.payment_rule;
        if (terms.payment_days != null) next.payment_days = Number(terms.payment_days);
        next.requires_invoice = !!terms.requires_invoice;
        return next;
      });
    // Produtos cadastrados manualmente (sem proveniência de importação) são
    // preservados: sem Carteira/Orçamento, eles são a única origem da venda.
    setProducts((prev) => [...prev.filter((p) => !p.source_provenance), ...drafts]);

  }, [origin, pairs, excluded, precedence, termsData, serviceRules]);

  // Pre-fill the sale metadata from the resolved bundle
  useEffect(() => {
    if (origin !== "crm" || !bundle) return;
    setClient({ id: bundle.clientId || "", name: bundle.clientName || "Cliente" });
    if (bundle.destination) setDestination(bundle.destination);
    if (bundle.notes) setNotes(bundle.notes);
  }, [origin, bundle]);

  const toggleExcluded = (key: string) => {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const canAdvance = (): boolean => {
    switch (step) {
      case "origin": return origin !== "ai" || canImportAi;
      case "locate": return !!candidate;
      // Carteira e Orçamento são opcionais: basta o bundle ter resolvido.
      case "sources": return !bundleLoading;

      case "confirm": return !!client && destination.trim().length > 1 && !!saleDate;
      case "client": return !!client;
      case "destination": return destination.trim().length > 1;
      case "date": return !!saleDate;
      case "products": return products.length > 0 && !products.some(productCommissionMissing);
      case "review": return !products.some(productCommissionMissing);
    }
  };

  const next = () => {
    if (step === "origin" && origin === "ai") { setAiSource("origin"); return; }
    const i = stepOrder.indexOf(step);
    if (i < stepOrder.length - 1) setStep(stepOrder[i + 1]);
  };
  const back = () => {
    const i = stepOrder.indexOf(step);
    if (i > 0) setStep(stepOrder[i - 1]);
  };

  // ---------- product handlers ----------

  const openAddProduct = () => setEditingProduct(defaultProduct());
  const openEditProduct = (p: DraftProduct) => setEditingProduct({ ...p });
  const removeProduct = (id: string) => setProducts((prev) => prev.filter((p) => p._tempId !== id));

  const saveProduct = (p: DraftProduct) => {
    setProducts((prev) => {
      const idx = prev.findIndex((x) => x._tempId === p._tempId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = p;
        return copy;
      }
      return [...prev, p];
    });
    setEditingProduct(null);
  };

  const receiveAiDrafts = (items: ImportedSaleDraft[], suggestedDestination?: string) => {
    setProducts(prev => [...prev, ...items.map(d => ({ ...saleDraftPayload(d), _tempId: d._tempId, _fromAi: true }))]);
    if (aiSource === "origin") {
      if (suggestedDestination) setDestination(d => d || suggestedDestination);
      setStep("client");
    }
  };
  const closeOrContinue = (value: boolean) => {
    if (!isSubmitting.current && !aiSource) onOpenChange(value);
  };

  // ---------- final submit ----------

  const syncSellerExpense = async (saleId: string, amount: number) => {
    if (!user || !sellerId || sellerCommission <= 0 || amount <= 0) return;
    const seller = sellers.find((s) => s.id === sellerId);
    if (!seller) return;
    const commissionAmount = amount * sellerCommission / 100;
    if (commissionAmount <= 0) return;
    await supabase.from("expense_entries").delete()
      .eq("sale_id", saleId).eq("category", "comissao").eq("user_id", user.id);
    await supabase.from("expense_entries").insert({
      user_id: user.id,
      description: `Comissão - ${seller.name}`,
      category: "comissao",
      amount: commissionAmount,
      entry_date: saleDate,
      notes: `Comissão de ${sellerCommission}% sobre venda de ${client?.name}`,
      sale_id: saleId,
    });
    queryClient.invalidateQueries({ queryKey: ["expense_entries"] });
  };

  const handleCreate = async () => {
    if (!client || isSubmitting.current) return;
    const missing = products.find(productCommissionMissing);
    if (missing) {
      toast({ title: "Comissão a definir", description: `Defina a comissão de "${missing.description || missing.service_label || "produto"}" antes de concluir.`, variant: "destructive" });
      return;
    }
    isSubmitting.current = true;
    setSubmitting(true);
    try {
      const isAiSale = products.some(p => p._fromAi) || !!requestedSaleId.current;
      if (isAiSale && !requestedSaleId.current) requestedSaleId.current = crypto.randomUUID();
      const isImport = origin === "crm" && !!candidate;
      const payload = {
        ...(isAiSale ? { id: requestedSaleId.current } : {}),
        client_name: client.name,
        destination,
        sale_amount: totals.sale,
        sale_date: saleDate,
        notes: notes || undefined,
        ...(client.id ? { client_id: client.id } : {}),
        ...(sellerId ? { seller_id: sellerId, seller_commission_percent: sellerCommission } : {}),
        ...(isImport
          ? {
              opportunity_id: candidate!.opportunityId || undefined,
              source_trip_id: walletId || undefined,
              source_quote_id: quoteId || undefined,
              source_operation_id: candidate!.operationId || undefined,
              import_fingerprint: buildImportFingerprint({
                opportunityId: candidate!.opportunityId,
                tripId: walletId,
                quoteId,
                operationId: candidate!.operationId,
              }),
              import_provenance: {
                imported_at: new Date().toISOString(),
                sources: importSourceLabel,
                precedence,
                divergences_count: divergences.length,
                excluded_count: excluded.size,
              },
            }
          : {}),
      };
      let saleId = persistedSale.current;
      if (!saleId) {
        try {
          saleId = (await createSale(payload as any))?.id ?? null;
        } catch (error) {
          if (!isAiSale || !requestedSaleId.current) throw error;
          const prior = await supabase.from("sales").select("id").eq("id", requestedSaleId.current).maybeSingle();
          if (prior.error || !prior.data) throw error;
          saleId = prior.data.id;
        }
        if (isAiSale) persistedSale.current = saleId;
      }
      if (!saleId) throw new Error("Falha ao criar venda");

      for (const p of products) {
        const { _tempId, _fromAi, ...data } = p;
        if (isAiSale) {
          if (savedProducts.current.has(_tempId)) continue;
          const productId = persistedProductIds.current.get(_tempId) || (_fromAi ? _tempId : crypto.randomUUID());
          persistedProductIds.current.set(_tempId, productId);
          await saveSaleAiProduct(createSaleProduct, saleId, productId, data);
          savedProducts.current.add(_tempId);
        } else {
          const productPayload = finalizeProductCommission(data as any);
          await createSaleProduct({ saleId, ...productPayload } as any);
        }
      }

      await syncSellerExpense(saleId, totals.sale);
      toast({ title: "Venda criada", description: "A venda foi cadastrada com sucesso." });
      onCreated?.(saleId);
      onOpenChange(false);
    } catch (e: any) {
      const duplicated = e?.code === "23505" || /duplicate key|import_fingerprint/i.test(e?.message || "");
      toast({
        title: duplicated ? "Operação já importada" : "Erro ao criar venda",
        description: duplicated
          ? "Já existe uma venda criada a partir destas mesmas fontes."
          : persistedSale.current
            ? "A venda já foi criada. Tente continuar para salvar os serviços restantes, sem criar outra venda."
            : e?.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      isSubmitting.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={closeOrContinue}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%_-_1.5rem)] overflow-y-auto rounded-2xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            Nova Venda
          </DialogTitle>
          <div className="space-y-2 pt-2">
            <Progress value={progress} className="h-1.5" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {stepOrder.map((s, i) => (
                <span
                  key={s}
                  className={cn(
                    "transition-colors",
                    i === stepIndex && "text-primary font-semibold",
                    i < stepIndex && "text-foreground",
                  )}
                >
                  {STEP_LABELS[s]}
                </span>
              ))}
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 min-h-[280px]">
          {step === "origin" && (
            <StepOrigin value={origin} onChange={setOrigin} canImportAi={canImportAi} />
          )}
          {step === "locate" && (
            <StepLocateOperation
              term={searchTerm}
              setTerm={setSearchTerm}
              results={searchResults}
              loading={searching}
              selectedKey={candidate?.key || null}
              onSelect={setCandidate}
            />
          )}
          {step === "sources" && (
            <StepOperationSources
              bundle={bundle}
              loading={bundleLoading}
              walletId={walletId}
              setWalletId={setWalletId}
              quoteId={quoteId}
              setQuoteId={setQuoteId}
              precedence={precedence}
              setPrecedence={setPrecedence}
              pairs={pairs}
              divergences={divergences}
              excluded={excluded}
              toggleExcluded={toggleExcluded}
            />
          )}
          {step === "confirm" && (
            <StepConfirm
              client={client}
              destination={destination}
              setDestination={setDestination}
              saleDate={saleDate}
              setSaleDate={setSaleDate}
              notes={notes}
              setNotes={setNotes}
              importSourceLabel={importSourceLabel}
            />
          )}
          {step === "client" && (
            <StepClient client={client} onChange={setClient} />
          )}
          {step === "destination" && (
            <StepDestination value={destination} onChange={setDestination} />
          )}
          {step === "date" && (
            <StepDate
              mode={dateMode}
              setMode={setDateMode}
              value={saleDate}
              onChange={setSaleDate}
            />
          )}
          {step === "products" && (
            <StepProducts
              products={products}
              totals={totals}
              onAdd={openAddProduct}
              onImportAi={canImportAi ? () => setAiSource("products") : undefined}
              onEdit={openEditProduct}
              onRemove={removeProduct}
            />
          )}
          {step === "review" && (
            <StepReview
              client={client}
              destination={destination}
              saleDate={saleDate}
              products={products}
              totals={totals}
              notes={notes}
              setNotes={setNotes}
              sellers={sellers}
              sellerId={sellerId}
              setSellerId={setSellerId}
              sellerCommission={sellerCommission}
              setSellerCommission={setSellerCommission}
              importSourceLabel={origin === "crm" ? importSourceLabel : undefined}
              onAddProduct={persistedSale.current ? undefined : openAddProduct}
              onEditProduct={persistedSale.current ? undefined : openEditProduct}
              onRemoveProduct={persistedSale.current ? undefined : removeProduct}
            />
          )}
        </div>

        <DialogFooter className="border-t pt-3">
          <div className="flex w-full items-center justify-between gap-2">
            <Button variant="ghost" onClick={back} disabled={stepIndex === 0 || submitting || !!persistedSale.current}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
            </Button>
            {step !== "review" ? (
              <Button onClick={next} disabled={!canAdvance()}>
                Continuar <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={handleCreate} disabled={submitting || products.length === 0 || !client}>
                {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                {persistedSale.current ? "Continuar salvamento" : "Criar venda"}
              </Button>
            )}
          </div>
        </DialogFooter>

        {editingProduct && (
          <ProductWizard
            initial={editingProduct}
            onCancel={() => setEditingProduct(null)}
            onSave={saveProduct}
            onImportAi={canImportAi ? () => setAiSource("products") : undefined}
          />
        )}
        {aiSource && <SaleAiImportDialog mode="create" onClose={() => setAiSource(null)} onConfirm={receiveAiDrafts} />}
      </DialogContent>
    </Dialog>
  );
}

// ------------- step components -------------

function StepOrigin({ value, onChange, canImportAi }: { value: SaleOrigin; onChange: (v: SaleOrigin) => void; canImportAi: boolean }) {
  const options = [
    { key: "manual" as const, title: "Criar manualmente", icon: UserIcon, description: "Selecione o cliente e cadastre os serviços passo a passo." },
    { key: "crm" as const, title: "Importar", icon: Download, description: "Busque no CRM, na Carteira Digital e em Orçamentos para importar os serviços já cadastrados." },
    ...(canImportAi ? [{ key: "ai" as const, title: "Importar com IA", icon: Sparkles, description: "Cole um texto ou envie até cinco arquivos. Revise os serviços antes de salvar." }] : []),
  ];
  return <div className="space-y-4">
    <div>
      <h3 className="text-base font-semibold">Como você deseja criar esta venda?</h3>
      <p className="text-sm text-muted-foreground">Escolha por onde começar.</p>
    </div>
    <div className={cn("grid gap-3", canImportAi ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
      {options.map(({ key, title, icon: Icon, description }) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
        className={cn("flex flex-col items-start gap-2 rounded-xl border-2 p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:p-4",
          value === key ? "border-primary bg-primary/5" : "border-muted hover:border-primary/35")}>
        <span className="inline-flex rounded-lg bg-primary/10 p-2 text-primary"><Icon className="h-4 w-4" /></span>
        <span className="font-semibold leading-tight">{title}</span>
        <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
      </button>)}
    </div>
  </div>;
}

function StepClient({
  client, onChange,
}: { client: { id: string; name: string } | null; onChange: (c: { id: string; name: string } | null) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">Para quem foi realizada esta venda?</h3>
        <p className="text-sm text-muted-foreground">Busque um cliente existente ou cadastre um novo.</p>
      </div>
      <ClientSelector value={client} onChange={onChange} required />
      {client && (
        <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-sm">
          <Check className="h-4 w-4 text-primary" />
          <span>Cliente selecionado: <strong>{client.name}</strong></span>
        </div>
      )}
    </div>
  );
}

function StepConfirm({
  client, destination, setDestination, saleDate, setSaleDate, notes, setNotes, importSourceLabel,
}: {
  client: { id: string; name: string } | null;
  destination: string;
  setDestination: (v: string) => void;
  saleDate: string;
  setSaleDate: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
  importSourceLabel?: string;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">Confirme os dados da venda</h3>
        <p className="text-xs text-muted-foreground">
          Revise as informações importadas da oportunidade antes de criar a venda.
          {importSourceLabel ? ` Produtos importados de: ${importSourceLabel}.` : ""}
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Cliente</Label>
        <div className="flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-sm">
          <UserIcon className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{client?.name || "—"}</span>
          <Badge variant="outline" className="ml-auto text-[10px]">vindo da oportunidade</Badge>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">Destino</Label>
          <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Ex: Paris, Cancún…" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Data da venda</Label>
          <Input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Observações</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[80px]" placeholder="Anotações internas (opcional)" />
      </div>
    </div>
  );
}

function StepDestination({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">Qual é o destino principal da viagem?</h3>
        <p className="text-sm text-muted-foreground">Comece a digitar para receber sugestões.</p>
      </div>
      <div className="space-y-2">
        <Label className="flex items-center gap-1"><MapPin className="h-3 w-3" /> Destino</Label>
        <PlacesAutocomplete
          value={value}
          onChange={onChange}
          placeType="city"
          placeholder="Ex: Orlando, Paris, Cancún"
        />
      </div>
    </div>
  );
}

function StepDate({
  mode, setMode, value, onChange,
}: {
  mode: "today" | "custom";
  setMode: (m: "today" | "custom") => void;
  value: string;
  onChange: (v: string) => void;
}) {
  const todayStr = new Date().toISOString().split("T")[0];
  const dateObj = value ? (() => { const [y,m,d]=value.split("-").map(Number); return new Date(y, m-1, d); })() : undefined;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">Quando esta venda foi realizada?</h3>
        <p className="text-sm text-muted-foreground">O valor total será calculado pela soma dos produtos.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => { setMode("today"); onChange(todayStr); }}
          className={cn(
            "flex items-center justify-center gap-2 rounded-lg border-2 p-3 text-sm font-medium transition-colors",
            mode === "today" ? "border-primary bg-primary/5 text-primary" : "border-muted hover:border-muted-foreground/30",
          )}
        >
          <CalendarIcon className="h-4 w-4" /> Hoje
        </button>
        <button
          type="button"
          onClick={() => setMode("custom")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-lg border-2 p-3 text-sm font-medium transition-colors",
            mode === "custom" ? "border-primary bg-primary/5 text-primary" : "border-muted hover:border-muted-foreground/30",
          )}
        >
          <CalendarIcon className="h-4 w-4" /> Escolher outra data
        </button>
      </div>
      {mode === "custom" && (
        <div className="space-y-2">
          <Label>Data da venda</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start text-left font-normal">
                <CalendarIcon className="h-4 w-4 mr-2" />
                {dateObj ? format(dateObj, "PPP", { locale: ptBR }) : "Escolher data"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateObj}
                onSelect={(d) => d && onChange(format(d, "yyyy-MM-dd"))}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        Data selecionada: <strong className="text-foreground">{dateObj ? format(dateObj, "dd/MM/yyyy", { locale: ptBR }) : "—"}</strong>
      </p>
    </div>
  );
}

function StepProducts({
  products, totals, onAdd, onEdit, onRemove, onImportAi,
}: {
  products: DraftProduct[];
  totals: { sale: number; taxes: number; base: number; commission: number };
  onAdd: () => void;
  onImportAi?: () => void;
  onEdit: (p: DraftProduct) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">Quais produtos ou serviços foram vendidos?</h3>
        <p className="text-sm text-muted-foreground">Adicione cada serviço da venda.</p>
        {onImportAi && <Button type="button" className="mt-2" size="sm" variant="outline" onClick={onImportAi}>
          <Sparkles className="h-4 w-4" /> Importar com IA
        </Button>}
      </div>

      {products.length === 0 ? (
        <div className="border-2 border-dashed rounded-lg p-8 text-center text-sm text-muted-foreground">
          <Package className="h-8 w-8 mx-auto mb-2 opacity-40" />
          Nenhum produto adicionado ainda
        </div>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <div key={p._tempId} className="flex items-center gap-3 rounded-lg border p-3">
              <Package className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">{p.service_label || PRODUCT_TYPES[p.product_type]}</Badge>
                  <p className="font-medium truncate">{p.description || "Sem descrição"}</p>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {p.supplier_name || "Fornecedor não informado"} • {fmtCurrency(Number(p.sale_price))} • {productCommissionMissing(p) ? <span className="text-destructive">Comissão a definir</span> : <>Comissão {fmtCurrency(productCommission(p))}</>}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => onEdit(p)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => onRemove(p._tempId)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Button variant="outline" className="w-full" onClick={onAdd}>
        <Plus className="h-4 w-4 mr-2" /> Adicionar produto
      </Button>

      {products.length > 0 && (
        <div className="grid gap-2 rounded-lg border border-dashed bg-muted/30 p-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Valor total</p>
            <p className="font-semibold">{fmtCurrency(totals.sale)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Base comissionável</p>
            <p className="font-semibold">{fmtCurrency(totals.base)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Comissão estimada</p>
            <p className="font-semibold text-primary">{fmtCurrency(totals.commission)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function StepReview({
  client, destination, saleDate, products, totals, notes, setNotes,
  sellers, sellerId, setSellerId, sellerCommission, setSellerCommission,
  importSourceLabel, onAddProduct, onEditProduct, onRemoveProduct,
}: {
  client: { id: string; name: string } | null;
  destination: string;
  saleDate: string;
  products: DraftProduct[];
  totals: { sale: number; taxes: number; base: number; commission: number };
  notes: string;
  setNotes: (v: string) => void;
  sellers: any[];
  sellerId: string;
  setSellerId: (v: string) => void;
  sellerCommission: number;
  setSellerCommission: (v: number) => void;
  importSourceLabel?: string;
  onAddProduct?: () => void;
  onEditProduct?: (p: DraftProduct) => void;
  onRemoveProduct?: (id: string) => void;
}) {
  const dateObj = (() => { const [y,m,d]=saleDate.split("-").map(Number); return new Date(y, m-1, d); })();
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">Revisão da venda</h3>
        <p className="text-sm text-muted-foreground">Confira tudo antes de criar.</p>
      </div>

      {importSourceLabel && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-primary">
          <Download className="h-3.5 w-3.5" />
          Dados importados automaticamente de: <strong>{importSourceLabel}</strong>
        </div>
      )}

      <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Cliente</p>
          <p className="font-medium">{client?.name || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Destino</p>
          <p className="font-medium">{destination || "—"}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Data da venda</p>
          <p className="font-medium">{format(dateObj, "dd/MM/yyyy", { locale: ptBR })}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Produtos</p>
          <p className="font-medium">{products.length}</p>
        </div>
      </div>

      <div className="rounded-lg border">
        <div className="flex items-center justify-between border-b p-3">
          <span className="text-xs font-semibold uppercase text-muted-foreground">Produtos</span>
          {onAddProduct && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onAddProduct}>
              <Plus className="h-3 w-3 mr-1" /> Adicionar
            </Button>
          )}
        </div>
        <div className="divide-y">
          {products.map((p) => (
            <div key={p._tempId} className="flex items-center justify-between gap-2 p-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium truncate">{p.description || PRODUCT_TYPES[p.product_type]}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {p.service_label || PRODUCT_TYPES[p.product_type]} • {p.supplier_name || "Sem fornecedor"}
                </p>
              </div>
              <div className="text-right shrink-0 flex items-center gap-2">
                <div>
                <p className="font-medium">{fmtCurrency(Number(p.sale_price))}</p>
                {productCommissionMissing(p)
                  ? <p className="text-xs text-destructive">Comissão a definir</p>
                  : <p className="text-xs text-primary">Comissão {fmtCurrency(productCommission(p))}</p>}
                </div>
                {onEditProduct && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEditProduct(p)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                )}
                {onRemoveProduct && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onRemoveProduct(p._tempId)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t bg-muted/30 p-3 grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Valor total</p>
            <p className="font-semibold">{fmtCurrency(totals.sale)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Base comissionável</p>
            <p className="font-semibold">{fmtCurrency(totals.base)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Comissão estimada</p>
            <p className="font-semibold text-primary">{fmtCurrency(totals.commission)}</p>
          </div>
        </div>
      </div>

      {sellers.length > 0 && (
        <div className="rounded-lg border border-dashed bg-muted/30 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="h-4 w-4 text-muted-foreground" /> Quem vendeu? (opcional)
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Vendedora</Label>
              <Select
                value={sellerId || "__none"}
                onValueChange={(v) => {
                  if (v === "__none") { setSellerId(""); setSellerCommission(0); return; }
                  setSellerId(v);
                  const s = sellers.find((x) => x.id === v);
                  if (s) setSellerCommission(Number(s.default_commission_percent) || 0);
                }}
              >
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Nenhuma</SelectItem>
                  {sellers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name} ({s.default_commission_percent}%)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {sellerId && (
              <div className="space-y-1">
                <Label className="text-xs">Comissão (%)</Label>
                <Input
                  type="number"
                  value={sellerCommission}
                  onChange={(e) => setSellerCommission(Number(e.target.value))}
                  min={0} max={100} step={0.5}
                />
                <p className="text-xs text-muted-foreground">
                  = {fmtCurrency(totals.sale * sellerCommission / 100)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label>Deseja adicionar alguma observação?</Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Observações opcionais sobre a venda"
          rows={3}
        />
      </div>
    </div>
  );
}

// ------------- product wizard (nested dialog) -------------

type ProductStep =
  | "type" | "supplier" | "description" | "price"
  | "commission" | "taxes" | "payment" | "invoice" | "summary";

const PRODUCT_STEP_ORDER: ProductStep[] = [
  "type", "supplier", "description", "price",
  "commission", "payment", "invoice", "summary",
];

function ProductWizard({
  initial, onCancel, onSave, onImportAi,
}: {
  initial: DraftProduct;
  onCancel: () => void;
  onSave: (p: DraftProduct) => void;
  onImportAi?: () => void;
}) {
  const { data: termsData } = useAgencySupplierTerms();
  const [data, setData] = useState<DraftProduct>(initial);
  const [step, setStep] = useState<ProductStep>("type");
  const [hadTerms, setHadTerms] = useState(false);

  const stepIndex = PRODUCT_STEP_ORDER.indexOf(step);
  const progress = ((stepIndex + 1) / PRODUCT_STEP_ORDER.length) * 100;

  const update = (patch: Partial<DraftProduct>) => setData((prev) => ({ ...prev, ...patch }));
  const { dialog: commissionConfirmDialog } = useCommissionSuggestion(data, update);

  const next = () => {
    let nextStep = PRODUCT_STEP_ORDER[stepIndex + 1];
    // skip invoice details if not required
    if (step === "payment" && !data.requires_invoice) nextStep = "summary";
    if (nextStep) setStep(nextStep);
  };
  const back = () => {
    let prevStep = PRODUCT_STEP_ORDER[stepIndex - 1];
    if (step === "summary" && !data.requires_invoice) prevStep = "payment";
    if (prevStep) setStep(prevStep);
  };

  const canAdvance = (): boolean => {
    switch (step) {
      case "type": return !!data.service_key;
      case "supplier": return true; // optional
      case "description": return (data.description || "").trim().length > 0;
      case "price": return Number(data.sale_price) > 0;
      case "commission": return !productCommissionMissing(data);
      case "taxes": return true;
      case "payment": return !!data.payment_rule;
      case "invoice": return true;
      case "summary": return true;
    }
  };

  // auto-fill expected date based on payment rule + days
  useEffect(() => {
    if (data.payment_rule === "manual") return;
    let base: string | null = null;
    const today = new Date().toISOString().split("T")[0];
    if (data.payment_rule === "after_sale" || data.payment_rule === "after_travel") base = today;
    else if (data.payment_rule === "after_invoice_issued" && data.invoice_issued_date) base = data.invoice_issued_date;
    else if (data.payment_rule === "after_invoice_sent" && data.invoice_sent_date) base = data.invoice_sent_date;
    if (base) {
      const [y, m, d] = base.split("-").map(Number);
      const expected = addDays(new Date(y, m - 1, d), Number(data.payment_days) || 0);
      const formatted = format(expected, "yyyy-MM-dd");
      if (formatted !== data.expected_date) {
        setData((prev) => ({ ...prev, expected_date: formatted }));
      }
    }
  }, [data.payment_rule, data.payment_days, data.invoice_issued_date, data.invoice_sent_date]);

  const taxes = Number(data.non_commissionable_taxes) || 0;
  const base = (Number(data.sale_price) || 0) - taxes;
  const commission = productCommission(data);

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Adicionar produto
          </DialogTitle>
          {onImportAi && <Button type="button" size="sm" variant="outline" className="mt-1 self-start" onClick={onImportAi}>
            <Sparkles className="h-4 w-4" /> Importar com IA
          </Button>}
          {commissionConfirmDialog}
          <Progress value={progress} className="h-1.5 mt-2" />
        </DialogHeader>

        <div className="min-h-[260px] py-2">
          {step === "type" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Qual produto ou serviço foi vendido?</h4>
              <p className="text-xs text-muted-foreground">Escolha do catálogo da agência ou crie um serviço pelo botão +.</p>
              <ServiceSelect
                value={data.service_key || (initial.description ? legacyServiceKey(data.product_type) : null)}
                onChange={(o) => update({ service_key: o.key, service_label: o.label, product_type: o.baseCategory })}
              />
            </div>
          )}

          {step === "supplier" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Quem é o fornecedor deste serviço?</h4>
              <p className="text-xs text-muted-foreground">
                Selecione um fornecedor estruturado para preencher comissão e regras automaticamente, ou digite livremente.
              </p>
              <SupplierSelector
                value={{ operator_id: data.operator_id ?? null, supplier_name: data.supplier_name || "" }}
                onChange={(v) => {
                  const patch: Partial<DraftProduct> = {
                    supplier_name: v.supplier_name,
                    operator_id: v.operator_id,
                  };
                  // auto-fill from agency_supplier_terms (only if not editing an already-set product)
                  if (v.operator_id && v.operator_id !== data.operator_id) {
                    const t = termsData?.byOperator.get(v.operator_id);
                    if (t) {
                      setHadTerms(true);
                      if (t.payment_rule && t.payment_rule !== "manual") patch.payment_rule = t.payment_rule as any;
                      if (t.payment_days != null) patch.payment_days = Number(t.payment_days);
                      patch.requires_invoice = !!t.requires_invoice;
                    } else {
                      setHadTerms(false);
                    }
                  }
                  update(patch);
                }}
              />
              {hadTerms && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-primary">
                  Aplicamos as regras comerciais deste fornecedor (comissão por serviço, recebimento e nota). Você pode ajustar apenas para esta venda.
                </div>
              )}
            </div>
          )}

          {step === "description" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Como deseja identificar este serviço?</h4>
              <p className="text-xs text-muted-foreground">
                Ex: Disney's Pop Century Resort, Seguro GTA Europa, Passagem aérea SP/Orlando.
              </p>
              <Input
                value={data.description || ""}
                onChange={(e) => update({ description: e.target.value })}
                placeholder="Nome do serviço"
                autoFocus
              />
            </div>
          )}

          {step === "price" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Qual foi o preço de venda deste serviço?</h4>
              <Input
                type="number"
                value={data.sale_price || ""}
                onChange={(e) => update({ sale_price: Number(e.target.value) })}
                placeholder="0,00"
                autoFocus
              />
            </div>
          )}

          {step === "commission" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Qual a comissão do fornecedor neste serviço?</h4>
              <SaleCommissionFields data={data} onPatch={update} />
            </div>
          )}

          {step === "payment" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Quando o fornecedor paga a comissão?</h4>
              <Select value={data.payment_rule} onValueChange={(v) => update({ payment_rule: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="after_sale">Após a venda</SelectItem>
                  <SelectItem value="after_travel">Após a viagem</SelectItem>
                  <SelectItem value="after_invoice_issued">Após emissão da NF</SelectItem>
                  <SelectItem value="after_invoice_sent">Após envio da NF</SelectItem>
                  <SelectItem value="manual">Data manual</SelectItem>
                </SelectContent>
              </Select>
              {data.payment_rule !== "manual" ? (
                <div className="space-y-2">
                  <Label>Prazo em dias</Label>
                  <Input
                    type="number"
                    value={data.payment_days}
                    onChange={(e) => update({ payment_days: Number(e.target.value) })}
                    placeholder="30"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Data prevista de recebimento</Label>
                  <Input
                    type="date"
                    value={data.expected_date || ""}
                    onChange={(e) => update({ expected_date: e.target.value })}
                  />
                </div>
              )}
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-sm">
                <input
                  type="checkbox"
                  id="requires_invoice_wizard"
                  checked={data.requires_invoice}
                  onChange={(e) => update({ requires_invoice: e.target.checked })}
                  className="h-4 w-4"
                />
                <Label htmlFor="requires_invoice_wizard" className="cursor-pointer text-sm font-normal">
                  Este fornecedor exige nota fiscal para pagamento da comissão
                </Label>
              </div>
            </div>
          )}

          {step === "invoice" && data.requires_invoice && (
            <div className="space-y-3">
              <h4 className="font-semibold">Qual é o status da nota fiscal?</h4>
              <Select value={data.invoice_status || "a_emitir"} onValueChange={(v) => update({ invoice_status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="a_emitir">A emitir</SelectItem>
                  <SelectItem value="emitida">Emitida</SelectItem>
                  <SelectItem value="enviada">Enviada</SelectItem>
                </SelectContent>
              </Select>
              {(data.invoice_status === "emitida" || data.invoice_status === "enviada") && (
                <>
                  <div className="space-y-2">
                    <Label>Número da nota</Label>
                    <Input
                      value={data.invoice_number || ""}
                      onChange={(e) => update({ invoice_number: e.target.value })}
                      placeholder="Nº da NF"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Data de emissão</Label>
                    <Input
                      type="date"
                      value={data.invoice_issued_date || ""}
                      onChange={(e) => update({ invoice_issued_date: e.target.value })}
                    />
                  </div>
                </>
              )}
              {data.invoice_status === "enviada" && (
                <div className="space-y-2">
                  <Label>Data de envio</Label>
                  <Input
                    type="date"
                    value={data.invoice_sent_date || ""}
                    onChange={(e) => update({ invoice_sent_date: e.target.value })}
                  />
                </div>
              )}
            </div>
          )}

          {step === "summary" && (
            <div className="space-y-3">
              <h4 className="font-semibold">Resumo do produto</h4>
              <div className="rounded-lg border divide-y text-sm">
                <Row k="Serviço" v={data.service_label || PRODUCT_TYPES[data.product_type]} />
                <Row k="Fornecedor" v={data.supplier_name || "—"} />
                <Row k="Descrição" v={data.description || "—"} />
                <Row k="Preço de venda" v={fmtCurrency(Number(data.sale_price))} />
                <Row k="Taxas não comissionáveis" v={fmtCurrency(taxes)} />
                <Row k="Base comissionável" v={fmtCurrency(base)} />
                <Row k="Comissão estimada" v={fmtCurrency(commission)} highlight />
                <Row k="Regra de recebimento" v={paymentRuleLabel(data.payment_rule)} />
                <Row k="Previsão de recebimento" v={data.expected_date ? format((() => { const [y,m,d]=data.expected_date!.split("-").map(Number); return new Date(y, m-1, d); })(), "dd/MM/yyyy") : "—"} />
                <Row k="Exige NF" v={data.requires_invoice ? "Sim" : "Não"} />
                {data.requires_invoice && (
                  <Row k="Status da NF" v={invoiceStatusLabel(data.invoice_status)} />
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-3">
          <div className="flex w-full items-center justify-between gap-2">
            <Button variant="ghost" onClick={stepIndex === 0 ? onCancel : back}>
              <ArrowLeft className="h-4 w-4 mr-1" /> {stepIndex === 0 ? "Cancelar" : "Voltar"}
            </Button>
            {step !== "summary" ? (
              <Button onClick={next} disabled={!canAdvance()}>
                Continuar <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={() => onSave(data)}>
                <Check className="h-4 w-4 mr-2" /> Adicionar produto
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v, highlight }: { k: string; v: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between p-3">
      <span className="text-xs text-muted-foreground">{k}</span>
      <span className={cn("text-sm font-medium", highlight && "text-primary")}>{v}</span>
    </div>
  );
}

function paymentRuleLabel(rule?: string) {
  switch (rule) {
    case "after_sale": return "Após a venda";
    case "after_travel": return "Após a viagem";
    case "after_invoice_issued": return "Após emissão da NF";
    case "after_invoice_sent": return "Após envio da NF";
    case "manual": return "Data manual";
    default: return "—";
  }
}
function invoiceStatusLabel(s?: string) {
  switch (s) {
    case "a_emitir": return "A emitir";
    case "emitida": return "Emitida";
    case "enviada": return "Enviada";
    default: return "—";
  }
}

