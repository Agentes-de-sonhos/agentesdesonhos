import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

const permissions = vi.hoisted(() => ({ library: true }));
const quoteFixtures = vi.hoisted(() => ({ data: [] as Record<string, unknown>[] }));
const openWindow = vi.hoisted(() => vi.fn());
vi.mock("@/components/layout/DashboardLayout", () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => permissions.library }) }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => ({ plan: "premium", isPromotor: false }) }));
vi.mock("@/lib/agencyAdminNav", () => ({ useAdminNav: () => ({ isAgencyAdmin: false, quote: (id?: string) => "/ferramentas-ia/gerar-orcamento" + (id ? `/${id}` : ""), wallet: () => "/ferramentas-ia/trip-wallet", itinerary: () => "/ferramentas-ia/criar-roteiro" }) }));
vi.mock("@/hooks/useQuotes", () => ({ useQuotes: () => ({ quotes: quoteFixtures.data, isLoading: false }) }));
vi.mock("@/hooks/useTrips", () => ({ useTrips: () => ({ trips: [], isLoading: false }) }));
vi.mock("@/hooks/useItineraries", () => ({ useItineraries: () => ({ itineraries: [], isLoading: false }) }));
vi.mock("@/hooks/useItineraryTemplates", () => ({ useItineraryTemplates: () => ({ templates: [] }) }));
vi.mock("@/hooks/useNotes", () => ({ useNotes: () => ({ notes: [] }) }));
vi.mock("@/hooks/useBookingRequestCapability", () => ({ useBookingRequestCapability: () => ({ canUseBookingRequests: true }) }));
vi.mock("@/hooks/useOffers", () => ({ useOffersEnabled: () => ({ enabled: false, isLoading: false }) }));
vi.mock("@/hooks/useTravelFiles", () => ({ useQuoteFileNumbers: () => ({ quoteFiles: {} }) }));
vi.mock("@/hooks/useAgencyPublicLinkContext", () => ({ useAgencyPublicLinkContext: () => ({ agencyName: "Agência Teste" }) }));
vi.mock("@/workspace/useOpenInternalWindow", () => ({ useOpenInternalWindow: () => openWindow }));
vi.mock("@/components/itinerary/TemplatesGrid", () => ({ TemplatesGrid: () => <div data-testid="templates-content" /> }));
vi.mock("@/pages/BlocoNotas", () => ({ BlocoNotasContent: () => <div data-testid="texts-content" /> }));
vi.mock("@/pages/BibliotecaImagens", () => ({ default: () => <div data-testid="library-content" /> }));
vi.mock("@/components/itinerary/SaveAsTemplateDialog", () => ({ SaveAsTemplateDialog: () => null }));
vi.mock("@/components/offers/OffersTab", () => ({ OffersTab: () => null }));

import MeusProjetos from "@/pages/MeusProjetos";

function Location() {
  const location = useLocation();
  return <output data-testid="location">{location.search}</output>;
}
function open(tab: string) {
  render(<MemoryRouter initialEntries={[`/meus-projetos?tab=${tab}`]}><MeusProjetos /><Location /></MemoryRouter>);
}
function select(name: string) {
  const tab = screen.getByRole("tab", { name: new RegExp(name) });
  fireEvent.mouseDown(tab, { button: 0, ctrlKey: false });
}

beforeEach(() => { permissions.library = true; quoteFixtures.data = []; openWindow.mockClear(); });
describe("Meus Projetos — Outros", () => {
  it("alterna entre os três conteúdos existentes sem sair de Meus Projetos", () => {
    open("outros");
    expect(screen.getByTestId("templates-content")).toBeInTheDocument();
    select("Textos Prontos");
    expect(screen.getByTestId("texts-content")).toBeInTheDocument();
    select("Biblioteca de Imagens");
    expect(screen.getByTestId("library-content")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("?tab=outros");
  });
  it("links antigos de modelos continuam abrindo os modelos existentes", () => {
    open("modelos");
    expect(screen.getByTestId("templates-content")).toBeInTheDocument();
  });
  it("links antigos de bloco-notas continuam abrindo os textos existentes", () => {
    open("bloco-notas");
    expect(screen.getByTestId("texts-content")).toBeInTheDocument();
  });
  it("não monta a biblioteca sem a permissão de acesso existente", () => {
    permissions.library = false;
    open("outros");
    expect(screen.queryByRole("tab", { name: /Biblioteca de Imagens/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("library-content")).not.toBeInTheDocument();
  });
  it("um link antigo de reservas deixa de montar a central dentro dos projetos", async () => {
    open("reservas");
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("?tab=orcamentos"));
  });
});

describe("Meus Projetos — Orçamentos", () => {
  it("distingue propostas do mesmo cliente e mantém cliente e datas abaixo do título", () => {
    const base = { client_name: "Cliente Demo", destination: "Japão", created_at: "2026-12-16", start_date: "2027-04-20", end_date: "2027-05-10", status: "draft" };
    quoteFixtures.data = [
      { ...base, id: "a", trip_title: "  Japão · Hotéis boutique  " },
      { ...base, id: "b", trip_title: "Japão · Alternativa econômica" },
    ];
    open("orcamentos");
    const first = screen.getByText("Japão · Hotéis boutique");
    expect(first.parentElement?.nextElementSibling).toHaveTextContent("Cliente Demo");
    expect(first.parentElement?.nextElementSibling).toHaveTextContent(/20\/04.*10\/05/);
    expect(screen.getByText("Japão · Alternativa econômica")).toBeInTheDocument();
    fireEvent.click(first);
    expect(openWindow).toHaveBeenCalledWith("/ferramentas-ia/gerar-orcamento/a", "Orçamento — Japão · Hotéis boutique");
    const search = screen.getByPlaceholderText("Buscar por título, cliente ou destino...");
    fireEvent.change(search, { target: { value: "cliente demo" } });
    expect(screen.getByText("Japão · Hotéis boutique")).toBeInTheDocument();
    expect(screen.getByText("Japão · Alternativa econômica")).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "economica" } });
    expect(screen.queryByText("Japão · Hotéis boutique")).not.toBeInTheDocument();
    expect(screen.getByText("Japão · Alternativa econômica")).toBeInTheDocument();
  });

  it("mantém o nome do cliente quando o orçamento antigo não tem título, sem repeti-lo", () => {
    quoteFixtures.data = [{ id: "old", client_name: "Cliente Sem Título", trip_title: "  ", created_at: "2026-12-16" }];
    open("orcamentos");
    expect(screen.getAllByText("Cliente Sem Título")).toHaveLength(1);
  });
});
