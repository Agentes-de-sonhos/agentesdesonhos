import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, beforeEach, it, expect } from "vitest";
const { invoke, create, increment, limit } = vi.hoisted(() => ({ invoke: vi.fn(), create: vi.fn(), increment: vi.fn(), limit: { canUse: true } }));
vi.mock("@/components/layout/DashboardLayout", () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/components/itinerary/AIGeneratingOverlay", () => ({ AIGeneratingOverlay: () => null }));
vi.mock("@/hooks/useItineraryAiStatus", () => ({ useItineraryAiStatus: () => ({ isLoading: false, isError: false, data: { eligible: true } }) }));
vi.mock("@/hooks/useItineraries", () => ({ useItineraries: () => ({ createItineraryWithAI: create }) }));
vi.mock("@/hooks/useDailyLimit", () => ({ useDailyLimit: () => ({ canUse: limit.canUse, incrementUsage: increment }) }));
vi.mock("@/components/shared/ClientSelector", () => ({ ClientSelector: ({ onChange }: { onChange: (x: { id: string; name: string }) => void }) => <button onClick={() => onChange({ id: "test-client", name: "Cliente Teste" })}>Selecionar Cliente Teste</button> }));
vi.mock("@/lib/quoteAiFiles", () => ({ prepareQuoteFile: async (file: File) => ({ name: file.name, text: "Anotações do cliente: prefere hotel no Chiado." }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
import CriarRoteiroIA from "@/pages/CriarRoteiroIA";

const draft = {
  origin: "", start_date: "2027-10-04", end_date: "2027-10-10", adults: 2, children_ages: [],
  stages: [{ city: "Lisboa", nights: 6, transport: "a_definir", lodging: "a_definir", hotel: "", why: "Base única para um ritmo leve." }],
  must_include: "Fado", avoid: "", essential_request: "", commitments: [], pace: "tranquilo", investment: "a_definir", interests: [], other_interest: "",
  occasion: "", accessibility: "", breaks: "", notes: "", arrival: { mode: "a_definir", time: "", period: "", place: "" }, departure: { mode: "a_definir", time: "", period: "", place: "" },
  outline: [], insights: [], questions: ["Preferem hotel no Chiado?"],
};
async function talk() {
  render(<MemoryRouter><CriarRoteiroIA /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText("Mensagem para a assistente"), { target: { value: "Casal em Lisboa, 4 a 10 de outubro de 2027, querem fado" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
  await screen.findByText("Base única para um ritmo leve.");
}
const generateButton = () => screen.getByRole("button", { name: "Revisar e gerar roteiro" });

describe("Criação de roteiro por conversa", () => {
  beforeEach(() => {
    vi.clearAllMocks(); limit.canUse = true;
    invoke.mockResolvedValue({ data: { draft, reply: "Montei uma base única em Lisboa." }, error: null });
    create.mockResolvedValue({ id: "new-itinerary" });
  });

  it("não cria nada durante a conversa e exige o cliente antes de gerar", async () => {
    await talk();
    expect(screen.getByText("Montei uma base única em Lisboa.")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
    expect(generateButton()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Selecionar Cliente Teste" }));
    expect(generateButton()).toBeEnabled();
    fireEvent.click(generateButton());
    expect(create).not.toHaveBeenCalled();
  });

  it("gera um único roteiro com o briefing da conversa depois da confirmação", async () => {
    await talk();
    fireEvent.click(screen.getByRole("button", { name: "Selecionar Cliente Teste" }));
    fireEvent.click(generateButton());
    const confirm = screen.getByRole("button", { name: "Confirmar e gerar roteiro" });
    fireEvent.click(confirm); fireEvent.click(confirm);
    await waitFor(() => expect(increment).toHaveBeenCalledOnce());
    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0][0]).toMatchObject({
      clientId: "test-client", clientName: "Cliente Teste", destination: "Lisboa", travelersCount: 2, travelPace: "leve",
      briefing: { mustInclude: "Fado", stages: [{ city: "Lisboa", nights: 6 }], startDate: "2027-10-04", endDate: "2027-10-10" },
    });
  });

  it("permite seguir com dúvidas em aberto, mas não com o limite diário atingido", async () => {
    limit.canUse = false;
    await talk();
    fireEvent.click(screen.getByRole("button", { name: "Selecionar Cliente Teste" }));
    expect(generateButton()).toBeEnabled();
    fireEvent.click(generateButton());
    fireEvent.click(screen.getByRole("button", { name: "Confirmar e gerar roteiro" }));
    expect(create).not.toHaveBeenCalled();
  });

  it("reenvia o material anexado nas mensagens seguintes, inclusive após uma falha", async () => {
    render(<MemoryRouter><CriarRoteiroIA /></MemoryRouter>);
    invoke.mockResolvedValueOnce({ data: { error: "Falha." }, error: null });
    fireEvent.change(screen.getByLabelText("Materiais do roteiro"), { target: { files: [new File(["x"], "anotacoes.txt", { type: "text/plain" })] } });
    await screen.findByRole("alert");
    fireEvent.change(screen.getByLabelText("Mensagem para a assistente"), { target: { value: "O que ele disse sobre hotel?" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    await screen.findByText("Base única para um ritmo leve.");
    const expected = [{ name: "anotacoes.txt", text: "Anotações do cliente: prefere hotel no Chiado." }];
    expect(invoke.mock.calls.map(c => c[1].body.materials)).toEqual([expected, expected]);
  });

  it("mantém a conversa e a prévia quando a resposta falha", async () => {
    await talk();
    invoke.mockResolvedValueOnce({ data: { error: "Cota indisponível." }, error: null });
    fireEvent.change(screen.getByLabelText("Mensagem para a assistente"), { target: { value: "Troque por Porto" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    await screen.findByRole("alert");
    expect(screen.getByText("Base única para um ritmo leve.")).toBeInTheDocument();
    expect(screen.getByText("Troque por Porto")).toBeInTheDocument();
  });
});
