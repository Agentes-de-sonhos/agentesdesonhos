import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IncomeDetailsDialog } from '@/components/financial/IncomeDetailsDialog';
import type { UnifiedIncome } from '@/lib/unifiedIncome';

const { mutate } = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock('@/hooks/useIncomeActions', () => ({ useIncomeActions: () => ({ mutate, isPending: false }) }));
const row: UnifiedIncome = {
  id: 'demo-income', user_id: 'demo-user', sale_id: 'demo-sale', amount: 48,
  status: 'pending', entry_date: '2026-12-10', payment_method: 'pix',
  product: { id: 'demo-service', product_type: 'transfer', requires_invoice: true, invoice_status: 'a_emitir' },
};
const partial = { ...row, status: 'partial', received_amount: 24, received_date: '2026-12-10' };
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
beforeEach(() => mutate.mockReset());
afterEach(cleanup);
describe('Detalhes da entrada', () => {
  it('opens the three-tab dialog at Recebimento and registers a partial payment with one button', () => {
    render(<IncomeDetailsDialog entry={row} canManage focus="receipt" onClose={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Detalhes da entrada' })).toBeInTheDocument();
    expect(within(screen.getByRole('navigation')).getByRole('button', { name: /Recebimento/ })).toHaveAttribute('aria-current', 'step');
    expect(screen.queryByRole('button', { name: /Ações de recebimento/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar recebimento' })).toBeDisabled();
    fill('Valor recebido agora', '24');
    fill('Data do recebimento', '2026-12-22');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    expect(mutate).toHaveBeenCalledExactlyOnceWith({ id: 'demo-service', values: { received_amount: 24, received_date: '2026-12-22' } });
  });
  it('corrects only the date of a partial receipt without rewriting the accumulated amount', () => {
    render(<IncomeDetailsDialog entry={partial} canManage focus="receipt" onClose={vi.fn()} />);
    expect(screen.getByLabelText('Valor recebido agora')).toHaveValue(null);
    fill('Data do recebimento', '2026-12-11');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar recebimento' }));
    expect(mutate).toHaveBeenCalledExactlyOnceWith({ id: 'demo-service', values: { received_date: '2026-12-11' } });
  });
  it('adds an entered payment to the previous partial amount without double-counting', () => {
    render(<IncomeDetailsDialog entry={partial} canManage focus="receipt" onClose={vi.fn()} />);
    fill('Valor recebido agora', '24');
    fill('Data do recebimento', '2026-12-18');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar recebimento' }));
    expect(mutate).toHaveBeenCalledExactlyOnceWith({ id: 'demo-service', values: { received_amount: 48, received_date: '2026-12-18' } });
  });
  it('updates the value of an already received commission without requiring a date change', () => {
    render(<IncomeDetailsDialog entry={{ ...partial, received_amount: 48, status: 'received' }} canManage focus="receipt" onClose={vi.fn()} />);
    fill('Valor total recebido', '40');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar recebimento' }));
    expect(mutate).toHaveBeenCalledExactlyOnceWith({ id: 'demo-service', values: { received_amount: 40, received_date: '2026-12-10' } });
  });
  it('blocks a new payment above the outstanding balance', () => {
    render(<IncomeDetailsDialog entry={partial} canManage focus="receipt" onClose={vi.fn()} />);
    fill('Valor recebido agora', '25');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar recebimento' }));
    expect(mutate).not.toHaveBeenCalled();
  });
  it('opens Nota fiscal directly but still allows switching to the sale shortcut', () => {
    const editSale = vi.fn();
    render(<IncomeDetailsDialog entry={row} canManage focus="invoice" onClose={vi.fn()} onEditSale={editSale} />);
    expect(screen.getByRole('button', { name: 'Salvar nota fiscal' }).parentElement).toHaveClass('justify-center');
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: /Venda e comissão/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Editar venda e comissão' }));
    expect(editSale).toHaveBeenCalledOnce();
  });
  it('does not enable edits on read-only entries', () => {
    render(<IncomeDetailsDialog entry={row} canManage={false} focus="receipt" onClose={vi.fn()} onEditSale={vi.fn()} />);
    expect(screen.queryByLabelText('Valor recebido agora')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar etapa' }));
    expect(screen.queryByRole('button', { name: 'Editar venda e comissão' })).not.toBeInTheDocument();
  });
});

it('keeps step navigation outside the scroll area and drafts across all three steps', () => {
  const close = vi.fn();
  render(<IncomeDetailsDialog entry={row} canManage onClose={close} />);
  const dialog = screen.getByRole('dialog', { name: 'Detalhes da entrada' });
  const body = dialog.querySelector<HTMLElement>('[data-income-stage-body]')!;
  const footer = dialog.querySelector<HTMLElement>('[data-income-stage-footer]')!;
  const next = () => fireEvent.click(within(footer).getByRole('button', { name: 'Próxima etapa' }));
  expect(body).toHaveClass('overflow-y-auto');
  expect(dialog).not.toHaveClass('overflow-y-auto');
  expect(body).not.toContainElement(footer);
  expect(body).not.toContainElement(within(dialog).getByRole('navigation'));
  expect(within(body).getByRole('heading', { name: 'Venda e comissão' })).toBeVisible();
  fill('Observações da comissão', 'Rascunho de teste');
  body.scrollTop = 50;
  next();
  expect(body.scrollTop).toBe(0);
  expect(within(body).getByRole('button', { name: 'Registrar recebimento' })).toBeVisible();
  next();
  expect(within(body).getByRole('button', { name: 'Salvar nota fiscal' })).toBeVisible();
  expect(within(footer).getByRole('button', { name: 'Fechar detalhes' })).toBeVisible();
  fireEvent.click(within(dialog).getByRole('button', { name: /Venda e comissão/ }));
  expect(within(body).getByLabelText('Observações da comissão')).toHaveValue('Rascunho de teste');
  expect(mutate).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});
