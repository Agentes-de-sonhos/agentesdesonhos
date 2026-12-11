import type { ProductType, SaleProductFormData } from "@/types/financial";
import { PRODUCT_TYPES } from "@/types/financial";
import { legacyServiceKey, validateSaleCommission } from "@/lib/supplierCommissionRules";

export const SALE_AI_MAX_FILES = 5;
export const SALE_AI_MAX_SERVICES = 5;
export const SALE_AI_MAX_PDF = 10 * 1024 * 1024;
export const SALE_AI_MAX_TEXT = 60000;

const TYPES: Record<string, ProductType> = {
  flight: "aereo", hotel: "hotel", car_rental: "locacao", transfer: "transfer",
  attraction: "atracao", insurance: "seguro", cruise: "cruzeiro", circuit: "outro", other: "outro",
};
const PAYMENT = new Set(["manual", "after_sale", "after_travel", "after_invoice_issued", "after_invoice_sent"]);
const INVOICE = new Set(["a_emitir", "emitida", "enviada"]);
export type ImportedSaleDraft = SaleProductFormData & {
  _tempId: string;
  sourceFile: string;
  supplierHint: string;
  invoiceRequirementKnown: boolean;
  priceKnown: boolean;
  costKnown: boolean;
  paymentDaysKnown: boolean;
};
export type SaleSupplierOption = { id: string; name: string; owner_agency_id: string | null };
const clean = (value: unknown, max = 180) => typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
const money = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000_000
    ? Math.round(value * 100) / 100 : null;
export const supplierKey = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, " ").trim().toLowerCase();
export function matchSaleSupplier(hint: string, suppliers: SaleSupplierOption[], ownerId: string | null) {
  const key = supplierKey(hint);
  if (!key) return undefined;
  const options = suppliers.filter(s => (!s.owner_agency_id || s.owner_agency_id === ownerId) && supplierKey(s.name) === key);
  const agency = options.filter(s => s.owner_agency_id && s.owner_agency_id === ownerId);
  const best = agency.length ? agency : options;
  return best.length === 1 ? best[0] : undefined;
}

export function strictSaleDate(value: unknown): string {
  const val = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return "";
  const date = new Date(val + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === val ? val : "";
}

export function normalizeSaleAiBlock(block: unknown, sourceFile: string, id: string): ImportedSaleDraft | null {
  if (!block || typeof block !== "object") return null;
  const b = block as Record<string, unknown>;
  const product_type = typeof b.type === "string" && Object.prototype.hasOwnProperty.call(TYPES, b.type) ? TYPES[b.type] : null;
  if (!product_type) return null;
  const f = (b.financial && typeof b.financial === "object" ? b.financial : {}) as Record<string, unknown>;
  const price = money(f.sale_price_brl), cost = money(f.supplier_cost_brl), taxes = money(f.non_commissionable_taxes_brl);
  const cv = money(f.commission_value);
  const ck = f.commission_kind === "none" ? "none" : f.commission_kind === "fixed" && cv !== null ? "fixed" : f.commission_kind === "percentage" && cv !== null && cv <= 100 ? "percentage" : null;
  const supplierHint = clean(f.supplier_name);
  const rule = clean(f.payment_rule);
  const number = clean(f.invoice_number, 80), issued = strictSaleDate(f.invoice_issued_date), sent = strictSaleDate(f.invoice_sent_date);
  const invoice = clean(f.invoice_status);
  const days = typeof f.payment_days === "number" && Number.isInteger(f.payment_days) && f.payment_days >= 0 && f.payment_days <= 3650 ? f.payment_days : null;
  const hasFiscalRecord = !!(number || issued || sent || invoice === "emitida" || invoice === "enviada");
  return {
    _tempId: id, sourceFile, supplierHint, invoiceRequirementKnown: typeof f.requires_invoice === "boolean" || hasFiscalRecord,
    priceKnown: price !== null, costKnown: cost !== null, paymentDaysKnown: days !== null,
    product_type, service_key: legacyServiceKey(product_type), service_label: PRODUCT_TYPES[product_type],
    description: clean(b.label) || PRODUCT_TYPES[product_type],
    supplier_name: supplierHint, operator_id: null, sale_price: price ?? 0, cost_price: cost ?? 0,
    non_commissionable_taxes: taxes ?? 0, commission_type: ck === "percentage" ? "percentage" : "fixed",
    commission_kind: ck, commission_value: ck === "none" ? 0 : cv ?? 0, commission_rule_source: ck ? "manual" : null,
    payment_rule: strictSaleDate(f.expected_date) ? "manual" : PAYMENT.has(rule) ? rule : "manual",
    payment_days: days ?? 0,
    expected_date: strictSaleDate(f.expected_date), requires_invoice: f.requires_invoice === true || hasFiscalRecord,
    invoice_status: INVOICE.has(invoice) ? invoice : "a_emitir",
    invoice_number: number, invoice_issued_date: issued, invoice_sent_date: sent,
  };
}

export function validateImportedSaleStep(d: ImportedSaleDraft, step: number): string | null {
  if (step === 0) {
    if (!d.service_key || !d.description?.trim() || !(d.sale_price > 0) || money(d.sale_price) === null)
      return "Informe o serviço, a descrição e o preço de venda em reais.";
    if (money(d.cost_price) === null) return "Informe um custo válido ou deixe o campo em branco.";
  }
  if (step === 1) return validateSaleCommission(d.commission_kind, d.commission_value, d.sale_price, d.non_commissionable_taxes);
  if (step === 2) {
    if (d.payment_rule !== "manual" && (!d.paymentDaysKnown || !Number.isInteger(d.payment_days) || d.payment_days < 0 || d.payment_days > 3650))
      return "Informe um prazo válido de 0 a 3650 dias.";
    if (d.invoiceRequirementKnown && !d.requires_invoice && d.payment_rule.startsWith("after_invoice"))
      return "Se não exige nota, escolha outra regra de recebimento.";
  }
  if (step === 3) {
    if (!d.invoiceRequirementKnown) return "Confirme se o fornecedor exige nota fiscal.";
    if (!d.requires_invoice && d.payment_rule.startsWith("after_invoice"))
      return "Se não exige nota, volte a Recebimento e escolha outra regra.";
    if (d.requires_invoice && d.invoice_issued_date && d.invoice_sent_date && d.invoice_sent_date < d.invoice_issued_date)
      return "A data de envio da nota não pode ser anterior à emissão.";
  }
  return null;
}

export function saleDraftPayload(d: ImportedSaleDraft): SaleProductFormData {
  const { _tempId, sourceFile, supplierHint, invoiceRequirementKnown, priceKnown, costKnown, paymentDaysKnown, ...data } = d;
  if (!data.requires_invoice) {
    data.invoice_status = "dispensada";
    data.invoice_number = "";
    data.invoice_issued_date = "";
    data.invoice_sent_date = "";
  }
  return data;
}
