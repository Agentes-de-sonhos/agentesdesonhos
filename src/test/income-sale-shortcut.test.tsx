import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useSearchParams } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntradasManager } from '@/components/financial/EntradasManager';
import { SalesManager } from '@/components/financial/SalesManager';
import { SmartDashboard } from '@/components/financial/SmartDashboard';
import { SmartExpenseManager } from '@/components/financial/SmartExpenseManager';

const { sales, saleProducts, updateSaleProduct, expenseEntries } = vi.hoisted(() => {
  const sales = [
    { id: 'sale-one', client_name: 'Cliente Teste', destination: 'Praia do Forte', sale_date: '2026-12-03', sale_amount: 320 },
    { id: 'sale-two', client_name: 'Outro Teste', destination: 'Rio', sale_date: '2026-12-04', sale_amount: 100 },
    { id: 'sale-empty', client_name: 'Venda sem produto', destination: 'Recife', sale_date: '2026-12-05', sale_amount: 0 },
  ];
  const saleProducts = [
    { id: 'service-one', sale_id: 'sale-one', product_type: 'transfer', description: 'Traslado teste', sale_price: 320, commission_type: 'percentage', commission_value: 15, requires_invoice: true, invoice_number: 'NF-TESTE', invoice_status: 'emitida', invoice_issued_date: '2026-12-05', payment_rule: 'after_invoice_issued', payment_days: 7, expected_date: '2026-12-12', sale: sales[0] },
    { id: 'service-two', sale_id: 'sale-two', product_type: 'transfer', description: 'Serviço de outra venda', sale_price: 100, commission_type: 'percentage', commission_value: 10, sale: sales[1] },
  ];
  return { sales, saleProducts, expenseEntries: [] as { id: string; entry_date: string; amount: number; expense_type: string; is_recurring?: boolean; recurrence_end_type?: string; recurrence_occurrences?: number }[], updateSaleProduct: vi.fn().mockResolvedValue(undefined) };
});
vi.mock('@/hooks/useFinancial', () => ({ useFinancial: () => ({ sales, saleProducts, updateSaleProduct, incomeEntries: [], expenseEntries, isLoading: false, isFetching: false }), useClosedOpportunities: () => ({ closedOpportunities: [] }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'demo' } }) }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }), ensurePermission: () => true }));
vi.mock('@/hooks/useSellers', () => ({ useSellers: () => ({ sellers: [] }) }));
vi.mock('@/hooks/useFinancialExport', async () => {
  const { useState } = await import('react');
  return { useFinancialExport: () => {
    const [showExport, setShowExport] = useState(false);
    return { showExport, setShowExport, agencyName: 'Agência Demo' };
  } };
});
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
afterEach(() => { cleanup(); updateSaleProduct.mockClear(); expenseEntries.length = 0; });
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

describe('Lista de Vendas', () => {
  it('searches customer names without accents and leaves the monthly indicators intact', () => {
    setup('/financeiro?tab=vendas');
    const overview = within(screen.getByRole('region', { name: 'Indicadores de vendas' }));
    const search = screen.getByRole('searchbox', { name: 'Buscar pelo nome do cliente' });
    const before = overview.getByText(/420,00/).textContent;
    expect(within(screen.getByRole('region', { name: 'Vendas' })).getByRole('heading', { name: 'Vendas' })).toBeVisible();
    expect(screen.getByText('Clique em uma venda para ver ou adicionar serviços.')).toBeVisible();
    fireEvent.change(search, { target: { value: 'CLÍENTE teste' } });
    expect(screen.getByRole('button', { name: 'Ver serviços de Cliente Teste' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ver serviços de Outro Teste' })).not.toBeInTheDocument();
    expect(overview.getByText(/420,00/).textContent).toBe(before);
    fireEvent.change(search, { target: { value: 'Sem correspondência' } });
    expect(screen.getByRole('status')).toHaveTextContent('Nenhuma venda encontrada');
  });
  it('opens when clicking the client name and keeps product/contract actions inside', () => {
    setup('/financeiro?tab=vendas');
    const disclosure = screen.getByRole('button', { name: 'Ver serviços de Cliente Teste' });
    expect(disclosure).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Contrato' })).not.toBeInTheDocument();
    fireEvent.click(within(disclosure).getByText('Cliente Teste'));
    expect(disclosure).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Recolher serviços de Cliente Teste' })).toBe(disclosure);
    expect(screen.getByRole('button', { name: 'Adicionar produto' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Contrato' })).toBeVisible();
    fireEvent.click(disclosure);
    expect(disclosure).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir venda de Cliente Teste' }));
    expect(screen.getByRole('alertdialog')).toBeVisible();
    expect(disclosure).toHaveAttribute('aria-expanded', 'false');
  });
  it('opens a CRM-linked service already filled in when only its price is pending', () => {
    const row = sales[2] as typeof sales[number] & { import_provenance?: unknown };
    row.import_provenance = { origin: 'crm_close', review: 'review_amount', pending_services: [
      { id: 'pending-crm', kind: 'quote', product_type: 'hotel', description: 'Hospedagem vinculada' },
    ] };
    try {
      setup('/financeiro?tab=vendas');
      fireEvent.click(screen.getByRole('button', { name: 'Ver serviços de Venda sem produto' }));
      expect(screen.getByText('Serviços vinculados aguardando valor em reais')).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'Informar valor' }));
      const dialog = within(screen.getByRole('dialog', { name: 'Adicionar Produto' }));
      expect(dialog.getByDisplayValue('Hospedagem vinculada')).toBeVisible();
    } finally {
      delete row.import_provenance;
    }
  });

  it('explains an empty sale and reveals the primary add action when opened', () => {
    setup('/financeiro?tab=vendas');
    const disclosure = screen.getByRole('button', { name: 'Ver serviços de Venda sem produto' });
    expect(within(disclosure).getByText('Nenhum produto cadastrado')).toBeVisible();
    fireEvent.click(disclosure);
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar primeiro produto' }));
    expect(screen.getByRole('dialog', { name: 'Adicionar Produto' })).toBeVisible();
  });
});

it('keeps the period control beside Entradas and the filters and actions in one toolbar', () => {
  function PeriodView() {
    const [changed, setChanged] = useState(false);
    return <EntradasManager viewMonth={changed ? 1 : 12} viewYear={changed ? 2027 : 2026}
      periodSelector={<button onClick={() => setChanged(true)}>Próximo mês</button>} />;
  }
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><PeriodView /></MemoryRouter></QueryClientProvider>);
  const heading = screen.getByRole('heading', { name: 'Entradas' });
  const nextMonth = within(heading.parentElement!).getByRole('button', { name: 'Próximo mês' });
  const toolbar = screen.getByRole('group', { name: 'Filtros e ações de entradas' });
  expect(toolbar).toHaveClass('flex-nowrap');
  expect(within(toolbar).getByRole('textbox', { name: 'Buscar entradas' })).toBeVisible();
  expect(within(toolbar).getByRole('button', { name: 'Nova Entrada' })).toBeVisible();
  expect(within(toolbar).getByRole('button', { name: 'Mais ações de entradas' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Abrir detalhes de Traslado teste' })).toBeInTheDocument();
  fireEvent.click(nextMonth);
  expect(screen.queryByRole('button', { name: 'Abrir detalhes de Traslado teste' })).not.toBeInTheDocument();
  expect(screen.getByText('Nenhuma entrada encontrada')).toBeVisible();
});


it('places the sales month and customer search in the title row', () => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><SalesManager viewMonth={12} viewYear={2026}
    periodSelector={<button>Próximo mês</button>} /></MemoryRouter></QueryClientProvider>);
  const title = screen.getByRole('heading', { level: 2, name: 'Vendas' });
  const row = title.parentElement!.parentElement!;
  expect(within(row).getByRole('button', { name: 'Próximo mês' })).toBeVisible();
  expect(within(row).getByRole('searchbox', { name: 'Buscar pelo nome do cliente' })).toBeVisible();
  expect(row.nextElementSibling).toHaveTextContent('Clique em uma venda para ver ou adicionar serviços.');
  expect(row.nextElementSibling!.nextElementSibling).toContainElement(screen.getByRole('button', { name: 'Ver serviços de Cliente Teste' }));
});

it.each(['vendas', 'dados'])('opens the %s export from the same overview menu without navigating away', async (kind) => {
  render(<MemoryRouter initialEntries={['/financeiro?tab=dashboard']}><SmartDashboard viewMonth={12} viewYear={2026}
    periodSelector={<button>Próximo mês</button>} /></MemoryRouter>);
  const title = screen.getByRole('heading', { level: 2, name: 'Visão Geral' });
  expect(within(title.parentElement!).getByRole('button', { name: 'Próximo mês' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Nova Venda' })).not.toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole('button', { name: 'Mais ações' }), { key: 'Enter' });
  const menu = await screen.findByRole('menu');
  expect(within(menu).getAllByRole('menuitem').map(item => item.textContent?.trim())).toEqual(['Exportar vendas', 'Exportar dados']);
  fireEvent.click(within(menu).getByRole('menuitem', { name: `Exportar ${kind}` }));
  expect(await screen.findByRole('dialog', { name: `Exportar ${kind}` })).toBeVisible();
  expect(title).toBeInTheDocument();
});

it('keeps the expenses title and month visible with no expense records', () => {
  render(<SmartExpenseManager viewMonth={12} viewYear={2026} periodSelector={<button>Próximo mês</button>} />);
  const title = screen.getByRole('heading', { level: 2, name: 'Despesas' });
  expect(within(title.parentElement!).getByRole('button', { name: 'Próximo mês' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Nova Despesa' })).toBeVisible();
});

it('shows the expenses for the selected month between Atrasado and Resultado previsto', () => {
  expenseEntries.push(
    { id: 'monthly', entry_date: '2026-11-11', amount: 40, expense_type: 'fixed', is_recurring: true, recurrence_end_type: 'occurrences', recurrence_occurrences: 3 },
    { id: 'dec', entry_date: '2026-12-11', amount: 80, expense_type: 'variable' },
    { id: 'jan', entry_date: '2027-01-11', amount: 200, expense_type: 'variable' },
  );
  const view = (viewMonth: number, viewYear: number) => <MemoryRouter><SmartDashboard viewMonth={viewMonth} viewYear={viewYear} /></MemoryRouter>;
  const { rerender } = render(view(12, 2026));
  const card = () => screen.getByText('Total de despesas').parentElement!.parentElement!;
  expect(card().previousElementSibling).toHaveTextContent('Atrasado');
  expect(card().nextElementSibling).toHaveTextContent('Resultado previsto');
  expect(card()).toHaveTextContent(/R\$\s*120,00/);
  rerender(view(1, 2027));
  expect(card()).toHaveTextContent(/R\$\s*240,00/);
  rerender(view(2, 2027));
  expect(card()).toHaveTextContent(/R\$\s*0,00/);
  expect(card()).toHaveTextContent('Sem despesas cadastradas no período');
});
