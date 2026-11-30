import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientsModule } from "@/components/crm/ClientsModule";

const calls = vi.hoisted(() => ({ people: vi.fn(), companies: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "test-owner" } }) }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock("@/hooks/useCRM", () => ({ useClients: () => ({}) }));
vi.mock("@/hooks/useClientsPaged", () => ({
  CLIENTS_DEFAULT_PAGE_SIZE: 20,
  CLIENTS_PAGE_SIZE_OPTIONS: [20],
  useDebouncedValue: (value: string) => value,
  useClientById: () => ({}),
  useClientPhoneIndex: () => ({}),
  useClientsPaged: (args: { search: string }) => {
    calls.people(args.search);
    return { clients: [], total: 0, totalPages: 1, isEmptyAgency: true };
  },
}));
vi.mock("@/hooks/useTravelFiles", () => ({
  useAgencyCompanies: (search: string) => {
    calls.companies(search);
    return {
      companies: search && !"empresa delta".includes(search.toLowerCase()) ? [] : [{ id: "delta", name: "Empresa Delta" }],
      saveCompany: { mutateAsync: vi.fn() },
    };
  },
}));
vi.mock("@/hooks/useTravelerVisas", () => ({
  useDocumentExpiryRadar: () => ({ data: [
    { id: "doc-1", clientName: "Ana", travelerName: "Bruno", documentLabel: "Visto americano", data_vencimento: "2030-12-31" },
    { id: "doc-2", clientName: "Carla", travelerName: "Daniel", documentLabel: "Passaporte", data_vencimento: "2030-12-31" },
  ] }),
}));
vi.mock("@/components/crm/ImportContactsDialog", () => ({ ImportContactsDialog: () => null }));
vi.mock("@/components/crm/ClientProfile", () => ({ ClientProfile: () => null }));
vi.mock("@/components/crm/TravelersSection", () => ({ ClientDocumentsPanel: () => null }));
vi.mock("@/components/crm/ClientAreaAccessSection", () => ({ ClientAreaAccessSection: () => null }));
vi.mock("@/components/crm/kanban/KanbanToolbarSlot", () => ({
  KanbanToolbarSlot: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });
function setup() {
  render(<MemoryRouter><QueryClientProvider client={new QueryClient()}><ClientsModule /></QueryClientProvider></MemoryRouter>);
  return userEvent.setup();
}

describe("barra única da Gestão de Clientes", () => {
  it("encaminha a busca de empresas sem alterar a busca de pessoas e preserva cada termo ao trocar abas", async () => {
    const user = setup();
    await user.type(screen.getByRole("textbox", { name: "Buscar clientes" }), "Ana");
    await user.click(screen.getByRole("button", { name: "Empresas" }));
    await user.type(screen.getByRole("textbox", { name: "Buscar empresas" }), "Delta");
    expect(calls.companies).toHaveBeenLastCalledWith("Delta");
    expect(calls.people).toHaveBeenLastCalledWith("Ana");
    expect(screen.getByText("Empresa Delta")).toBeTruthy();
    await user.type(screen.getByRole("textbox", { name: "Buscar empresas" }), " inexistente");
    expect(screen.queryByText("Empresa Delta")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Pessoas" }));
    expect((screen.getByRole("textbox", { name: "Buscar clientes" }) as HTMLInputElement).value).toBe("Ana");
    await user.click(screen.getByRole("button", { name: "Empresas" }));
    expect((screen.getByRole("textbox", { name: "Buscar empresas" }) as HTMLInputElement).value).toBe("Delta inexistente");
  });

  it("a ação única de empresa abre o cadastro e não reabre depois de cancelar e trocar abas", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Empresas" }));
    await user.click(screen.getByRole("button", { name: "Nova empresa" }));
    expect(screen.getByRole("textbox", { name: "Nome da empresa" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Pessoas" }));
    await user.click(screen.getByRole("button", { name: "Empresas" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it.each(["Ana", "Bruno", "Visto americano"])("a busca superior de documentos filtra por %s", async (term) => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Validade de documentos" }));
    await user.type(screen.getByRole("textbox", { name: "Buscar cliente, viajante ou documento" }), term);
    expect(screen.getByText("Visto americano")).toBeTruthy();
    expect(screen.queryByText("Passaporte")).toBeNull();
  });
});