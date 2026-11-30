import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

const permissions = vi.hoisted(() => ({ library: true }));
vi.mock("@/components/layout/DashboardLayout", () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => permissions.library }) }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => ({ plan: "premium", isPromotor: false }) }));
vi.mock("@/lib/agencyAdminNav", () => ({ useAdminNav: () => ({ isAgencyAdmin: false, quote: () => "/ferramentas-ia/gerar-orcamento", wallet: () => "/ferramentas-ia/trip-wallet", itinerary: () => "/ferramentas-ia/criar-roteiro" }) }));
vi.mock("@/hooks/useQuotes", () => ({ useQuotes: () => ({ quotes: [], isLoading: false }) }));
vi.mock("@/hooks/useTrips", () => ({ useTrips: () => ({ trips: [], isLoading: false }) }));
vi.mock("@/hooks/useItineraries", () => ({ useItineraries: () => ({ itineraries: [], isLoading: false }) }));
vi.mock("@/hooks/useItineraryTemplates", () => ({ useItineraryTemplates: () => ({ templates: [] }) }));
vi.mock("@/hooks/useNotes", () => ({ useNotes: () => ({ notes: [] }) }));
vi.mock("@/hooks/useBookingRequestCapability", () => ({ useBookingRequestCapability: () => ({ canUseBookingRequests: true }) }));
vi.mock("@/hooks/useOffers", () => ({ useOffersEnabled: () => ({ enabled: false, isLoading: false }) }));
vi.mock("@/hooks/useTravelFiles", () => ({ useQuoteFileNumbers: () => ({ quoteFiles: {} }) }));
vi.mock("@/hooks/useAgencyPublicLinkContext", () => ({ useAgencyPublicLinkContext: () => ({ agencyName: "Agência Teste" }) }));
vi.mock("@/workspace/useOpenInternalWindow", () => ({ useOpenInternalWindow: () => vi.fn() }));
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

beforeEach(() => { permissions.library = true; });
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