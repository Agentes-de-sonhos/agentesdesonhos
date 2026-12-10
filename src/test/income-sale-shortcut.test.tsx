import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useSearchParams } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntradasManager } from '@/components/financial/EntradasManager';
import { SalesManager } from '@/components/financial/SalesManager';

const { sales, saleProducts, updateSaleProduct } = vi.hoisted(() => {
  const sales = [
    { id: 'sale-one', client_name: 'Cliente Teste', destination: 'Praia do Forte', sale_date: '2026-12-03', sale_amount: 320 },
    { id: 'sale-two', client_name: 'Outro Teste', destination: 'Rio', sale_date: '2026-12-04', sale_amount: 100 },
  ];
  const saleProducts = [
    { id: 'service-one', sale_id: 'sale-one', product_type: 'transfer', description: 'Traslado teste', sale_price: 320, commission_type: 'percentage', commission_value: 15, requires_invoice: true, invoice_number: 'NF-TESTE', invoice_status: 'emitida', invoice_issued_date: '2026-12-05', payment_rule: 'after_invoice_issued', payment_days: 7, expected_date: '2026-12-12', sale: sales[0] },
    { id: 'service-two', sale_id: 'sale-two', product_type: 'transfer', description: 'Serviço de outra venda', sale_price: 100, commission_type: 'percentage', commission_value: 10, sale: sales[1] },
  ];
  return { sales, saleProducts, updateSaleProduct: vi.fn().mockResolvedValue(undefined) };
});
vi.mock('@/hooks/useFinancial', () => ({ useFinancial: () => ({ sales, saleProducts, updateSaleProduct, incomeEntries: [], isLoading: false, isFetching: false }), useClosedOpportunities: () => ({ closedOpportunities: [] }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'demo' } }) }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }), ensurePermission: () => true }));
vi.mock('@/hooks/useSellers', () => ({ useSellers: () => ({ sellers: [] }) }));
vi.mock('@/hooks/useFinancialExport', () => ({ useFinancialExport: () => ({ showExport: false }) }));
vi.mock('@/hooks/useAgencySupplierTerms', () => ({ useAgencySupplierTerms: () => ({ data: null }) }));
vi.mock('@/components/financial/SupplierSelector', () => ({ SupplierSelector: () => null }));
vi.mock('@/components/financial/commission/ServiceSelect', () => ({ ServiceSelect: () => null }));
vi.mock('@/components/financial/commission/SaleCommissionFields', () => ({
  SaleCommissionFields: () => null, useCommissionSuggestion: () => ({}),
}));
vi.mock('@/components/financial/NewSaleWizard', () => ({ NewSaleWizard: () => null }));
vi.mock('@/components/financial/SaleFormDialog', () => ({ SaleFormDialog: () => null }));

function FinancialView() {
  const [params] = useSearchParams();
  return params.get('tab') === 'vendas' ? <SalesManager /> : <EntradasManager />;
}
function setup(path: string) {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}><FinancialView /></MemoryRouter></QueryClientProvider>);
}
afterEach(() => { cleanup(); updateSaleProduct.mockClear(); });
describe('Atalhos de Entradas', () => {
  it('opens the existing editor of the exact linked service from the income row', async () => {
    setup('/financeiro?tab=entradas');
    fireEvent.click(screen.getByRole('button', { name: 'Abrir detalhes de Traslado teste' }));
    fireEvent.click(screen.getByRole('button', { name: 'Editar venda e comissão' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Traslado teste')).toBeInTheDocument();
    expect(within(dialog).queryByDisplayValue('Serviço de outra venda')).not.toBeInTheDocument();
  });
  it('does not open an editor for a service linked to a different sale', () => {
    setup('/financeiro?tab=vendas&sale=sale-one&service=service-two');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Cliente Teste')).toBeInTheDocument();
  });
  it('uses the same details modal for the receipt and invoice pencils', () => {
    setup('/financeiro?tab=entradas');
    fireEvent.click(screen.getByRole('button', { name: 'Editar recebimento de Traslado teste' }));
    expect(screen.getByRole('button', { name: /Recebimento/ , current: 'step' })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Editar nota fiscal de Traslado teste' }));
    expect(screen.getByRole('button', { name: /Nota fiscal/, current: 'step' })).toBeInTheDocument();
  });
});

describe('Edição de produto em Vendas', () => {
  const openEditor = async (sale = 'sale-one', service = 'service-one') => {
    setup(`/financeiro?tab=vendas&sale=${sale}&service=${service}`);
    return within(await screen.findByRole('dialog'));
  };
  it('shows one step at a time and retains edits through the four steps', async () => {
    const dialog = await openEditor();
    const stage = (name: RegExp) => dialog.getByRole('button', { name, current: 'step' });
    expect(stage(/Dados do produto/)).toBeInTheDocument();
    fireEvent.change(dialog.getByLabelText('Descrição'), { target: { value: 'Descrição revisada' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Próxima etapa' }));
    expect(stage(/Comissão/)).toBeInTheDocument();
    expect(dialog.getByLabelText('Descrição')).not.toBeVisible();
    fireEvent.click(dialog.getByRole('button', { name: 'Próxima etapa' }));
    expect(stage(/Recebimento/)).toBeInTheDocument();
    expect(dialog.getByLabelText('Data prevista de recebimento')).toHaveValue('2026-12-12');
    fireEvent.click(dialog.getByRole('button', { name: 'Próxima etapa' }));
    expect(stage(/Nota fiscal/i)).toBeInTheDocument();
    expect(dialog.getByLabelText('Número da Nota')).toBeVisible();
    expect(dialog.getByLabelText('Número da Nota')).toHaveValue('NF-TESTE');
    fireEvent.click(dialog.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(updateSaleProduct).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'service-one', description: 'Descrição revisada', requires_invoice: true, invoice_number: 'NF-TESTE', payment_rule: 'after_invoice_issued' })));
  });
  it('waives the invoice, retains the forecast and does not overwrite hidden fiscal details', async () => {
    const dialog = await openEditor();
    fireEvent.click(dialog.getByRole('button', { name: /Nota fiscal/i }));
    fireEvent.change(dialog.getByLabelText('Número da Nota'), { target: { value: 'rascunho nao salvo' } });
    fireEvent.click(dialog.getByRole('checkbox', { name: 'Não exige nota fiscal' }));
    expect(dialog.queryByLabelText('Número da Nota')).not.toBeInTheDocument();
    expect(dialog.getByText(/mantendo a previsão atual/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(updateSaleProduct).toHaveBeenCalledTimes(1));
    const payload = updateSaleProduct.mock.calls[0][0];
    expect(payload).toMatchObject({ id: 'service-one', requires_invoice: false, invoice_status: 'dispensada', payment_rule: 'manual', expected_date: '2026-12-12' });
    for (const field of ['invoice_number', 'invoice_issued_date', 'invoice_sent_date', 'received_amount', 'received_date']) expect(payload).not.toHaveProperty(field);
  });
  it('keeps an already-waived invoice waived unless explicitly enabled', async () => {
    const dialog = await openEditor('sale-two', 'service-two');
    fireEvent.click(dialog.getByRole('button', { name: /Nota fiscal/i }));
    const checkbox = dialog.getByRole('checkbox', { name: 'Não exige nota fiscal' });
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(dialog.getByLabelText('Número da Nota')).toBeVisible();
    fireEvent.click(checkbox);
    expect(dialog.queryByLabelText('Número da Nota')).not.toBeInTheDocument();
  });
});
