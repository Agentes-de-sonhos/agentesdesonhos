import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ClientAreaHome } from "@/components/whitelabel/clientarea/ClientAreaSections";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import type { ClientAreaRequest } from "@/hooks/useClientAreaRequests";
import { locationTextPtBr } from "@/lib/locationDisplay";
import { searchLocations } from "@/lib/locationSearch";

vi.mock("@/lib/citySearchPtBr", () => ({ searchCitiesPtBr: vi.fn(async () => [
  { id: 1, name: "Salvador", admin_name: "Bahia", country: "Brazil" },
]) }));
vi.mock("@/lib/airports", () => ({ searchAirports: vi.fn(async () => [
  { iata: "SSA", city: "Salvador", name: "Aeroporto de Salvador", country: "Brazil" },
]) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));
afterEach(cleanup);
const requests: ClientAreaRequest[] = [{
  id: "pedido-1", created_at: "2026-12-18T12:00:00Z", service_key: "pacotes",
  service_label: "Minha viagem", destination: "Salvador, Bahia, Brazil", stage: "sent",
  items: [
    "Passagem aérea: Origem: São Paulo, Brazil | Destino: Salvador, Bahia, Brazil | 2027-01-12 | Adultos: 2 | Crianças: 1",
    "Hospedagem: Salvador | 2 adultos | Observações: Quarto tranquilo",
    "Seguro viagem: Brasil",
    "Transfer: Aeroporto — Hotel",
  ],
}];
function mount(rows = requests) {
  render(<MemoryRouter><ClientAreaHome info={{ agency_name: "Karibu" } as AgencyDomainInfo}
    clientName="Fernando" onChangeView={vi.fn()} tripsStatus="ready" highlight={null}
    onOpenTrip={vi.fn()} requests={rows} /></MemoryRouter>);
}
describe("Brasil e consulta das solicitações", () => {
  it("apresenta Brasil inclusive em textos antigos sem alterar outros países", () => {
    expect(locationTextPtBr("Salvador, Bahia, Brazil | origem BRAZIL | Portugal")).toBe("Salvador, Bahia, Brasil | origem Brasil | Portugal");
    expect(locationTextPtBr("Brazilian Hotel")).toBe("Brazilian Hotel");
  });
  it("sugere cidades e aeroportos com Brasil", async () => {
    const cities = await searchLocations("city", "Salvador");
    expect(cities[0].value).toBe("Salvador, Bahia, Brasil");
    const airports = await searchLocations("airport", "SSA");
    expect(airports.find((a) => a.id === "airport:SSA")?.secondary).toBe("Aeroporto de Salvador · Brasil");
  });
  it("abre os quatro itens enviados e permite fechar sem modificar o pedido", () => {
    mount();
    const open = screen.getByRole("button", { name: /Minha viagem · 4 itens · Salvador, Bahia, Brasil/ });
    expect(open).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(open);
    const list = screen.getByRole("list", { name: "Serviços solicitados" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(list).toHaveTextContent("São Paulo, Brasil");
    expect(list).toHaveTextContent("Adultos: 2 | Crianças: 1");
    expect(list).toHaveTextContent("Observações: Quarto tranquilo");
    expect(list).not.toHaveTextContent("Brazil");
    fireEvent.click(open);
    expect(open).toHaveAttribute("aria-expanded", "false");
    expect(requests[0].items[0]).toContain("Brazil");
  });
  it("preserva o link de orçamento publicado e não inventa itens ausentes", () => {
    mount([{ ...requests[0], items: [], stage: "quoted", quote_path: "/orcamento/teste123" }]);
    expect(screen.getByRole("link", { name: "Ver orçamento" })).toHaveAttribute("href", "/orcamento/teste123");
    fireEvent.click(screen.getByRole("button", { name: /Ver solicitação/ }));
    expect(screen.getByText("Não há detalhes de itens disponíveis nesta solicitação.")).toBeVisible();
  });
});