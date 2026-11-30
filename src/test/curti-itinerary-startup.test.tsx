import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { AgencyDomainGate } from "@/components/routing/AgencyDomainGate";
import { isCurtiItineraryStartup } from "@/components/public/CurtiItineraryStartup";

const mocks = vi.hoisted(() => ({
  domain: vi.fn(),
  code: vi.fn(),
  state: { content: null as Promise<void> | null },
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.code } }));
vi.mock("@/hooks/usePublicLoaderBrand", () => ({ usePublicLoaderBrand: () => ({}) }));
vi.mock("@/lib/agencyDomains", async (original) => ({
  ...await original<typeof import("@/lib/agencyDomains")>(),
  fetchAgencyDomain: mocks.domain,
}));

vi.mock("@/components/routing/AgencyDomainRoutes", async () => {
  const { MemoryRouter } = await import("react-router-dom");
  const { default: RoteiroPublicoV2 } = await import("@/pages/RoteiroPublicoV2");
  return {
    default: () => <MemoryRouter><RoteiroPublicoV2 agencySlugOverride="curti" accessCodeOverride="abc" /></MemoryRouter>,
  };
});

vi.mock("@/pages/RoteiroPublico", async () => {
  const { useEffect, useState } = await import("react");
  const { useCurtiItineraryStartup } = await import("@/components/public/CurtiItineraryStartup");
  return {
    default: function FakeContent() {
      const [done, setDone] = useState(false);
      useEffect(() => { void mocks.state.content?.then(() => setDone(true)); }, []);
      useCurtiItineraryStartup(done);
      return done ? <p>Roteiro carregado</p> : <span data-testid="reading-itinerary" />;
    },
  };
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

function renderGate() {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { hostname: "www.curtiviagens.com.br", pathname: "/roteiro/abc", search: "", hash: "", protocol: "https:" },
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = <QueryClientProvider client={client}><AgencyDomainGate><p>Sem agência</p></AgencyDomainGate></QueryClientProvider>;
  return { ...render(view), view };
}

const domain = { hostname: "www.curtiviagens.com.br", agency_slug: "curti", user_id: "owner" };

it("keeps exactly the same logo on screen across domain, code and itinerary loading", async () => {
  const content = deferred<void>();
  mocks.state.content = content.promise;
  const agency = deferred<typeof domain>();
  const code = deferred<{data: object, error: null}>();
  mocks.domain.mockReturnValueOnce(agency.promise);
  mocks.code.mockReturnValueOnce(code.promise);
  const { container } = renderGate();
  const logo = screen.getByRole("status").querySelector("img");
  expect(logo).toHaveClass("animate-brand-breathe");
  expect(container.querySelector("svg, .animate-brand-sheen, .animate-brand-halo")).toBeNull();

  await act(async () => agency.resolve(domain));
  await waitFor(() => expect(mocks.code).toHaveBeenCalled());
  expect(screen.getByRole("status").querySelector("img")).toBe(logo);

  await act(async () => code.resolve({ data: { itinerary: { share_token: "token" } }, error: null }));
  await screen.findByTestId("reading-itinerary");
  expect(screen.getByRole("status").querySelector("img")).toBe(logo);

  await act(async () => content.resolve());
  await screen.findByText("Roteiro carregado");
  expect(screen.queryByRole("status")).toBeNull();
});

it("removes the logo if the link is unavailable", async () => {
  mocks.domain.mockResolvedValueOnce(domain);
  mocks.code.mockResolvedValueOnce({ data: { error: "Roteiro não encontrado" }, error: null });
  renderGate();
  await screen.findByText("Roteiro não encontrado");
  expect(screen.queryByRole("status")).toBeNull();
});

it("never scopes the effect to other domains or document types", () => {
  expect(isCurtiItineraryStartup("curtiviagens.com.br", "/roteiro/abc/")).toBe(true);
  expect(isCurtiItineraryStartup("www.curtiviagens.com.br", "/orcamento/abc")).toBe(false);
  expect(isCurtiItineraryStartup("www.curtiviagens.com.br", "/")).toBe(false);
  expect(isCurtiItineraryStartup("vitrine.tur.br", "/roteiro/abc")).toBe(false);
  expect(isCurtiItineraryStartup("other.tur.br", "/roteiro/abc")).toBe(false);
});
