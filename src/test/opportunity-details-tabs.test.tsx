vi.mock("@/hooks/usePipelineStages", () => ({ usePipelineStages: () => ({ stages: [{ id: "stage-1", name: "Etapa personalizada" }] }) }));
import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { OpportunityDetailsDrawer } from "@/components/crm/OpportunityDetailsDrawer";

const state = vi.hoisted(() => ({ editAllowed: true, openClient: vi.fn(), changeReminder: vi.fn(async () => {}) }));
vi.mock("@/workspace/useOpenInternalWindow", () => ({ useOpenInternalWindow: () => state.openClient }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => state.editAllowed }) }));
vi.mock("@/lib/agencyAdminNav", () => ({ useAdminNav: () => ({ crm: () => "/crm" }) }));
vi.mock("@/hooks/useOpportunityExtras", () => ({
  useOpportunityLabelAssignments: () => ({ byOpportunity: { "opp-1": [{ id: "tag-1", name: "Prioridade", color: "#225588" }] } }),
  useOpportunityNotes: () => ({ notes: [{ id: "n1", content: "Cliente prefere hotel central" }, { id: "n2", content: "Segunda anotação" }], isLoading: false }),
}));
vi.mock("@/hooks/useOpportunityFollowups", () => ({ useOpportunityFollowups: () => ({ changeFollowup: state.changeReminder, isChangingFollowup: false, followups: [{ id: "f1", follow_up_date: "2099-01-10", note: "Confirmar hotel" }, { id: "f2", follow_up_date: "2099-02-10", note: "Confirmar seguro" }] }) }));
vi.mock("@/components/crm/OpportunitySiteRequests", () => ({ OpportunitySiteRequests: () => <p>Pedido do site: hotel e seguro</p> }));
vi.mock("@/components/crm/OpportunityBookingRequests", () => ({ OpportunityBookingRequests: () => <p>Reserva do orçamento preservada</p> }));
vi.mock("@/components/crm/OpportunityLabelPicker", () => ({ OpportunityLabelPicker: () => <button>Selecionar etiquetas</button> }));
vi.mock("@/components/crm/OpportunityNotesTimeline", () => ({ OpportunityNotesTimeline: () => <textarea aria-label="Nova anotação" /> }));
vi.mock("@/components/crm/CreateOpportunityReminderDialog", () => ({ CreateOpportunityReminderDialog: ({ opportunityId, onClose, reminder }: any) => <div role="dialog" aria-label={reminder ? "Editar lembrete" : "Criar lembrete"}><p>{opportunityId}</p>{reminder && <p>{reminder.note}</p>}<button onClick={onClose}>Cancelar lembrete</button></div> }));
const opportunity = { id: "opp-1", client: { id: "client-1", name: "Cliente Teste" }, destination: "Paris", stage: "new_contact", stage_id: "stage-1", estimated_value: 20000 } as any;
function show(onEdit = vi.fn()) {
  return render(<MemoryRouter><OpportunityDetailsDrawer opportunity={opportunity} open onOpenChange={vi.fn()} onEdit={onEdit} /></MemoryRouter>);
}
function tab(name: string) { fireEvent.mouseDown(screen.getByRole("tab", { name }), { button: 0, ctrlKey: false }); }
afterEach(() => { cleanup(); state.editAllowed = true; state.openClient.mockReset(); state.changeReminder.mockClear(); });
describe("Janela centralizada de oportunidade", () => {
  it("abre no Resumo, exibe etiquetas, próxima data, anotação e seis abas", () => {
    show();
    expect(screen.getByRole("tab", { name: "Resumo" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(screen.getByText("Etapa personalizada")).toBeVisible();
    expect(screen.getByText("10/01/2099")).toBeInTheDocument();
    expect(screen.getByText("Cliente prefere hotel central")).toBeInTheDocument();
    expect(screen.getAllByText("Prioridade").filter((node) => !node.closest('[data-state="inactive"]'))).toHaveLength(1);
  });
  it("mostra todos os lembretes e anotações no Resumo sem ações", () => {
    show();
    expect(screen.getByText("Confirmar seguro")).toBeVisible();
    expect(screen.getByText("Segunda anotação")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Criar lembrete" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver lembretes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adicionar anotação" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Gerenciar etiquetas" })).not.toBeInTheDocument();
  });
  it("abre a ficha do cliente usando uma aba interna", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Abrir Cliente" }));
    expect(state.openClient).toHaveBeenCalledWith("/crm?client=client-1", "Cliente Teste");
  });
  it("mostra o mesmo pedido em Resumo e Solicitação de reserva sem duplicar o conteúdo ativo", () => {
    show();
    expect(screen.getAllByText("Pedido do site: hotel e seguro")).toHaveLength(1);
    tab("Solicitação de reserva");
    expect(screen.getAllByText("Pedido do site: hotel e seguro")).toHaveLength(1);
    expect(screen.getByText("Reserva do orçamento preservada")).toBeVisible();
  });
  it("cria lembrete diretamente na aba e mantém o histórico ao cancelar", () => {
    show(); tab("Lembretes 2");
    fireEvent.click(screen.getByRole("button", { name: "Criar lembrete" }));
    const reminder = screen.getByRole("dialog", { name: "Criar lembrete" });
    expect(within(reminder).getByText("opp-1")).toBeInTheDocument();
    fireEvent.click(within(reminder).getByRole("button", { name: "Cancelar lembrete" }));
    expect(screen.getByText("Confirmar hotel")).toBeVisible();
  });
  it("mantém uma anotação em rascunho ao mudar de aba e permite acessar etiquetas pela aba", () => {
    show(); tab("Anotações");
    fireEvent.change(screen.getByRole("textbox", { name: "Nova anotação" }), { target: { value: "Rascunho não salvo" } });
    tab("Resumo"); tab("Anotações");
    expect(screen.getByRole("textbox", { name: "Nova anotação" })).toHaveValue("Rascunho não salvo");
    tab("Etiquetas");
    expect(screen.getByRole("button", { name: "Selecionar etiquetas" })).toBeVisible();
  });
  it("edita o lembrete selecionado sem fechar a oportunidade", () => {
    show(); tab("Lembretes 2");
    fireEvent.click(screen.getByRole("button", { name: "Editar lembrete de 10/01/2099" }));
    const editor = screen.getByRole("dialog", { name: "Editar lembrete" });
    expect(within(editor).getByText("Confirmar hotel")).toBeVisible();
    fireEvent.click(within(editor).getByRole("button", { name: "Cancelar lembrete" }));
    expect(screen.getByText("Confirmar seguro")).toBeVisible();
  });
  it("exige confirmação antes de excluir e mantém os outros lembretes", async () => {
    show(); tab("Lembretes 2");
    fireEvent.click(screen.getByRole("button", { name: "Excluir lembrete de 10/01/2099" }));
    expect(state.changeReminder).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(state.changeReminder).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir lembrete de 10/01/2099" }));
    fireEvent.click(screen.getByRole("button", { name: /^Excluir lembrete$/ }));
    await waitFor(() => expect(state.changeReminder).toHaveBeenCalledWith({ id: "f1", opportunity_id: "opp-1", original_date: "2099-01-10", remove: true }));
    expect(screen.getByText("Confirmar seguro")).toBeVisible();
  });
  it("mantém o botão de edição e não oferece criar lembrete sem permissão", async () => {
    state.editAllowed = false;
    const edit = vi.fn(); show(edit);
    expect(screen.queryByRole("button", { name: "Criar lembrete" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Editar Oportunidade" }));
    await waitFor(() => expect(edit).toHaveBeenCalledTimes(1));
  });
});
