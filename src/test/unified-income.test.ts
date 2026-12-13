import { describe, it, expect } from 'vitest';
import { buildUnifiedIncome, pendingInvoice, matchesIncome, receiptValues, invoiceValues, normalizeFinancialTab, incomeInMonth, manualIncomeValues, invoiceEditorValues, invoiceDisplayStatus, receiptDisplay } from '@/lib/unifiedIncome';
const product = { id: 'p', sale_id: 's', user_id: 'u', commission_type: 'percentage', commission_value: 12, sale_price: 1000, non_commissionable_taxes: 100, requires_invoice: true, invoice_status: 'a_emitir', expected_date: '2027-05-10', received_amount: 0 };
const sale = { id: 's', sale_date: '2027-05-01', client_name: 'Eduardo', destination: 'Praia do Forte' };
const entries = () => buildUnifiedIncome([], [product], [sale]);
describe('Entradas unificadas — regras', () => {
  it('não duplica comissão que já tem entrada e mantém seu valor', () => {
    const row = { id: 'i', source: 'auto', sale_product_id: 'p', amount: 108, status: 'pending' };
    const result = buildUnifiedIncome([row], [product], [sale]);
    expect(result).toHaveLength(1); expect(result[0].amount).toBe(108); expect(result[0].product.id).toBe('p');
  });
  it('mantém NF de serviço de comissão zero, sem gerar dinheiro', () => {
    const result = buildUnifiedIncome([], [{ ...product, commission_value: 0 }], [sale]);
    expect(result).toHaveLength(1); expect(result[0].amount).toBe(0); expect(pendingInvoice(result[0])).toBe(true);
  });
  it('não confunde aporte manual vinculado à venda com comissão', () => {
    const result = buildUnifiedIncome([{ id: 'm', source: 'manual', sale_id: 's', amount: 500 }], [product], [sale]);
    expect(result).toHaveLength(2); expect(result[0].product).toBeUndefined();
  });
  it('calcula a comissão sobre a venda menos taxas, não sobre o total bruto', () => expect(entries()[0].amount).toBe(108));
  it('pendentes de NF inclui a emitir e emitida, exclui enviada/dispensada/cancelada', () => {
    const e = entries()[0];
    expect(pendingInvoice(e)).toBe(true);
    expect(pendingInvoice({ ...e, product: { ...product, invoice_status: 'emitida' } })).toBe(true);
    for (const status of ['enviada', 'dispensada']) expect(pendingInvoice({ ...e, product: { ...product, invoice_status: status } })).toBe(false);
    expect(pendingInvoice({ ...e, status: 'cancelled' })).toBe(false);
  });
  it('filtro de notas mantém enviadas visíveis quando se pede enviada', () => {
    const e = { ...entries()[0], product: { ...product, invoice_status: 'enviada' } };
    expect(matchesIncome(e, 'eduardo', 'enviada')).toBe(true); expect(matchesIncome(e, '', 'pending')).toBe(false);
  });
  it('usa o mês previsto ou recebido e a venda só quando ambos faltam', () => {
    const e = entries()[0]; expect(incomeInMonth(e, 5, 2027)).toBe(true); expect(incomeInMonth(e, 6, 2027)).toBe(false);
    expect(incomeInMonth({ ...e, expected_date: null }, 5, 2027)).toBe(true);
  });
  it('registro parcial soma apenas o recebido agora e edição troca o total', () => {
    const e = { ...entries()[0], received_amount: 40 };
    expect(receiptValues(e, 20, '2027-05-12', 'add').received_amount).toBe(60);
    expect(receiptValues(e, 20, '2027-05-12', 'edit').received_amount).toBe(20);
  });
  it('editar só data não muda valor, cancelar zera valor e data', () => {
    const e = { ...entries()[0], received_amount: 40 };
    expect(receiptValues(e, 999, '2027-05-13', 'date')).toEqual({ received_amount: 40, received_date: '2027-05-13' });
    expect(receiptValues(e, 0, '', 'cancel')).toEqual({ received_amount: 0, received_date: null });
  });
  it('não aceita recebimento acima da comissão, negativo ou sem data', () => {
    const e = entries()[0]; for (const amount of [-1, 0, 109, NaN]) expect(() => receiptValues(e, amount, '2027-05-13', 'add')).toThrow();
    expect(() => receiptValues(e, 20, '', 'add')).toThrow();
  });
  it('NF não sobrescreve status da comissão nem datas já informadas', () => {
    expect(invoiceValues({ ...product, invoice_issued_date: '2027-05-02' }, 'enviada', '2027-05-13')).toEqual({ invoice_status: 'enviada', invoice_issued_date: '2027-05-02', invoice_sent_date: '2027-05-13' });
    expect(invoiceValues(product, 'dispensada', '2027-05-13')).toEqual({ invoice_status: 'dispensada' });
  });
  it('serviço que não exige nota não permite alterar NF', () => expect(() => invoiceValues({ requires_invoice: false }, 'emitida', '2027-05-13')).toThrow());
  it('links antigos preservam parâmetros e NF abre todas as notas, não só pendentes', () => {
    const p = normalizeFinancialTab(new URLSearchParams('tab=notas-fiscais&foo=bar'));
    expect(p.get('tab')).toBe('entradas'); expect(p.get('nf')).toBe('required'); expect(p.get('foo')).toBe('bar');
    expect(normalizeFinancialTab(new URLSearchParams('tab=comissoes')).get('tab')).toBe('entradas');
  });
});

describe('Entrada manual', () => {
  const form = { sale_id: null, amount: 48, entry_date: '2027-05-12', payment_method: 'pix', notes: 'Aporte', status: 'pending', expected_date: '2027-05-20' };
  it('Vou receber grava previsão e não grava recebimento', () => {
    expect(manualIncomeValues(form)).toMatchObject({ status: 'pending', expected_date: '2027-05-20', received_amount: 0, received_date: null });
  });
  it('Já recebi grava o valor e a data efetivos, sem previsão residual', () => {
    expect(manualIncomeValues({ ...form, status: 'received' })).toMatchObject({ received_amount: 48, received_date: '2027-05-12', expected_date: null });
  });
  it('taxas acima da venda não criam comissão negativa', () => {
    expect(buildUnifiedIncome([], [{ ...product, non_commissionable_taxes: 1100 }], [sale])[0].amount).toBe(0);
  });
});

describe('Preservação de edições', () => {
  const original = { id: 'm', user_id: 'u', sale_id: null, amount: 100, entry_date: '2027-05-12', payment_method: 'pix', status: 'partial', received_amount: 40, received_date: '2027-05-10', expected_date: '2027-05-20' };
  const form = { sale_id: null, amount: 100, entry_date: '2027-05-12', payment_method: 'pix', notes: 'Descrição editada', status: 'partial', expected_date: '2027-05-20' };
  it('editar descrição de entrada parcial não recebe o saldo', () => {
    expect(manualIncomeValues(form, original)).toMatchObject({ status: 'partial', received_amount: 40, received_date: '2027-05-10', expected_date: '2027-05-20' });
  });
  it('editar metadados de entrada cancelada não a reativa', () => {
    expect(manualIncomeValues({ ...form, status: 'cancelled' }, { ...original, status: 'cancelled', received_amount: 0, received_date: null })).toMatchObject({ status: 'cancelled', received_amount: 0, received_date: null });
  });
  it('só uma mudança explícita para recebido quita o saldo', () => {
    expect(manualIncomeValues({ ...form, status: 'received' }, original)).toMatchObject({ status: 'received', received_amount: 100, received_date: '2027-05-12' });
  });
  it('não permite diminuir o total parcial abaixo do valor recebido', () => expect(() => manualIncomeValues({ ...form, amount: 20 }, original)).toThrow());
  it('limpar datas no editor da NF grava null, sem restaurar datas antigas', () => {
    expect(invoiceEditorValues({ ...product, invoice_issued_date: '2027-05-01', invoice_sent_date: '2027-05-02' }, 'enviada', 'NF-1', '', '')).toEqual({ invoice_status: 'enviada', invoice_number: 'NF-1', invoice_issued_date: null, invoice_sent_date: null });
  });
});

describe('Edição explícita de entrada recebida', () => {
  it('alterar a data de uma entrada recebida atualiza sua competência', () => {
    const original = { id: 'm', user_id: 'u', sale_id: null, amount: 48, entry_date: '2027-05-12', payment_method: 'pix', status: 'received', received_amount: 48, received_date: '2027-05-12' };
    const form = { sale_id: null, amount: 48, entry_date: '2027-05-13', payment_method: 'pix', notes: 'Aporte', status: 'received', expected_date: '' };
    expect(manualIncomeValues(form, original).received_date).toBe('2027-05-13');
  });
  it('serviço que não exige nota aparece como dispensada; entrada manual não tem nota', () => {
    const e = { ...entries()[0], product: { ...product, requires_invoice: false, invoice_status: null } };
    expect(invoiceDisplayStatus(e)).toBe('dispensada');
    expect(invoiceDisplayStatus(entries()[0])).toBe('a_emitir');
    expect(invoiceDisplayStatus({ ...e, product: undefined })).toBeNull();
  });
  it('editar a nota de serviço dispensado só passa a exigir nota quando outro status é escolhido', () => {
    const free = { ...product, requires_invoice: false };
    expect(() => invoiceEditorValues(free, 'dispensada', '', '', '')).toThrow();
    expect(invoiceEditorValues(free, 'enviada', '12', '2027-05-01', '2027-05-02')).toMatchObject({ requires_invoice: true, invoice_status: 'enviada' });
    expect(invoiceEditorValues(product, 'emitida', '12', '2027-05-01', '')).not.toHaveProperty('requires_invoice');
  });
  it('recebimento mostra data prevista enquanto não recebido e data do recebimento depois', () => {
    const e = entries()[0];
    expect(receiptDisplay(e, '2027-05-01')).toMatchObject({ key: 'pending', dateLabel: 'Previsto para', date: '2027-05-10', balance: null });
    expect(receiptDisplay(e, '2027-05-20').key).toBe('overdue');
    expect(receiptDisplay({ ...e, status: 'received', received_amount: 108, received_date: '2027-05-12' }, '2027-05-20')).toMatchObject({ key: 'received', dateLabel: 'Recebido em', date: '2027-05-12', balance: null });
  });
  it('saldo pendente só aparece quando houve recebimento parcial', () => {
    const e = { ...entries()[0], status: 'partial', received_amount: 40 };
    expect(receiptDisplay(e, '2027-05-01').balance).toBe(68);
  });
});

describe('entradas manuais antigas', () => {
  it('ficam no mês do próprio lançamento, não no da venda', () => {
    const e = { id: 'm1', user_id: 'u', sale_id: 's', amount: 100, entry_date: '2026-11-10', status: 'received', source: 'manual', payment_method: 'pix', sale: { sale_date: '2026-09-02' } };
    expect(incomeInMonth(e, 11, 2026)).toBe(true);
    expect(incomeInMonth(e, 9, 2026)).toBe(false);
  });
});
