import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import Financeiro from '@/pages/Financeiro';
const state = vi.hoisted(() => ({ legacy: true, showNotice: true, dismiss: vi.fn(), dismissing: false }));
vi.mock('@/hooks/useFinancialTransition', () => ({ useFinancialTransition: () => state }));
vi.mock('@/hooks/useFinancial', () => ({ useFinancial: () => ({ isLoading: false }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u' } }) }));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock('@/contexts/TeamSessionContext', () => ({ useIsTeamMember: () => false }));
vi.mock('@/components/layout/DashboardLayout', () => ({ DashboardLayout: ({ children }: any) => children }));
vi.mock('@/components/permissions/PermissionGate', () => ({ PermissionGate: ({ children }: any) => children }));
vi.mock('@/lib/agencyAdminNav', () => ({ useAdminNav: () => ({ crm: () => '/clientes' }) }));
vi.mock('@/components/financial/EntradasManager', () => ({ EntradasManager: () => <p>Lista unificada de entradas</p> }));
afterEach(cleanup);
describe('Transição financeira por conta', () => {
  it('conta antiga mantém atalhos e vê a explicação ao seguir link antigo', () => {
    state.legacy = true; state.showNotice = true;
    render(<MemoryRouter initialEntries={['/financeiro?tab=comissoes']}><Financeiro /></MemoryRouter>);
    expect(screen.getByRole('tab', { name: 'Comissões' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Notas Fiscais' })).toBeInTheDocument();
    expect(screen.getByText('Lista unificada de entradas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entendi' })).toBeInTheDocument();
  });
  it('nova conta não vê atalhos nem aviso, mas link antigo ainda funciona', () => {
    state.legacy = false; state.showNotice = false;
    render(<MemoryRouter initialEntries={['/financeiro?tab=notas-fiscais']}><Financeiro /></MemoryRouter>);
    expect(screen.queryByRole('tab', { name: 'Comissões' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Notas Fiscais' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entendi' })).not.toBeInTheDocument();
    expect(screen.getByText('Lista unificada de entradas')).toBeInTheDocument();
  });
  it('confirmar o aviso mantém os atalhos da transição', () => {
    state.legacy = true; state.showNotice = false;
    render(<MemoryRouter initialEntries={['/financeiro?tab=entradas']}><Financeiro /></MemoryRouter>);
    expect(screen.getByRole('tab', { name: 'Comissões' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entendi' })).not.toBeInTheDocument();
  });
});
