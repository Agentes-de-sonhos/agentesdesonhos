import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SitePackageFlow, SitePackageReceipt } from "@/components/reservas/SitePackageFlow";
import { parsePackageAmount } from "@/hooks/useSitePackageOperations";
import type { TravelFile, TravelFileService } from "@/types/travelFile";

const mutateAsync = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/hooks/useAgencyOwnerId", () => ({ useAgencyOwnerId: () => ({ agencyOwnerId: "agency" }) }));
vi.mock("@/hooks/useFinancialSuppliers", () => ({ useFinancialSuppliers: (agencyId: string) => ({ data: agencyId === "agency" ? [{ id: "supplier-1", name: "Fornecedor Fictício" }] : [], isPending: false }) }));
vi.mock("@/components/financial/SupplierCreateDialog", () => ({ SupplierCreateDialog: ({ onCreated, onOpenChange }: any) => <button type="button" onClick={() => { onCreated({ id: "new", name: "Novo Fictício" }); onOpenChange(false); }}>Confirmar cadastro fictício</button> }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "agency" } }) }));
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return { ...actual, useMutation: () => ({ mutateAsync, isPending: false }), useQuery: () => ({}), useQueryClient: () => ({}) };
});

const file = { id: "file", agency_id: "agency", status: "request_received", currency: "BRL", passengers_count: 4 } as TravelFile;
const service = { id: "service", status: "requested", product_name: "Pacote Foz", requested_amount: 10300, updated_at: "2026-12-15T02:45:00Z", snapshot: { included_services: [{ type: "Hospedagem", name: "Hotel original", detail: "Café da manhã" }, { type: "Aéreo", name: "Voo original", detail: "" }] } } as unknown as TravelFileService;
const wrap = (status: TravelFileService["status"], nextAction: string | null = null, converted = false, canTakeReceipt = true) => render(
  <MemoryRouter>
    <SitePackageFlow file={{ ...file, status: converted ? "in_operation" : file.status }}
      service={{ ...service, status, reconfirmed_amount: status === "requested" ? null : 9800 }}
      canEdit canTakeReceipt={canTakeReceipt} canViewAmounts operationHref="/gestao-clientes?operation=one" nextAction={nextAction}
      apply={{ mutateAsync, isPending: false } as any} />
  </MemoryRouter>
);

describe("atendimento de pacote do site e recebimento em Operações", () => {
  beforeEach(() => mutateAsync.mockReset().mockResolvedValue("operation-id"));

  it("mostra só o pacote e permite salvar condições sem passar por conferência formal", async () => {
    wrap("requested");
    expect(screen.getByText("Serviços da reserva")).toBeInTheDocument();
    expect(screen.getByText("Pacote Foz")).toBeInTheDocument();
    expect(screen.queryByText("Andamento do processo")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reconfirmar valor do pacote" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Total reconfirmado para todos os viajantes" }), { target: { value: "9.800,00" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar condições" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ action: "conditions", amount: 9800 })));
  });

  it("aceite não abre Operações e confirmação do fornecedor é explícita", async () => {
    wrap("awaiting_client", "book_supplier");
    expect(screen.getByText("Cliente aceitou · confirmar com fornecedor")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar sinal ou pagamento" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reserva confirmada pelo fornecedor" }));
    expect(screen.getByRole("button", { name: /^Salvar$/ })).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: "Fornecedor" }), { target: { value: "supplier-1" } });
    fireEvent.click(screen.getByRole("button", { name: /^Salvar$/ }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ action: "book", supplier: "Fornecedor Fictício" })));
  });

  it("não mostra reserva confirmada antes do aceite", async () => {
    wrap("awaiting_client", "waiting_client");
    expect(screen.queryByRole("button", { name: "Reserva confirmada pelo fornecedor" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Iniciar conferência" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cliente aceitou o valor reconfirmado" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ action: "accept", expectedUpdatedAt: service.updated_at })));
  });

  it("prefill no pedido inicial e permite mudar só um item sem mudar o total", async () => {
    const initial = wrap("requested");
    fireEvent.click(screen.getByRole("button", { name: "Reconfirmar valor do pacote" }));
    expect(screen.getByRole("textbox", { name: "Total reconfirmado para todos os viajantes" })).toHaveValue("10300,00");
    initial.unmount();
    wrap("awaiting_client", "book_supplier");
    fireEvent.click(screen.getByRole("button", { name: "Revisar condições" }));
    expect(screen.getByRole("textbox", { name: "Total reconfirmado para todos os viajantes" })).toHaveValue("9800,00");
    fireEvent.click(screen.getByRole("button", { name: "Editar itens do pacote" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Nome do item 1" }), { target: { value: "Hotel alternativo" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar condições" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      action: "conditions", amount: 9800, expectedUpdatedAt: service.updated_at,
      includedServices: [{ type: "Hospedagem", name: "Hotel alternativo", detail: "Café da manhã" },
        { type: "Aéreo", name: "Voo original", detail: "" }],
    })));
  });

  it("seleciona o fornecedor recém-cadastrado sem confirmar a reserva antes de salvar", async () => {
    wrap("awaiting_client", "book_supplier");
    fireEvent.click(screen.getByRole("button", { name: "Reserva confirmada pelo fornecedor" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Buscar fornecedor" }), { target: { value: "não consta" } });
    expect(screen.getByText("Nenhum fornecedor encontrado.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar novo fornecedor" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar cadastro fictício" }));
    expect(screen.getByRole("combobox", { name: "Fornecedor" })).toHaveValue("new");
    expect(mutateAsync).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Salvar$/ }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ action: "book", supplier: "Novo Fictício" })));
  });

  it("registra sinal real e depois apresenta só o atalho de Operações", async () => {
    const before = wrap("booked");
    fireEvent.click(screen.getByRole("button", { name: "Registrar sinal ou pagamento" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Valor efetivamente recebido" }), { target: { value: "2000" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e abrir em Operações" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ action: "receipt", amount: 2000 })));
    before.unmount();
    wrap("booked", "in_operation", true);
    expect(screen.getByRole("link", { name: "Abrir operação" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar sinal ou pagamento" })).not.toBeInTheDocument();
  });

  it("mostra saldo pendente e atualiza o mesmo cartão com a quitação", async () => {
    render(<SitePackageReceipt fileId="file" total={9800} received={2000} currency="BRL" canEdit />);
    expect(screen.getByText(/Saldo pendente: R.*7\.800,00/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Total recebido até agora, incluindo o sinal" }), { target: { value: "9.800,00" } });
    fireEvent.click(screen.getByRole("button", { name: "Atualizar recebimento" }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith({ action: "receipt", amount: 9800, expectedReceived: 2000 }));
    expect(await screen.findByText(/Quitado/)).toBeInTheDocument();
  });

  it("aceita valores em reais e rejeita valores ambíguos ou inválidos", () => {
    expect(parsePackageAmount("10.000,50")).toBe(10000.50);
    expect(parsePackageAmount("999.99")).toBe(999.99);
    expect(parsePackageAmount("0,015")).toBeUndefined();
    expect(parsePackageAmount("-200")).toBeUndefined();
  });
});
