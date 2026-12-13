import { getIncomeStatus, getIncomeRemainingAmount, isIncomeOverdue } from '@/lib/financialMonthSummary';
import { isInMonth } from '@/utils/monthFilter';

export const INVOICE_LABELS: Record<string, string> = {
  a_emitir: 'A emitir', emitida: 'Emitida', enviada: 'Enviada', dispensada: 'Dispensada',
};
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export interface UnifiedIncome {
  id: string; user_id: string; sale_id: string | null; sale_product_id?: string | null;
  amount: number; received_amount?: number; received_date?: string | null;
  entry_date: string; expected_date?: string | null; status: string; source?: string;
  notes?: string | null; payment_method: string; sale?: any; product?: any;
}
// Existing automatic amounts are authoritative. Virtual rows keep zero-commission
// services (and their invoices) visible without inserting a second income record.
export function buildUnifiedIncome(incomes: any[], products: any[], sales: any[]): UnifiedIncome[] {
  const byProduct = new Map(products.map(p => [p.id, p]));
  const bySale = new Map(sales.map(s => [s.id, s]));
  const linked = new Set(incomes.filter(e => e.source === 'auto').map(e => e.sale_product_id));
  const entries = incomes.map(e => ({ ...e, product: e.source === 'auto' ? byProduct.get(e.sale_product_id) : undefined }));
  for (const p of products) {
    if (linked.has(p.id)) continue;
    const amount = Math.round((p.commission_type === 'percentage'
      ? Math.max(Number(p.sale_price) - Number(p.non_commissionable_taxes || 0), 0) * Number(p.commission_value || 0) / 100
      : Number(p.commission_value || 0)) * 100) / 100;
    const received = Math.min(Math.max(Number(p.received_amount || 0), 0), Math.max(amount, 0));
    const sale = p.sale || bySale.get(p.sale_id);
    entries.push({ id: `product:${p.id}`, user_id: p.user_id, sale_id: p.sale_id, sale_product_id: p.id,
      source: 'auto', amount: Math.max(amount, 0), received_amount: received, received_date: p.received_date,
      expected_date: p.expected_date, entry_date: p.received_date || p.expected_date || sale?.sale_date || p.created_at?.slice(0, 10) || localToday(),
      status: p.commission_status === 'cancelado' ? 'cancelled' : amount > 0 && received >= amount ? 'received' : received > 0 ? 'partial' : 'pending',
      notes: p.description, payment_method: 'pix', sale, product: p });
  }
  return entries;
}
export function incomeInMonth(e: UnifiedIncome, month: number, year: number) {
  if (e.expected_date || e.received_date) return isInMonth(e.expected_date, month, year) || isInMonth(e.received_date, month, year);
  // Manual entries belong to their own date; only sale-driven rows fall back to the sale date.
  return isInMonth(e.source === 'auto' ? e.sale?.sale_date || e.entry_date : e.entry_date, month, year);
}
export function requiresInvoice(e: UnifiedIncome) { return !!e.product?.requires_invoice; }
export function pendingInvoice(e: UnifiedIncome) {
  return requiresInvoice(e) && getIncomeStatus(e) !== 'cancelled' && ['a_emitir', 'emitida'].includes(e.product.invoice_status || 'a_emitir');
}
export function matchesIncome(e: UnifiedIncome, search: string, invoice: string) {
  const text = [e.sale?.client_name, e.sale?.destination, e.notes, e.product?.supplier_name, e.product?.description, e.product?.service_label, e.product?.invoice_number].join(' ').toLocaleLowerCase('pt-BR');
  if (!text.includes(search.toLocaleLowerCase('pt-BR'))) return false;
  if (invoice === 'pending') return pendingInvoice(e);
  if (invoice === 'all') return true;
  if (!requiresInvoice(e) || getIncomeStatus(e) === 'cancelled') return false;
  return invoice === 'required' || (e.product.invoice_status || 'a_emitir') === invoice;
}
export function receiptValues(e: UnifiedIncome, amount: number, date: string, mode: 'add' | 'edit' | 'date' | 'cancel') {
  if (mode === 'cancel') return { received_amount: 0, received_date: null };
  if (!date) throw new Error('Informe a data do recebimento.');
  if (mode === 'date') return { received_amount: Number(e.received_amount || 0), received_date: date };
  if (getIncomeStatus(e) === 'cancelled') throw new Error('A comissão está cancelada.');
  const total = mode === 'add' ? Number(e.received_amount || 0) + amount : amount;
  if (!Number.isFinite(amount) || amount <= 0 || total > Number(e.amount) + 0.001) throw new Error('Informe um valor válido, até o total da comissão.');
  return { received_amount: Math.round(total * 100) / 100, received_date: date };
}
// A blank new payment on a partial entry is a date-only correction. Do not
// send the accumulated amount on that path: it is not being edited.
export function receiptFormValues(entry: UnifiedIncome, rawAmount: string, date: string, editingTotal: boolean) {
  const received = Number(entry.received_amount || 0);
  const value = Number(rawAmount);
  const dateOnly = received > 0 && (getIncomeStatus(entry) === 'cancelled'
    || (!editingTotal && !rawAmount.trim()) || (editingTotal && value === received));
  if (dateOnly) {
    if (!date) throw new Error('Informe a data do recebimento.');
    return date === entry.received_date?.slice(0, 10) ? null : { received_date: date };
  }
  return receiptValues(entry, value, date, editingTotal ? 'edit' : 'add');
}
export function invoiceValues(product: any, status: string, today: string) {
  if (!product?.requires_invoice || !INVOICE_LABELS[status]) throw new Error('Este serviço não permite atualizar a nota fiscal.');
  return { invoice_status: status,
    ...(status === 'emitida' || status === 'enviada' ? { invoice_issued_date: product.invoice_issued_date || today } : {}),
    ...(status === 'enviada' ? { invoice_sent_date: product.invoice_sent_date || today } : {}),
  };
}
export function normalizeFinancialTab(params: URLSearchParams) {
  const next = new URLSearchParams(params);
  if (['comissoes', 'notas-fiscais'].includes(next.get('tab') || '')) {
    if (next.get('tab') === 'notas-fiscais') next.set('nf', 'required');
    else next.set('origem', 'comissoes');
    next.set('tab', 'entradas');
  }
  return next;
}

export function manualIncomeValues(form: { sale_id: string | null; amount: number; entry_date: string; payment_method: string; notes: string; status: string; expected_date: string }, original?: UnifiedIncome) {
  const sameState = !!original && getIncomeStatus(original) === form.status;
  if (sameState && form.status === 'partial' && form.amount < Number(original.received_amount || 0)) throw new Error('O total da entrada não pode ser menor que o valor já recebido.');
  return { sale_id: form.sale_id || null, amount: form.amount, entry_date: form.entry_date, payment_method: form.payment_method,
    notes: form.notes || undefined, status: form.status,
    expected_date: form.status === 'pending' ? form.expected_date || form.entry_date : sameState ? original.expected_date : null,
    received_amount: sameState && !(form.status === 'received' && form.amount !== Number(original.amount)) ? original.received_amount : form.status === 'received' ? form.amount : 0,
    received_date: sameState && !(form.status === 'received' && form.entry_date !== original.entry_date) ? original.received_date : form.status === 'received' ? form.entry_date : null };
}
export function invoiceEditorValues(product: any, status: string, number: string, issued: string, sent: string) {
  // Status shortcut supplies dates; explicit editor fields must honor clearing.
  if (!product || !INVOICE_LABELS[status]) throw new Error('Este serviço não permite atualizar a nota fiscal.');
  // A service that never asked for an invoice shows as "Dispensada"; picking any
  // other status is the explicit choice that starts requiring the invoice.
  const enable = !product.requires_invoice;
  if (enable && status === 'dispensada') throw new Error('Este serviço não exige nota fiscal. Escolha outro status para passar a controlar a nota.');
  if (issued && sent && sent < issued) throw new Error('A data de envio não pode ser anterior à emissão.');
  return { ...(enable ? { requires_invoice: true } : {}), invoice_status: status, invoice_number: number.trim() || null, invoice_issued_date: issued || null, invoice_sent_date: sent || null };
}
// List columns: a service without invoice requirement is shown as "Dispensada";
// manual entries have no invoice at all (null).
export function invoiceDisplayStatus(e: UnifiedIncome): string | null {
  if (!e.product) return null;
  return requiresInvoice(e) ? (e.product.invoice_status || 'a_emitir') : 'dispensada';
}
export type ReceiptKey = 'received' | 'pending' | 'partial' | 'overdue' | 'cancelled';
export const RECEIPT_LABELS: Record<ReceiptKey, string> = { received: 'Recebido', pending: 'A receber', partial: 'Parcial', overdue: 'Atrasado', cancelled: 'Cancelado' };
// Received entries show when the money arrived; everything else shows the
// expected date. The pending balance appears only after a partial receipt.
export function receiptDisplay(e: UnifiedIncome, today: string) {
  const status = getIncomeStatus(e);
  const remaining = getIncomeRemainingAmount(e);
  const key: ReceiptKey = status === 'cancelled' ? 'cancelled' : isIncomeOverdue(e, today) ? 'overdue' : (status as ReceiptKey);
  const settled = status === 'received';
  const date = status === 'cancelled' ? null : settled ? (e.received_date || e.entry_date) : (e.expected_date || (e.source === 'auto' ? null : e.entry_date));
  return { key, dateLabel: settled ? 'Recebido em' : 'Previsto para', date: date ? String(date).slice(0, 10) : null,
    balance: status === 'partial' && remaining > 0 ? remaining : null };
}
