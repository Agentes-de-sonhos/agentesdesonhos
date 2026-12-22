import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AgencyBrandBar } from "@/components/whitelabel/AgencySiteLayout";
import { clientAreaSessionKey, writeClientAreaName } from "@/lib/clientAreaAccess";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn(async () => ({ data: null })) }, rpc: vi.fn(async () => ({ data: null })) },
}));

const karibu = "kaributurismo.com.br";
const info = (hostname: string) => ({ hostname, agency_name: "Agência", user_id: "45af6989-0000-4000-8000-000000000001", agency_slug: "agencia" }) as AgencyDomainInfo;
function mount(hostname: string) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><AgencyBrandBar info={info(hostname)} /></MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => { localStorage.clear(); });
afterEach(cleanup);

describe("acesso do cliente no topo do site", () => {
  it("fica em destaque na Karibu, também ao lado do menu do celular e dentro dele", () => {
    window.history.replaceState(null, "", `/?__agency_host=${karibu}`);
    mount(karibu);
    expect(screen.getByTestId("client-account-link")).toHaveTextContent("Área do Cliente");
    expect(screen.getByTestId("client-account-compact")).toHaveTextContent("Entrar");
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(screen.getByTestId("client-account-menu")).toHaveTextContent("Entrar ou criar conta");
  });

  it("passa a saudar quem entrou e volta ao sair, sem recarregar a página", () => {
    window.history.replaceState(null, "", `/?__agency_host=${karibu}`);
    mount(karibu);
    act(() => {
      localStorage.setItem(clientAreaSessionKey(karibu), "simulated-session");
      writeClientAreaName(karibu, "Fernando Nobre");
    });
    expect(screen.getByTestId("client-account-compact")).toHaveTextContent("Olá, Fernando");
    expect(screen.getByTestId("client-account-link")).toHaveTextContent("Olá, Fernando");
    act(() => {
      localStorage.removeItem(clientAreaSessionKey(karibu));
      writeClientAreaName(karibu, null);
    });
    expect(screen.getByTestId("client-account-compact")).toHaveTextContent("Entrar");
  });

  it("vale também para os outros sites com a cesta", () => {
    const other = "bagagemnamao.com.br";
    window.history.replaceState(null, "", `/?__agency_host=${other}`);
    mount(other);
    expect(screen.getByTestId("client-account-link")).toHaveTextContent("Área do Cliente");
    expect(screen.getByTestId("client-account-compact")).toHaveTextContent("Entrar");
  });

  it("não muda o topo da 100 Limites nem das prévias técnicas", () => {
    for (const other of ["100limites.tur.br", "www.100limites.tur.br", "briefing-21-v1.preview.local"]) {
      window.history.replaceState(null, "", `/?__agency_host=${other}`);
      const view = mount(other);
      expect(screen.queryByTestId("client-account-link")).toBeNull();
      expect(screen.queryByTestId("client-account-compact")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
      expect(screen.queryByTestId("client-account-menu")).toBeNull();
      view.unmount();
    }
  });
});

describe("selo Cadastur no topo do celular", () => {
  it("aparece no mesmo tamanho em todos os sites com certificado, ao lado do Entrar e do menu", () => {
    for (const host of [karibu, "immturismo.com.br", "curtiviagens.com.br", "omundoemcores.com.br", "destinoscomaju.com.br", "paraisoviagens.com", "100limites.tur.br"]) {
      window.history.replaceState(null, "", `/?__agency_host=${host}`);
      const view = mount(host);
      const seal = screen.getByTestId("mobile-cadastur");
      expect(seal.querySelector("img")?.className).toContain("h-[30px]");
      expect(seal.parentElement).toContainElement(screen.getByRole("button", { name: "Abrir menu" }));
      view.unmount();
    }
  });

  it("não aparece em site sem certificado enviado", () => {
    window.history.replaceState(null, "", "/?__agency_host=bardelliviagens.com.br");
    mount("bardelliviagens.com.br");
    expect(screen.queryByTestId("mobile-cadastur")).toBeNull();
  });
});
