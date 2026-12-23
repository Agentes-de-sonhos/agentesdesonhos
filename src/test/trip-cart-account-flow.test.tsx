import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TripCartProvider } from "@/components/whitelabel/TripCart";
import { HotelQuoteBox } from "@/components/hotel-page/HotelQuoteBox";
import { AgencyQuoteJourney } from "@/components/whitelabel/AgencyQuoteJourney";
import { clientAreaSessionKey } from "@/lib/clientAreaAccess";
import { tripCartStorageKey } from "@/lib/tripCart";
import { initialServiceValues, serviceByKey } from "@/lib/agencySiteRequests";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

const { invoke, submit } = vi.hoisted(() => ({ invoke: vi.fn(), submit: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, reset: vi.fn(), submit }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const host = "kaributurismo.com.br";
const profile = { name: "Cliente de Teste", email: "cliente@example.com", phone: "11900000000" };
const info = (hostname = host) => ({ hostname, agency_name: "Karibu", user_id: "45af6989-0000-4000-8000-000000000001", agency_slug: "karibu-viagens" }) as AgencyDomainInfo;
const item = { id: "item-0001", service_key: "hospedagem", title: "Hospedagem", summary: "Hotel teste | 2 adultos", destination: "Recife", added_at: "2026-12-18T12:00:00Z" };
function mount(hostname = host, child: React.ReactNode = null) {
  return render(<MemoryRouter><TripCartProvider info={info(hostname)}>{child}</TripCartProvider></MemoryRouter>);
}
async function openCart() { fireEvent.click(screen.getByTestId("trip-cart-button")); await screen.findByRole("dialog"); }
beforeEach(() => {
  window.history.replaceState(null, "", "/?__agency_host=kaributurismo.com.br");
  localStorage.clear(); sessionStorage.clear(); invoke.mockReset(); submit.mockReset();
  localStorage.setItem(tripCartStorageKey(host), JSON.stringify([item]));
  invoke.mockImplementation(async (_name, { body }) => ({ data: body.action === "profile" ? { profile } : { items: [] } }));
  submit.mockResolvedValue({ success: true });
});
afterEach(cleanup);
describe("cesta da Karibu para quem entrou", () => {
  it("usa o contato da conta sem campos repetidos e só envia com autorização", async () => {
    localStorage.setItem(clientAreaSessionKey(host), "simulated-session"); mount(); await openCart();
    await waitFor(() => expect(screen.getByRole("button", { name: "Solicitar cotação completa" })).toBeEnabled());
    // Sem cartão de identificação: quem entrou já sabe que está na própria conta.
    expect(screen.queryByText("Solicitação vinculada à sua conta")).toBeNull();
    expect(screen.queryByText(profile.name)).toBeNull();
    expect(screen.queryByText(new RegExp(profile.email))).toBeNull();
    expect(screen.queryByTestId("client-account-invite")).toBeNull();
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
    expect(screen.queryByLabelText("WhatsApp")).toBeNull();
    expect(screen.queryByLabelText("E-mail")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Solicitar cotação completa" }));
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(/Autorizo a Karibu/));
    fireEvent.click(screen.getByRole("button", { name: "Solicitar cotação completa" }));
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ lead_name: profile.name, lead_email: profile.email, lead_phone: profile.phone, service_key: "pacotes" }), expect.objectContaining({ signedInCart: expect.objectContaining({ hostname: host }) }));
  });
  it("mantém contato editável para visitante", async () => {
    mount(); await openCart();
    expect(screen.getByLabelText("Nome completo")).toBeVisible();
    expect(screen.getByLabelText("WhatsApp")).toBeVisible();
    expect(screen.getByLabelText("E-mail")).toBeVisible();
  });
  it("convida o visitante a entrar, criar conta ou seguir sem conta", async () => {
    invoke.mockImplementation(async (_name, { body }) => ({ data: body.action === "config" ? { self_signup: true } : { items: [] } }));
    mount("www.kaributurismo.com.br"); await openCart();
    const invite = screen.getByTestId("client-account-invite");
    expect(invite).toHaveTextContent("continue como visitante");
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", expect.stringContaining("/area-do-cliente"));
    expect(await screen.findByRole("link", { name: "Criar conta" })).toHaveAttribute("href", expect.stringContaining("criar=1"));
    expect(screen.getByLabelText("Nome completo")).toBeVisible();
  });
  it("não oferece criar conta quando a agência não permite", async () => {
    mount(); await openCart();
    expect(screen.getByRole("link", { name: "Entrar" })).toBeVisible();
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("client-area-auth", expect.objectContaining({ body: expect.objectContaining({ action: "config" }) })));
    expect(screen.queryByRole("link", { name: "Criar conta" })).toBeNull();
  });
  it("mantém os campos enquanto o cliente logado completa o contato que falta", async () => {
    localStorage.setItem(clientAreaSessionKey(host), "simulated-session");
    invoke.mockImplementation(async (_name, { body }) => ({ data: body.action === "profile" ? { profile: { name: "", email: "", phone: "" } } : { items: [] } }));
    mount(); await openCart();
    const name = await screen.findByLabelText("Nome completo");
    fireEvent.change(name, { target: { value: "Cliente de Teste" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "cliente@example.com" } });
    expect(screen.getByLabelText("Nome completo")).toBeVisible();
  });
  it("bloqueia envio se não carregar a conta e permite repetir", async () => {
    localStorage.setItem(clientAreaSessionKey(host), "simulated-session");
    invoke.mockImplementation(async (_name, { body }) => ({ data: body.action === "profile" ? null : { items: [] } }));
    mount(); await openCart(); await screen.findByRole("button", { name: "Tentar novamente" });
    expect(screen.getByRole("button", { name: "Solicitar cotação completa" })).toBeDisabled();
    invoke.mockImplementation(async (_name, { body }) => ({ data: body.action === "profile" ? { profile } : { items: [] } }));
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Solicitar cotação completa" })).toBeEnabled());
  });
  it("libera o fluxo de visitante automaticamente quando a sessão expirou", async () => {
    localStorage.setItem(clientAreaSessionKey(host), "expired-session");
    invoke.mockImplementation(async (_name, { body }) => {
      if (body.action === "config") return { data: { self_signup: true }, error: null };
      return { data: null, error: { context: { status: 401, json: async () => ({ error: "Sessão expirada." }) } } };
    });
    mount(); await openCart();
    expect(await screen.findByLabelText("Nome completo")).toBeVisible();
    expect(screen.getByLabelText("WhatsApp")).toBeVisible();
    expect(screen.getByLabelText("E-mail")).toBeVisible();
    expect(screen.getByTestId("client-account-invite")).toBeVisible();
    expect(screen.getByRole("button", { name: "Solicitar cotação completa" })).toBeEnabled();
    expect(localStorage.getItem(clientAreaSessionKey(host))).toBeNull();
  });
  it("permite continuar como visitante se houver erro temporário ao validar a conta", async () => {
    localStorage.setItem(clientAreaSessionKey(host), "simulated-session");
    invoke.mockImplementation(async (_name, { body }) => ({ data: body.action === "profile" ? null : { items: [] } }));
    mount(); await openCart();
    fireEvent.click(await screen.findByRole("button", { name: "Continuar como visitante" }));
    expect(screen.getByLabelText("Nome completo")).toBeVisible();
    expect(screen.getByTestId("client-account-invite")).toBeVisible();
    expect(screen.getByRole("button", { name: "Solicitar cotação completa" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Visitante Teste" } });
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "11999990000" } });
    fireEvent.click(screen.getByLabelText(/Autorizo a Karibu/));
    fireEvent.click(screen.getByRole("button", { name: "Solicitar cotação completa" }));
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ lead_name: "Visitante Teste", lead_phone: "11999990000", service_key: "pacotes" }), undefined);
  });
  it("não libera cesta nem fluxo especial em outro site", () => {
    const other = "destinoscomaju.com.br";
    localStorage.setItem(clientAreaSessionKey(other), "simulated-session");
    mount(other); expect(screen.queryByTestId("trip-cart-button")).toBeNull();
  });
  it("o cliente logado adiciona o serviço sem envio avulso ou contato", async () => {
    localStorage.setItem(clientAreaSessionKey(host), "simulated-session");
    const aereo = serviceByKey("aereo"); const close = vi.fn();
    mount(host, <AgencyQuoteJourney hostname={host} agencyName="Karibu" open onOpenChange={close} primaryService="aereo" quickValues={{ ...initialServiceValues(aereo), tipo_viagem: "Ida e volta", origem: "São Paulo", destino: "Lisboa", data_ida: "2027-01-10", data_volta: "2027-01-20", adultos: "2", criancas: "0", flexibilidade: "Datas fixas" }} />);
    fireEvent.click(screen.getByRole("button", { name: /^continuar$/i }));
    fireEvent.click(screen.getByText(/enviar somente aéreo/i));
    expect(screen.getByRole("heading", { name: /^Adicionar à sua viagem$/ })).toBeVisible();
    expect(screen.queryByText("Como podemos falar com você?")).toBeNull();
    const review = screen.getByTestId("wlq-service-review");
    expect(review).toHaveTextContent("São Paulo");
    expect(review).toHaveTextContent("Lisboa");
    expect(review).toHaveTextContent("10/01/2027");
    expect(review).toHaveTextContent("20/01/2027");
    expect(review).toHaveTextContent("Adultos: 2");
    expect(screen.queryByRole("button", { name: /enviar solicitação/i })).toBeNull();
    expect(screen.queryByLabelText(/^Nome/)).toBeNull();
    fireEvent.change(screen.getByLabelText("Observações (opcional)"), { target: { value: "Preferimos voo direto" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar à minha viagem" }));
    expect(close).toHaveBeenCalledWith(false);
    expect(submit).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId("trip-cart-button")).toHaveTextContent("Minha Viagem (2)"));
    await openCart();
    expect(screen.getByRole("dialog")).toHaveTextContent("Preferimos voo direto");
  });
  it("mantém confirmação de hotel sem opção de cesta e usa só adicionar quando disponível", () => {
    localStorage.setItem(clientAreaSessionKey(host), "simulated-session");
    const direct = vi.fn();
    const view = mount(host, <HotelQuoteBox hotelSlug="hotel" hotelName="Hotel Teste" onSubmit={direct} />);
    fireEvent.change(screen.getByLabelText("Entrada"), { target: { value: "2099-01-10" } });
    fireEvent.change(screen.getByLabelText("Saída"), { target: { value: "2099-01-20" } });
    fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }));
    expect(screen.getByRole("button", { name: "Confirmar solicitação" })).toBeVisible();
    view.unmount();
    mount(host, <HotelQuoteBox hotelSlug="hotel" hotelName="Hotel Teste" onSubmit={direct} tripRequest={() => ({ service_key: "hospedagem", service_label: "Hospedagem", summary: "Hotel Teste | 2 adultos" })} />);
    fireEvent.change(screen.getByLabelText("Entrada"), { target: { value: "2099-01-10" } });
    fireEvent.change(screen.getByLabelText("Saída"), { target: { value: "2099-01-20" } });
    fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }));
    expect(screen.queryByRole("button", { name: "Confirmar solicitação" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar à minha viagem" }));
    expect(direct).not.toHaveBeenCalled();
    expect(screen.getByTestId("trip-cart-button")).toHaveTextContent("Minha Viagem (2)");
  });

});
