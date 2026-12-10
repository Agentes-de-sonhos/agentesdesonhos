import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useIncomeActions } from '@/hooks/useIncomeActions';
import { UnifiedIncome, localToday, INVOICE_LABELS, receiptValues, receiptFormValues, invoiceEditorValues, invoiceDisplayStatus } from '@/lib/unifiedIncome';
import { getIncomeStatus, getIncomeRemainingAmount } from '@/lib/financialMonthSummary';
import { PRODUCT_TYPES } from '@/types/financial';
import { toast } from 'sonner';
import { Check, Pencil, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const money = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateLabel = (v?: string) => v ? v.slice(0, 10).split('-').reverse().join('/') : 'Não informada';
const RULES: Record<string, string> = { after_sale: 'Após a venda', after_travel: 'Após a viagem', after_invoice_issued: 'Após emissão da nota', after_invoice_sent: 'Após envio da nota', manual: 'Data manual' };
export type IncomeDialogFocus = 'all' | 'receipt' | 'invoice';
const STEPS = ['Venda e comissão', 'Recebimento', 'Nota fiscal'];
export function IncomeDetailsDialog({ entry, onClose, canManage, focus = 'all', onEditSale }: { entry: UnifiedIncome; onClose: () => void; canManage: boolean; focus?: IncomeDialogFocus; onEditSale?: () => void }) {
  const p = entry.product;
  const mutation = useIncomeActions();
  const received = Number(entry.received_amount || 0);
  const remaining = getIncomeRemainingAmount(entry);
  const status = getIncomeStatus(entry);
  const recordedDate = entry.received_date?.slice(0, 10);
  const defaultDate = recordedDate || localToday();
  const [correctTotal, setCorrectTotal] = useState(false);
  const editingTotal = received > 0 && (correctTotal || remaining === 0);
  const [amount, setAmount] = useState(() => editingTotal ? String(received) : '');
  const [dateOverride, setDateOverride] = useState<string | null>(null);
  const date = dateOverride ?? (editingTotal || !amount.trim() ? defaultDate : localToday());
  const [cancel, setCancel] = useState(false);
  const [step, setStep] = useState(() => focus === 'receipt' ? 1 : focus === 'invoice' ? 2 : 0);
  const [invoice, setInvoice] = useState({ status: invoiceDisplayStatus(entry), number: p.invoice_number || '', issued: p.invoice_issued_date || '', sent: p.invoice_sent_date || '' });
  const [notes, setNotes] = useState(p.internal_notes || '');
  useEffect(() => { setInvoice({ status: invoiceDisplayStatus(entry), number: p.invoice_number || '', issued: p.invoice_issued_date || '', sent: p.invoice_sent_date || '' }); }, [p.invoice_status, p.requires_invoice, p.invoice_number, p.invoice_issued_date, p.invoice_sent_date]);
  useEffect(() => {
    setAmount(editingTotal ? String(received) : '');
    setDateOverride(null);
  }, [editingTotal, received, defaultDate]);
  const saveReceipt = () => {
    if (disabled) return;
    try {
      const values = receiptFormValues(entry, amount, date, editingTotal);
      if (!values) return;
      mutation.mutate({ id: p.id, values });
    } catch (e) { toast.error((e as Error).message); }
  };
  const cancelReceipt = () => {
    if (disabled) return;
    mutation.mutate({ id: p.id, values: receiptValues(entry, 0, '', 'cancel') }, { onSuccess: () => setCancel(false) });
  };
  const saveInvoice = () => {
    try { mutation.mutate({ id: p.id, values: invoiceEditorValues(p, invoice.status, invoice.number, invoice.issued, invoice.sent) }, { onSuccess: () => { if (focus === 'invoice') onClose(); } }); }
    catch (e) { toast.error((e as Error).message); }
  };
  const disabled = !canManage || mutation.isPending;
  const canEditReceipt = canManage && (status !== 'cancelled' ? entry.amount > 0 : received > 0);
  const isDateOnly = received > 0 && (status === 'cancelled' || (!editingTotal && !amount.trim()) || (editingTotal && Number(amount) === received));
  const receiptDirty = isDateOnly ? !!date && date !== recordedDate : !!date && !!amount.trim() && Number(amount) > 0;
  const untracked = !p.requires_invoice && invoice.status === 'dispensada';
  return <>
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Detalhes da entrada</DialogTitle><DialogDescription>{entry.sale?.client_name || 'Venda'} · {p.service_label || PRODUCT_TYPES[p.product_type] || p.product_type}</DialogDescription></DialogHeader>
        <nav aria-label="Etapas da entrada">
          <ol className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {STEPS.map((label, i) => <li key={label} className="min-w-0">
              <button type="button" aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}
                className={cn('flex w-full min-w-0 flex-col items-center gap-1 rounded-2xl border px-1.5 py-2 text-[11px] font-medium leading-tight transition-colors sm:h-10 sm:flex-row sm:justify-center sm:gap-2 sm:rounded-full sm:px-3 sm:py-0 sm:text-xs',
                  step === i ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/60')}>
                <span className={cn('inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold', step === i ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>{i + 1}</span>
                <span className="min-w-0 text-center sm:truncate">{label}</span>
              </button>
            </li>)}
          </ol>
        </nav>
        {step === 0 && <section className="rounded-xl border p-4 space-y-3 sm:min-h-[21rem]">
          <h3 className="font-semibold">Venda e comissão</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground">Destino</dt><dd>{entry.sale?.destination || 'Não informado'}</dd></div>
            <div><dt className="text-muted-foreground">Fornecedor</dt><dd>{p.supplier_name || 'Não informado'}</dd></div>
            <div><dt className="text-muted-foreground">Valor da venda do serviço</dt><dd>{money(p.sale_price)}</dd></div>
            <div><dt className="text-muted-foreground">Taxas não comissionáveis</dt><dd>{money(p.non_commissionable_taxes)}</dd></div>
            <div><dt className="text-muted-foreground">Regra da comissão</dt><dd>{p.commission_type === 'percentage' ? `${p.commission_value}%` : `Valor fixo: ${money(p.commission_value)}`}</dd></div>
            <div><dt className="text-muted-foreground">Comissão prevista</dt><dd className="font-semibold text-primary">{money(entry.amount)}</dd></div>
          </dl>
          {p.description && <p className="text-sm whitespace-pre-wrap">{p.description}</p>}
          <p className="text-xs text-muted-foreground">Pagamento: {RULES[p.payment_rule] || 'Data manual'}{p.payment_days > 0 ? ` · ${p.payment_days} dias` : ''}</p>
          <Label htmlFor="income-notes">Observações da comissão</Label>
          <Textarea id="income-notes" value={notes} onChange={e => setNotes(e.target.value)} disabled={!canManage} />
          {canManage && <div className="grid justify-items-center gap-2 pt-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
            <Button type="button" size="sm" className="sm:col-start-2" disabled={disabled} onClick={() => mutation.mutate({ id: p.id, values: { internal_notes: notes || null } })}>
              <Check aria-hidden="true" />Salvar observações
            </Button>
            {onEditSale && <Button type="button" size="sm" variant="outline" className="h-auto min-h-9 max-w-full whitespace-normal py-1.5 text-center sm:col-start-3 sm:justify-self-end sm:px-2" disabled={disabled} onClick={onEditSale}>
              <Pencil aria-hidden="true" />Editar venda e comissão
            </Button>}
          </div>}
        </section>}
        {step === 1 && <section className="rounded-xl border p-4 space-y-3" aria-label="Recebimento">
          <h3 className="font-semibold">Recebimento</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground">Status</dt><dd>{getIncomeStatus(entry) === 'cancelled' ? 'Cancelada' : getIncomeStatus(entry) === 'received' ? 'Recebida' : getIncomeStatus(entry) === 'partial' ? 'Parcial' : 'A receber'}</dd></div>
            <div><dt className="text-muted-foreground">Data prevista</dt><dd>{dateLabel(entry.expected_date)}</dd></div>
            <div><dt className="text-muted-foreground">Valor recebido</dt><dd>{money(entry.received_amount || 0)}</dd></div>
            <div><dt className="text-muted-foreground">Saldo pendente</dt><dd>{money(getIncomeRemainingAmount(entry))}</dd></div>
            <div><dt className="text-muted-foreground">Data do recebimento</dt><dd>{dateLabel(entry.received_date)}</dd></div>
          </dl>
          {entry.amount === 0 && <p className="text-xs text-muted-foreground">Serviço sem comissão a receber; a nota fiscal continua disponível quando exigida.</p>}
          {canEditReceipt && <form className="space-y-3 border-t pt-3" onSubmit={e => { e.preventDefault(); saveReceipt(); }}>
            <div className="grid gap-3 sm:grid-cols-2">
              {status !== 'cancelled' && <div>
                <Label htmlFor="receipt-amount">{editingTotal ? 'Valor total recebido' : 'Valor recebido agora'}</Label>
                <Input id="receipt-amount" type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={disabled} placeholder="0,00" />
              </div>}
              <div><Label htmlFor="receipt-date">Data do recebimento</Label><Input id="receipt-date" type="date" value={date} onChange={e => setDateOverride(e.target.value)} disabled={disabled} required /></div>
            </div>
            {received > 0 && remaining > 0 && status !== 'cancelled' && <p className="text-xs text-muted-foreground">
              {editingTotal ? 'Este valor substitui o total registrado.' : 'Preencha o valor só para registrar um novo pagamento. Em branco, você pode corrigir apenas a data já registrada.'}
            </p>}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {received > 0 && <Button type="button" variant="outline" disabled={disabled} onClick={() => setCancel(true)}>
                <X aria-hidden="true" />Cancelar recebimento
              </Button>}
              <Button type="submit" disabled={disabled || !receiptDirty}>
                <Check aria-hidden="true" />{received > 0 ? 'Salvar recebimento' : 'Registrar recebimento'}
              </Button>
            </div>
            {received > 0 && remaining > 0 && status !== 'cancelled' && <div className="flex justify-center">
              <Button type="button" variant="link" size="sm" disabled={disabled} onClick={() => setCorrectTotal(v => !v)}>{editingTotal ? 'Registrar novo valor' : 'Corrigir valor já recebido'}</Button>
            </div>}
          </form>}
        </section>}
        {step === 2 && <section className="rounded-xl border p-4 space-y-3 sm:min-h-[21rem]" aria-label="Nota fiscal">
          <h3 className="font-semibold">Nota fiscal</h3>
          <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="invoice-status">Status da nota fiscal</Label><Select value={invoice.status} onValueChange={v => setInvoice({ ...invoice, status: v })} disabled={!canManage}><SelectTrigger id="invoice-status"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(INVOICE_LABELS).map(([k,v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="invoice-number">Número da nota</Label><Input id="invoice-number" value={invoice.number} onChange={e => setInvoice({ ...invoice, number: e.target.value })} disabled={!canManage} /></div>
          <div><Label htmlFor="invoice-issued">Data de emissão</Label><Input id="invoice-issued" type="date" value={invoice.issued} onChange={e => setInvoice({ ...invoice, issued: e.target.value })} disabled={!canManage} /></div>
          <div><Label htmlFor="invoice-sent">Data de envio</Label><Input id="invoice-sent" type="date" value={invoice.sent} onChange={e => setInvoice({ ...invoice, sent: e.target.value })} disabled={!canManage} /></div></div>
          {untracked && <p className="text-xs text-muted-foreground">Este serviço não exige nota fiscal, por isso aparece como dispensada. Para controlar uma nota, escolha outro status.</p>}
          {canManage && <div className="flex justify-center"><Button disabled={disabled || untracked} onClick={saveInvoice}>Salvar nota fiscal</Button></div>}
        </section>}
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Voltar etapa</Button>
          <span className="text-xs text-muted-foreground">Etapa {step + 1} de {STEPS.length}</span>
          {step < STEPS.length - 1 ? <Button onClick={() => setStep(step + 1)}>Próxima etapa</Button> : <Button onClick={onClose}>Fechar detalhes</Button>}
        </div>
      </DialogContent>
    </Dialog>
    <AlertDialog open={cancel} onOpenChange={setCancel}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Cancelar recebimento?</AlertDialogTitle><AlertDialogDescription>O valor recebido será zerado e a data removida. A venda e a nota fiscal serão preservadas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Voltar</AlertDialogCancel><AlertDialogAction disabled={disabled} onClick={e => { e.preventDefault(); cancelReceipt(); }}>Confirmar cancelamento</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
