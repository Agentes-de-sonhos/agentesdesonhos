import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import AgencyOffersPage from "@/pages/whitelabel/AgencyOffersPage";
import VitrinePublica from "@/pages/VitrinePublica";

const mock = vi.hoisted(() => ({
  showcase: { current: null as null | { id: string } },
  items: { current: [] as Array<{ id: string; title: string; category: string }> },
  loading: { current: false },
  read: vi.fn(), track: vi.fn(), og: vi.fn(),
}));
vi.mock("@/hooks/useShowcase", () => ({
  usePublicShowcase: (slug: string) => {
    mock.read(slug);
    return {
      showcase: mock.showcase.current, profile: null, items: mock.items.current,
      loadingShowcase: mock.loading.current, trackEvent: mock.track,
    };
  },
  getFeaturedLabel: () => "",
}));
vi.mock("@/components/showcase/ShowcaseCard", () => ({
  ShowcaseCard: ({ item }: { item: { title: string } }) => <div>{item.title}</div>,
}));
vi.mock("@/lib/ogMeta", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/ogMeta")>(),
  setOgMeta: mock.og,
}));

const hosts = [
  "www.omundoemcores.com.br", "www.immturismo.com.br", "www.curtiviagens.com.br",
  "www.innovati.tur.br", "www.pristur.com.br", "www.shoppingviagens.com.br",
];

describe("a vitrine secundária não substitui o estado da página de ofertas", () => {
  it.each(hosts)("mantém os cartões, sem aviso vazio em %s", async (hostname) => {
    mock.showcase.current = null;
    mock.items.current = [];
    mock.loading.current = false;
    mock.read.mockClear();
    mock.og.mockClear();
    const rpc = vi.spyOn(supabase, "rpc").mockResolvedValue({
      data: [{ slug: "itacare", title: "Férias em Itacaré", category: "Pacotes", status: "published", channels: ["ofertas"] }],
      error: null,
    } as never);
    try {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      render(<HelmetProvider><MemoryRouter><QueryClientProvider client={client}><AgencyOffersPage info={{
        hostname, agency_name: "Agência Teste", public_slug: "agencia-teste",
      } as AgencyDomainInfo}/></QueryClientProvider></MemoryRouter></HelmetProvider>);
      expect(await screen.findByRole("link", { name: /Férias em Itacaré/ })).toHaveAttribute("href", "/ofertas/itacare");
      await waitFor(() => expect(mock.read).toHaveBeenCalledWith("agencia-teste"));
      expect(screen.queryByText("Nenhuma oferta publicada no momento")).not.toBeInTheDocument();
      expect(screen.queryByText("Nenhuma oferta disponível no momento.")).not.toBeInTheDocument();
      expect(mock.og).not.toHaveBeenCalled();
      expect(rpc).toHaveBeenCalledWith("get_public_offers", { p_hostname: hostname });
    } finally { rpc.mockRestore(); }
  });

  it("mantém a mensagem quando não há ofertas e a vitrine é a fonte principal", () => {
    mock.showcase.current = null;
    mock.items.current = [];
    render(<MemoryRouter><VitrinePublica slugOverride="agencia" tenantFallback={{ agencyName: "Agência Teste" }}/></MemoryRouter>);
    expect(screen.getByText("Nenhuma oferta publicada no momento")).toBeInTheDocument();
  });

  it("esconde a vitrine secundária sem itens e ainda mostra itens legados publicados", () => {
    mock.showcase.current = { id: "vitrine" };
    mock.items.current = [];
    const view = render(<MemoryRouter><VitrinePublica slugOverride="agencia" secondary /></MemoryRouter>);
    expect(view.container.firstChild).toBeNull();
    mock.items.current = [{ id: "1", title: "Oferta legada válida", category: "Pacotes" }];
    view.rerender(<MemoryRouter><VitrinePublica slugOverride="agencia" secondary /></MemoryRouter>);
    expect(screen.getByText("Oferta legada válida")).toBeInTheDocument();
  });
});
