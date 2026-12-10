import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useSearchParams } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntradasManager } from '@/components/financial/EntradasManager';
import { SalesManager } from '@/components/financial/SalesManager';

const { sales, saleProducts } = vi.hoisted(() => {
  const sales = [
    { id: 'sale-one', client_name: 'Cliente Teste', destination: 'Praia do Forte', sale_date: '2026-12-03', sale_amount: 320 },
    { id: 'sale-two', client_name: 'Outro Teste', destination: 'Rio', sale_date: '2026-12-04', sale_amount: 100 },
  ];
  const saleProducts = [
    { id: 'service-one', sale_id: 'sale-one', product_type: 'transfer', description: 'Traslado teste', sale_price: 320, commission_type: 'percentage', commission_value: 15, requires_invoice: true, sale: sales[0] },
    { id: 'service-two', sale_id: 'sale-two', product_type: 'transfer', description: 'Serviço de outra venda', sale_price: 100, commission_type: 'percentage', commission_value: 10, sale: sales[1] },
  ];
  return { sales, saleProducts };
});
vi.mock('@/hooks/useFinancial', () => ({ useFinancial: () => ({ sales, saleProducts, incomeEntries: [], isLoading: false, isFetching: false }), useClosedOpportunities: () => ({ closedOpportunities: [] }) }));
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
afterEach(cleanup);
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
