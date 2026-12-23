import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TripCartProvider } from "@/components/whitelabel/TripCart";
import { HotelQuoteBox } from "@/components/hotel-page/HotelQuoteBox";
import { OfferRequestDialog } from "@/pages/whitelabel/AgencyOfferDetail";
import { UsVisaProposalDialog } from "@/components/whitelabel/UsVisaProposalDialog";
import { AgencySportsRequestDialog } from "@/components/whitelabel/AgencySportsRequestDialog";
import { AgencyVisaConsultSection } from "@/components/whitelabel/AgencyVisaConsultSection";
import { clientAreaSessionKey } from "@/lib/clientAreaAccess";
import { readTripCart } from "@/lib/tripCart";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import type { PublicOffer } from "@/lib/offers";

const { invoke, submit, reset } = vi.hoisted(() => ({ invoke: vi.fn(), submit: vi.fn(), reset: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, reset, submit }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const host = "kaributurismo.com.br";
const info = (hostname = host) => ({ hostname, agency_name: "Karibu", user_id: "45af6989-0000-4000-8000-000000000001", agency_slug: "karibu-viagens" }) as AgencyDomainInfo;
const offer = { status: "published", slug: "punta-cana", title: "Férias de julho em Punta Cana", destination: "Punta Cana" } as PublicOffer;
const sportsEvent = { key: "f1", title: "GP de São Paulo" };
const mount = (child: React.ReactNode, hostname = host) =>
  render(<MemoryRouter><TripCartProvider info={info(hostname)}>{child}</TripCartProvider></MemoryRouter>);
const signIn = () => localStorage.setItem(clientAreaSessionKey(host), "simulated-session");
const add = () => fireEvent.click(screen.getByTestId("add-to-trip"));

beforeEach(() => {
  window.history.replaceState(null, "", "/?__agency_host=kaributurismo.com.br");
  localStorage.clear(); sessionStorage.clear(); invoke.mockReset(); submit.mockReset();
  invoke.mockImplementation(async () => ({ data: { items: [] } }));
});
afterEach(cleanup);

describe("cesta Minha Viagem nos demais serviços", () => {
  it("oferta: quem entrou não informa contato e adiciona o pacote à cesta, sem envio avulso", async () => {
    signIn();
    mount(<OfferRequestDialog open onOpenChange={() => {}} info={info()} offer={offer} />);
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
    expect(screen.queryByLabelText("WhatsApp com DDD")).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar solicitação" })).toBeNull();
    add();
    // Sem cidade de saída o item não entra.
    expect(screen.getByText("Informe a cidade de saída.")).toBeVisible();
    expect(readTripCart(host)).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Cidade de saída"), { target: { value: "São Paulo" } });
    add();
    await waitFor(() => expect(readTripCart(host)).toHaveLength(1));
    const [item] = readTripCart(host);
    expect(item).toMatchObject({ service_key: "pacotes", title: offer.title, destination: "Punta Cana" });
    expect(item.summary).toContain("2 adulto(s), 0 criança(s)");
    expect(item.summary).toContain("Cidade de saída: São Paulo");
    expect(item.summary).not.toMatch(/R\$/);
    expect(invoke).not.toHaveBeenCalledWith("submit-agency-site-request", expect.anything());
  });

  it("oferta: visitante também só adiciona à cesta, sem contato nem envio avulso", async () => {
    mount(<OfferRequestDialog open onOpenChange={() => {}} info={info()} offer={offer} />);
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar solicitação" })).toBeNull();
    expect(screen.queryByTestId("client-account-invite")).toBeNull();
    fireEvent.change(screen.getByLabelText("Cidade de saída"), { target: { value: "São Paulo" } });
    add();
    await waitFor(() => expect(readTripCart(host)).toHaveLength(1));
    expect(submit).not.toHaveBeenCalled();
  });

  it("oferta: outra agência com a cesta segue a mesma regra", () => {
    mount(<OfferRequestDialog open onOpenChange={() => {}} info={info("www.immturismo.com.br")} offer={offer} />, "www.immturismo.com.br");
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar solicitação" })).toBeNull();
    expect(screen.getByTestId("add-to-trip")).toBeVisible();
  });

  it("hotel: visitante não vê contato nem 'Confirmar solicitação'; o hotel vai para a cesta", async () => {
    const direct = vi.fn();
    mount(<HotelQuoteBox hotelSlug="all-star-movies" hotelName="Disney's All-Star Movies Resort" onSubmit={direct}
      tripRequest={() => ({ service_key: "hospedagem", service_label: "Hospedagem", summary: "Disney's All-Star Movies Resort | 2 adultos" })} />);
    fireEvent.change(screen.getByLabelText("Entrada"), { target: { value: "2099-01-01" } });
    fireEvent.change(screen.getByLabelText("Saída"), { target: { value: "2099-01-10" } });
    fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }));
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
    expect(screen.queryByRole("button", { name: "Confirmar solicitação" })).toBeNull();
    add();
    await waitFor(() => expect(readTripCart(host)).toHaveLength(1));
    expect(direct).not.toHaveBeenCalled();
  });

  it("oferta: a 100 Limites continua igual, sem cesta nem convite", () => {
    mount(<OfferRequestDialog open onOpenChange={() => {}} info={info("www.100limites.tur.br")} offer={offer} />, "www.100limites.tur.br");
    expect(screen.getByLabelText("Nome completo")).toBeVisible();
    expect(screen.queryByTestId("add-to-trip")).toBeNull();
    expect(screen.queryByTestId("client-account-invite")).toBeNull();
  });

  it("visto americano: quem entrou adiciona a assessoria sem repetir contato", async () => {
    signIn();
    mount(<UsVisaProposalDialog hostname={host} whatsapp={null} agencyName="Karibu" />);
    fireEvent.click(screen.getByRole("button", { name: "Consulte a proposta" }));
    expect(screen.queryByLabelText("Nome completo *")).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar solicitação" })).toBeNull();
    add();
    await waitFor(() => expect(readTripCart(host)).toHaveLength(1));
    expect(readTripCart(host)[0]).toMatchObject({ service_key: "pacotes", title: "Visto americano B1/B2", destination: "Estados Unidos" });
    expect(submit).not.toHaveBeenCalled();
  });

  it("consultoria de visto: quem entrou adiciona à cesta em vez de preencher contato", async () => {
    signIn();
    mount(<AgencyVisaConsultSection hostname={host} content={{ title: "Visto americano", text: "Consultoria", cta: "Quero a consultoria" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Quero a consultoria" }));
    expect(screen.queryByLabelText("Nome")).toBeNull();
    add();
    await waitFor(() => expect(readTripCart(host)).toHaveLength(1));
    expect(readTripCart(host)[0].title).toBe("Consultoria de visto americano");
    expect(submit).not.toHaveBeenCalled();
  });

  it("evento esportivo: quem entrou adiciona o evento com a data, sem etapa de contato", async () => {
    signIn();
    mount(<AgencySportsRequestDialog hostname={host} event={sportsEvent} onClose={() => {}} />);
    expect(screen.queryByRole("button", { name: "Continuar" })).toBeNull();
    expect(screen.getByTestId("add-to-trip")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Data do evento"), { target: { value: "2027-11-07" } });
    add();
    await waitFor(() => expect(readTripCart(host)).toHaveLength(1));
    expect(readTripCart(host)[0]).toMatchObject({ service_key: "ingressos", title: "Evento esportivo — GP de São Paulo" });
    expect(readTripCart(host)[0].summary).toContain("Data: 2027-11-07");
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
  });
});
