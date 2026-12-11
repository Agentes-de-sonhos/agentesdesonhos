import { useState, useEffect, useRef, type ReactNode } from 'react';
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
const PANEL = 'space-y-3 rounded-xl border p-3.5 sm:p-4';
const SUMMARY = 'grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-3';
const FIELDS = 'grid gap-x-4 gap-y-3 sm:grid-cols-2';
const ACTIONS = 'flex flex-wrap items-center justify-center gap-2 pt-1';
const FIELD = 'min-w-0 space-y-1';

function DetailValue({ label, children, highlight }: { label: string; children: ReactNode; highlight?: boolean }) {
  return <div className="min-w-0">
    <dt className="text-xs leading-snug text-muted-foreground">{label}</dt>
    <dd className={cn('mt-0.5 break-words font-medium leading-snug', highlight && 'font-semibold text-primary')}>{children}</dd>
  </div>;
}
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
  const contentRef = useRef<HTMLDivElement>(null);
  const changeStep = (next: number) => {
    setStep(next);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };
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
      <DialogContent className="flex max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-h-[calc(100dvh_-_3rem)]">
        <div className="shrink-0 space-y-3 px-3.5 pb-3 pt-4 sm:px-5 sm:pt-5">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle>Detalhes da entrada</DialogTitle>
            <DialogDescription className="break-words">{entry.sale?.client_name || 'Venda'} · {p.service_label || PRODUCT_TYPES[p.product_type] || p.product_type}</DialogDescription>
          </DialogHeader>
          <nav aria-label="Etapas da entrada">
          <ol className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {STEPS.map((label, i) => <li key={label} className="min-w-0">
              <button type="button" aria-current={step === i ? 'step' : undefined} onClick={() => changeStep(i)}
                className={cn('flex w-full min-w-0 flex-col items-center gap-1 rounded-2xl border px-1 py-1.5 text-[11px] font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-1 sm:h-10 sm:flex-row sm:justify-center sm:gap-2 sm:rounded-full sm:px-3 sm:py-0 sm:text-xs',
                  step === i ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/60')}>
                <span className={cn('inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold', step === i ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>{i + 1}</span>
                <span className="min-w-0 text-center sm:truncate">{label}</span>
              </button>
            </li>)}
          </ol>
          </nav>
        </div>
        <div ref={contentRef} className="min-h-0 overflow-y-auto overscroll-contain px-3.5 pb-3 sm:px-5" data-income-stage-body>
        {step === 0 && <section className={PANEL} aria-labelledby="income-sale-heading">
          <h3 id="income-sale-heading" className="text-sm font-semibold">Venda e comissão</h3>
          <dl className={SUMMARY}>
            <DetailValue label="Destino">{entry.sale?.destination || 'Não informado'}</DetailValue>
            <DetailValue label="Fornecedor">{p.supplier_name || 'Não informado'}</DetailValue>
            <DetailValue label="Valor da venda do serviço">{money(p.sale_price)}</DetailValue>
            <DetailValue label="Taxas não comissionáveis">{money(p.non_commissionable_taxes)}</DetailValue>
            <DetailValue label="Regra da comissão">{p.commission_type === 'percentage' ? `${p.commission_value}%` : `Valor fixo: ${money(p.commission_value)}`}</DetailValue>
            <DetailValue label="Comissão prevista" highlight>{money(entry.amount)}</DetailValue>
          </dl>
          <div className="space-y-1 rounded-lg bg-muted/45 px-3 py-2">
            {p.description && <p className="whitespace-pre-wrap break-words text-sm leading-snug">{p.description}</p>}
            <p className="text-xs leading-snug text-muted-foreground">Pagamento: {RULES[p.payment_rule] || 'Data manual'}{p.payment_days > 0 ? ` · ${p.payment_days} dias` : ''}</p>
          </div>
          <div className={FIELD}>
            <Label htmlFor="income-notes">Observações da comissão</Label>
            <Textarea id="income-notes" rows={2} className="min-h-[3.25rem] resize-y" placeholder="Adicione uma observação, se precisar" value={notes} onChange={e => setNotes(e.target.value)} disabled={!canManage} />
          </div>
          {canManage && <div className={cn(ACTIONS, 'sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:justify-items-center')}>
            <Button type="button" className="sm:col-start-2" disabled={disabled} onClick={() => mutation.mutate({ id: p.id, values: { internal_notes: notes || null } })}>
              <Check aria-hidden="true" />Salvar observações
            </Button>
            {onEditSale && <Button type="button" variant="outline" className="max-w-full whitespace-normal text-center sm:col-start-3 sm:justify-self-end sm:px-2 md:whitespace-nowrap" disabled={disabled} onClick={onEditSale}>
              <Pencil aria-hidden="true" />Editar venda e comissão
            </Button>}
          </div>}
        </section>}
        {step === 1 && <section className={PANEL} aria-labelledby="income-receipt-heading">
          <h3 id="income-receipt-heading" className="text-sm font-semibold">Recebimento</h3>
          <dl className={SUMMARY}>
            <DetailValue label="Status">{status === 'cancelled' ? 'Cancelada' : status === 'received' ? 'Recebida' : status === 'partial' ? 'Parcial' : 'A receber'}</DetailValue>
            <DetailValue label="Data prevista">{dateLabel(entry.expected_date)}</DetailValue>
            <DetailValue label="Valor recebido">{money(entry.received_amount || 0)}</DetailValue>
            <DetailValue label="Saldo pendente" highlight>{money(getIncomeRemainingAmount(entry))}</DetailValue>
            {recordedDate && <DetailValue label="Data já registrada">{dateLabel(recordedDate)}</DetailValue>}
          </dl>
          {entry.amount === 0 && <p className="text-xs text-muted-foreground">Serviço sem comissão a receber; a nota fiscal continua disponível quando exigida.</p>}
          {canEditReceipt && <form className="space-y-3 border-t pt-3" onSubmit={e => { e.preventDefault(); saveReceipt(); }}>
            <div className={FIELDS}>
              {status !== 'cancelled' && <div className={FIELD}>
                <Label htmlFor="receipt-amount">{editingTotal ? 'Valor total recebido' : 'Valor recebido agora'}</Label>
                <Input id="receipt-amount" type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={disabled} placeholder="0,00" />
              </div>}
              <div className={FIELD}><Label htmlFor="receipt-date">Data do recebimento</Label><Input id="receipt-date" type="date" value={date} onChange={e => setDateOverride(e.target.value)} disabled={disabled} required /></div>
            </div>
            {received > 0 && remaining > 0 && status !== 'cancelled' && <p className="text-xs text-muted-foreground">
              {editingTotal ? 'Este valor substitui o total registrado.' : 'Preencha o valor só para registrar um novo pagamento. Em branco, você pode corrigir apenas a data já registrada.'}
            </p>}
            <div className={ACTIONS}>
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
        {step === 2 && <section className={PANEL} aria-labelledby="income-invoice-heading">
          <h3 id="income-invoice-heading" className="text-sm font-semibold">Nota fiscal</h3>
          <div className={FIELDS}>
          <div className={FIELD}><Label htmlFor="invoice-status">Status da nota fiscal</Label><Select value={invoice.status} onValueChange={v => setInvoice({ ...invoice, status: v })} disabled={!canManage}><SelectTrigger id="invoice-status"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(INVOICE_LABELS).map(([k,v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div className={FIELD}><Label htmlFor="invoice-number">Número da nota</Label><Input id="invoice-number" value={invoice.number} onChange={e => setInvoice({ ...invoice, number: e.target.value })} disabled={!canManage} /></div>
          <div className={FIELD}><Label htmlFor="invoice-issued">Data de emissão</Label><Input id="invoice-issued" type="date" value={invoice.issued} onChange={e => setInvoice({ ...invoice, issued: e.target.value })} disabled={!canManage} /></div>
          <div className={FIELD}><Label htmlFor="invoice-sent">Data de envio</Label><Input id="invoice-sent" type="date" value={invoice.sent} onChange={e => setInvoice({ ...invoice, sent: e.target.value })} disabled={!canManage} /></div></div>
          {untracked && <p className="text-xs text-muted-foreground">Este serviço não exige nota fiscal, por isso aparece como dispensada. Para controlar uma nota, escolha outro status.</p>}
          {canManage && <div className={ACTIONS}><Button type="button" disabled={disabled || untracked} onClick={saveInvoice}><Check aria-hidden="true" />Salvar nota fiscal</Button></div>}
        </section>}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-t px-3.5 py-2.5 sm:gap-2 sm:px-5 sm:py-3" data-income-stage-footer>
          <Button variant="ghost" size="sm" aria-label="Voltar etapa" disabled={step === 0} onClick={() => changeStep(step - 1)}>
            Voltar<span className="hidden sm:inline">etapa</span>
          </Button>
          <span aria-live="polite" className="whitespace-nowrap text-xs text-muted-foreground">Etapa {step + 1} de {STEPS.length}</span>
          {step < STEPS.length - 1
            ? <Button variant="outline" size="sm" aria-label="Próxima etapa" onClick={() => changeStep(step + 1)}>Próxima<span className="hidden sm:inline">etapa</span></Button>
            : <Button variant="outline" size="sm" aria-label="Fechar detalhes" onClick={onClose}>Fechar<span className="hidden sm:inline">detalhes</span></Button>}
        </div>
      </DialogContent>
    </Dialog>
    <AlertDialog open={cancel} onOpenChange={setCancel}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Cancelar recebimento?</AlertDialogTitle><AlertDialogDescription>O valor recebido será zerado e a data removida. A venda e a nota fiscal serão preservadas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Voltar</AlertDialogCancel><AlertDialogAction disabled={disabled} onClick={e => { e.preventDefault(); cancelReceipt(); }}>Confirmar cancelamento</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
