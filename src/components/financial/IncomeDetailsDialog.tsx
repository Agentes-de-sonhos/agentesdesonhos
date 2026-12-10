import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useIncomeActions } from '@/hooks/useIncomeActions';
import { UnifiedIncome, localToday, INVOICE_LABELS, receiptValues, invoiceEditorValues, invoiceDisplayStatus } from '@/lib/unifiedIncome';
import { getIncomeStatus, getIncomeRemainingAmount } from '@/lib/financialMonthSummary';
import { PRODUCT_TYPES } from '@/types/financial';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const money = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateLabel = (v?: string) => v ? v.slice(0, 10).split('-').reverse().join('/') : 'Não informada';
const RULES: Record<string, string> = { after_sale: 'Após a venda', after_travel: 'Após a viagem', after_invoice_issued: 'Após emissão da nota', after_invoice_sent: 'Após envio da nota', manual: 'Data manual' };
export type IncomeDialogFocus = 'all' | 'receipt' | 'invoice';
const TITLES: Record<IncomeDialogFocus, string> = { all: 'Detalhes da entrada', receipt: 'Recebimento da comissão', invoice: 'Nota fiscal' };
const STEPS = ['Venda e comissão', 'Recebimento', 'Nota fiscal'];
export function IncomeDetailsDialog({ entry, onClose, canManage, focus = 'all' }: { entry: UnifiedIncome; onClose: () => void; canManage: boolean; focus?: IncomeDialogFocus }) {
  const p = entry.product;
  const mutation = useIncomeActions();
  // The receipt-only window opens straight on the action that applies.
  const [mode, setMode] = useState<'add' | 'edit' | null>(() => focus !== 'receipt' || !canManage || getIncomeStatus(entry) === 'cancelled' || entry.amount <= 0 ? null
    : getIncomeRemainingAmount(entry) > 0 ? 'add' : 'edit');
  const [amount, setAmount] = useState(getIncomeRemainingAmount(entry) > 0 ? getIncomeRemainingAmount(entry) : Number(entry.received_amount || 0));
  const [date, setDate] = useState(entry.received_date || localToday());
  const [cancel, setCancel] = useState(false);
  // The full record is a three-step guide; the pencils open a single panel.
  const [step, setStep] = useState(0);
  const guided = focus === 'all';
  const [invoice, setInvoice] = useState({ status: invoiceDisplayStatus(entry), number: p.invoice_number || '', issued: p.invoice_issued_date || '', sent: p.invoice_sent_date || '' });
  const [notes, setNotes] = useState(p.internal_notes || '');
  useEffect(() => { setInvoice({ status: invoiceDisplayStatus(entry), number: p.invoice_number || '', issued: p.invoice_issued_date || '', sent: p.invoice_sent_date || '' }); }, [p.invoice_status, p.requires_invoice, p.invoice_number, p.invoice_issued_date, p.invoice_sent_date]);
  const saveReceipt = (action: 'add' | 'edit' | 'date' | 'cancel') => {
    try { mutation.mutate({ id: p.id, values: receiptValues(entry, amount, date, action) }, { onSuccess: () => { setMode(null); setCancel(false); } }); }
    catch (e) { toast.error((e as Error).message); }
  };
  const saveInvoice = () => {
    try { mutation.mutate({ id: p.id, values: invoiceEditorValues(p, invoice.status, invoice.number, invoice.issued, invoice.sent) }, { onSuccess: () => { if (focus === 'invoice') onClose(); } }); }
    catch (e) { toast.error((e as Error).message); }
  };
  const disabled = !canManage || mutation.isPending;
  const untracked = !p.requires_invoice && invoice.status === 'dispensada';
  return <>
    <Dialog open onOpenChange={v => !v && onClose()}>
      <DialogContent className={`${focus === 'all' ? 'max-w-2xl' : 'max-w-lg'} max-h-[90dvh] overflow-y-auto rounded-2xl`}>
        <DialogHeader><DialogTitle>{TITLES[focus]}</DialogTitle><DialogDescription>{entry.sale?.client_name || 'Venda'} · {p.service_label || PRODUCT_TYPES[p.product_type] || p.product_type}</DialogDescription></DialogHeader>
        {guided && <nav aria-label="Etapas da entrada">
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
        </nav>}
        {guided && step === 0 && <section className="rounded-xl border p-4 space-y-3 sm:min-h-[21rem]">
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
          {canManage && <Button size="sm" variant="outline" disabled={disabled} onClick={() => mutation.mutate({ id: p.id, values: { internal_notes: notes || null } })}>Salvar observações</Button>}
        </section>}
        {(focus === 'receipt' || (guided && step === 1)) && <section className={cn('rounded-xl border p-4 space-y-3', guided && 'sm:min-h-[21rem]')}>
          <div className="flex justify-between gap-2 items-center"><h3 className="font-semibold">Recebimento</h3>
            {canManage && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" disabled={disabled}>Ações de recebimento</Button></DropdownMenuTrigger><DropdownMenuContent align="end">
              {getIncomeStatus(entry) !== 'cancelled' && entry.amount > 0 && <>
                {getIncomeRemainingAmount(entry) > 0 && <DropdownMenuItem onClick={() => { setAmount(getIncomeRemainingAmount(entry)); setMode('add'); }}>Registrar recebimento</DropdownMenuItem>}
                {Number(entry.received_amount) > 0 && <DropdownMenuItem onClick={() => { setAmount(Number(entry.received_amount)); setMode('edit'); }}>Editar recebimento</DropdownMenuItem>}
              </>}
              {Number(entry.received_amount) > 0 && <>
                <DropdownMenuItem onClick={() => { setAmount(Number(entry.received_amount)); setMode('edit'); }}>Editar data do recebimento</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCancel(true)}>Cancelar recebimento</DropdownMenuItem>
              </>}
            </DropdownMenuContent></DropdownMenu>}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground">Status</dt><dd>{getIncomeStatus(entry) === 'cancelled' ? 'Cancelada' : getIncomeStatus(entry) === 'received' ? 'Recebida' : getIncomeStatus(entry) === 'partial' ? 'Parcial' : 'A receber'}</dd></div>
            <div><dt className="text-muted-foreground">Data prevista</dt><dd>{dateLabel(entry.expected_date)}</dd></div>
            <div><dt className="text-muted-foreground">Valor recebido</dt><dd>{money(entry.received_amount || 0)}</dd></div>
            <div><dt className="text-muted-foreground">Saldo pendente</dt><dd>{money(getIncomeRemainingAmount(entry))}</dd></div>
            <div><dt className="text-muted-foreground">Data do recebimento</dt><dd>{dateLabel(entry.received_date)}</dd></div>
          </dl>
          {entry.amount === 0 && <p className="text-xs text-muted-foreground">Serviço sem comissão a receber; a nota fiscal continua disponível quando exigida.</p>}
          {mode && <div className="space-y-3 border-t pt-3">
            <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="receipt-amount">{mode === 'add' ? 'Valor recebido agora' : 'Valor total recebido'}</Label><Input id="receipt-amount" type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(Number(e.target.value))} /></div>
            <div><Label htmlFor="receipt-date">Data do recebimento</Label><Input id="receipt-date" type="date" value={date} onChange={e => setDate(e.target.value)} /></div></div>
            <div className="flex gap-2 flex-wrap"><Button disabled={disabled} onClick={() => saveReceipt(mode)}>{mode === 'add' ? 'Registrar recebimento' : 'Salvar recebimento'}</Button>
            {Number(entry.received_amount) > 0 && <Button variant="outline" disabled={disabled} onClick={() => saveReceipt('date')}>Salvar só a data</Button>}
            <Button variant="ghost" onClick={() => setMode(null)}>Voltar</Button></div>
          </div>}
        </section>}
        {(focus === 'invoice' || (guided && step === 2)) && <section className={cn('rounded-xl border p-4 space-y-3', guided && 'sm:min-h-[21rem]')} aria-label="Nota fiscal">
          <h3 className="font-semibold">Nota fiscal</h3>
          <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="invoice-status">Status da nota fiscal</Label><Select value={invoice.status} onValueChange={v => setInvoice({ ...invoice, status: v })} disabled={!canManage}><SelectTrigger id="invoice-status"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(INVOICE_LABELS).map(([k,v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="invoice-number">Número da nota</Label><Input id="invoice-number" value={invoice.number} onChange={e => setInvoice({ ...invoice, number: e.target.value })} disabled={!canManage} /></div>
          <div><Label htmlFor="invoice-issued">Data de emissão</Label><Input id="invoice-issued" type="date" value={invoice.issued} onChange={e => setInvoice({ ...invoice, issued: e.target.value })} disabled={!canManage} /></div>
          <div><Label htmlFor="invoice-sent">Data de envio</Label><Input id="invoice-sent" type="date" value={invoice.sent} onChange={e => setInvoice({ ...invoice, sent: e.target.value })} disabled={!canManage} /></div></div>
          {untracked && <p className="text-xs text-muted-foreground">Este serviço não exige nota fiscal, por isso aparece como dispensada. Para controlar uma nota, escolha outro status.</p>}
          {canManage && <Button disabled={disabled || untracked} onClick={saveInvoice}>Salvar nota fiscal</Button>}
        </section>}
        {guided ? <div className="flex items-center justify-between gap-2">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Voltar etapa</Button>
          <span className="text-xs text-muted-foreground">Etapa {step + 1} de {STEPS.length}</span>
          {step < STEPS.length - 1 ? <Button onClick={() => setStep(step + 1)}>Próxima etapa</Button> : <Button onClick={onClose}>Fechar detalhes</Button>}
        </div> : <Button variant="outline" onClick={onClose}>Fechar</Button>}
      </DialogContent>
    </Dialog>
    <AlertDialog open={cancel} onOpenChange={setCancel}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Cancelar recebimento?</AlertDialogTitle><AlertDialogDescription>O valor recebido será zerado e a data removida. A venda e a nota fiscal serão preservadas.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Voltar</AlertDialogCancel><AlertDialogAction disabled={disabled} onClick={e => { e.preventDefault(); saveReceipt('cancel'); }}>Confirmar cancelamento</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
