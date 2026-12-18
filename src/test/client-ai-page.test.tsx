import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
const { invoke, saveDraft, findExisting } = vi.hoisted(() => ({ invoke: vi.fn(), saveDraft: vi.fn(), findExisting: vi.fn() }));
vi.mock("@/components/layout/DashboardLayout", () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "usuario" } }) }));
vi.mock("@/hooks/useAgencyOwnerId", () => ({ useAgencyOwnerId: () => ({ agencyOwnerId: "agencia" }) }));
vi.mock("@/hooks/useClientAiStatus", () => ({ useClientAiStatus: () => ({ isLoading: false, isError: false, data: { eligible: true } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/lib/clientAi", async importOriginal => ({ ...await importOriginal<object>(), saveClientAiDraft: saveDraft, findExistingClients: findExisting }));
import CadastrarClienteIA from "@/pages/CadastrarClienteIA";

const draft = { questions: ["Qual é o e-mail do Renato?"], clients: [{ id: "c1", name: "Renato Gonçalves", email: "", phone: "11 98765-4321", city: "Campinas", birth_date: "", cpf: "", passport: "", passport_expiry: "", nationality: "", notes: "", travelers: [] }] };
function open() {
  render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><CadastrarClienteIA /></QueryClientProvider></MemoryRouter>);
}
async function talk() {
  open();
  fireEvent.change(screen.getByLabelText("Mensagem para a assistente"), { target: { value: "Novo cliente Renato Gonçalves, 11 98765-4321, Campinas" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
  await screen.findByDisplayValue("Renato Gonçalves");
}

describe("Cadastrar cliente com IA", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invoke.mockResolvedValue({ data: { draft, reply: "Anotei o Renato. Qual é o e-mail dele?" }, error: null });
    saveDraft.mockResolvedValue(1); findExisting.mockResolvedValue([]);
  });

  it("nada é salvo durante a conversa; só depois de revisar e confirmar", async () => {
    await talk();
    expect(screen.getByText("Anotei o Renato. Qual é o e-mail dele?")).toBeInTheDocument();
    expect(saveDraft).not.toHaveBeenCalled();
    const review = screen.getByRole("button", { name: "Revisar e salvar no CRM" });
    await waitFor(() => expect(review).toBeEnabled());
    fireEvent.click(review);
    expect(saveDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar e salvar" }));
    await waitFor(() => expect(saveDraft).toHaveBeenCalledOnce());
    expect(saveDraft.mock.calls[0][1].clients[0]).toMatchObject({ name: "Renato Gonçalves", phone: "11 98765-4321" });
    expect(saveDraft.mock.calls[0].slice(2)).toEqual(["agencia", "usuario"]);
  });

  it("o agente ajusta um campo na prévia e o ajuste é o que vai para o cadastro e para a próxima leitura", async () => {
    await talk();
    fireEvent.change(screen.getByLabelText("Cidade"), { target: { value: "Valinhos" } });
    fireEvent.change(screen.getByLabelText("Mensagem para a assistente"), { target: { value: "sem e-mail" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    expect(invoke.mock.calls[1][1].body.draft.clients[0].city).toBe("Valinhos");
  });

  it("bloqueia o cadastro quando o e-mail já pertence a outro cliente", async () => {
    findExisting.mockResolvedValue([{ clientId: "c1", existingName: "Renato G.", by: "email" }]);
    await talk();
    expect(await screen.findByText(/Este e-mail já é do cliente Renato G\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revisar e salvar no CRM" })).toBeDisabled();
  });

  it("telefone repetido só avisa, sem impedir o cadastro", async () => {
    findExisting.mockResolvedValue([{ clientId: "c1", existingName: "Mariana", by: "phone" }]);
    await talk();
    expect(await screen.findByText(/Este telefone já está no cadastro de Mariana/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Revisar e salvar no CRM" })).toBeEnabled());
  });

  it("nome apagado na prévia impede salvar", async () => {
    await talk();
    fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "" } });
    expect(screen.getByText("Informe o nome do cliente 1.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revisar e salvar no CRM" })).toBeDisabled();
  });

  it("se um e-mail é recusado depois de salvar parte, o motivo aparece e só o cliente pendente pode ser corrigido", async () => {
    const two = { questions: [], clients: [draft.clients[0], { ...draft.clients[0], id: "c2", name: "Paula Souza", email: "paula@exemplo.com", phone: "" }] };
    invoke.mockResolvedValue({ data: { draft: two, reply: "Dois clientes." }, error: null });
    saveDraft.mockImplementationOnce(async (plan: { created: Set<string> }) => { plan.created.add("c1"); throw new Error("Já existe um cliente com o e-mail paula@exemplo.com. Remova-o da prévia ou troque o e-mail."); });
    await talk();
    const review = screen.getByRole("button", { name: "Revisar e salvar no CRM" });
    await waitFor(() => expect(review).toBeEnabled());
    fireEvent.click(review); fireEvent.click(screen.getByRole("button", { name: "Confirmar e salvar" }));
    const retry = await screen.findByRole("button", { name: "Tentar salvar novamente" });
    const [first, second] = screen.getAllByLabelText("Nome completo");
    expect(first).toBeDisabled(); expect(second).toBeEnabled();
    fireEvent.change(screen.getAllByLabelText("E-mail")[1], { target: { value: "" } });
    fireEvent.click(retry); fireEvent.click(screen.getByRole("button", { name: "Confirmar e salvar" }));
    await waitFor(() => expect(saveDraft).toHaveBeenCalledTimes(2));
    expect(saveDraft.mock.calls[1][0]).toBe(saveDraft.mock.calls[0][0]);
    expect(saveDraft.mock.calls[1][1].clients[1].email).toBe("");
  });
});
