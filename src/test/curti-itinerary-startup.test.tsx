import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { AgencyDomainGate } from "@/components/routing/AgencyDomainGate";
import { agencyDocumentKind, isPlatformDocumentPath, useAgencyStartupContent } from "@/components/public/PublicAgencyStartup";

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
  const { useAgencyStartupContent } = await import("@/components/public/PublicAgencyStartup");
  return {
    default: function FakeContent() {
      const [done, setDone] = useState(false);
      useEffect(() => { void mocks.state.content?.then(() => setDone(true)); }, []);
      useAgencyStartupContent(done);
      return done ? <p>Roteiro carregado</p> : <span data-testid="reading-itinerary" />;
    },
  };
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

function renderGate(pathname = "/roteiro/abc") {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { hostname: "www.curtiviagens.com.br", pathname, search: "", hash: "", protocol: "https:" },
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
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
});

it("removes the logo if the link is unavailable", async () => {
  mocks.domain.mockResolvedValueOnce(domain);
  mocks.code.mockResolvedValueOnce({ data: { error: "Roteiro não encontrado" }, error: null });
  renderGate();
  await screen.findByText("Roteiro não encontrado");
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
});

it("distinguishes public documents from ordinary agency routes", () => {
  expect(agencyDocumentKind("/roteiro/abc/")).toBe("roteiro");
  expect(agencyDocumentKind("/orcamento/abc")).toBe("orcamento");
  expect(agencyDocumentKind("/carteira/abc")).toBe("carteira");
  expect(agencyDocumentKind("/")).toBeNull();
  expect(agencyDocumentKind("/blog/destinos")).toBeNull();
  expect(agencyDocumentKind("/fatura/abc")).toBeNull();
  expect(isPlatformDocumentPath("seuorcamento.tur.br", "/agencia/PUBLIC_CODE123")).toBe(true);
  expect(isPlatformDocumentPath("vitrine.tur.br", "/c/old-wallet")).toBe(true);
  expect(isPlatformDocumentPath("agentesdesonhos.com.br", "/financeiro/minhas-configuracoes")).toBe(false);
});

it("shows no substitute or replacement brand for an unregistered agency on a dedicated public host", async () => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { hostname: "seuorcamento.tur.br", pathname: "/sem-site/TEST_CODE1234", search: "", hash: "", protocol: "https:" },
  });
  const client = new QueryClient();
  function Quote({ finished }: { finished: boolean }) {
    useAgencyStartupContent(finished, finished ? "/terra-logo.png" : null);
    return finished ? <p>Orçamento</p> : null;
  }
  const view = (finished: boolean) => <QueryClientProvider client={client}><AgencyDomainGate><Quote finished={finished} /></AgencyDomainGate></QueryClientProvider>;
  const { rerender } = render(view(false));
  const stage = screen.getByRole("status");
  expect(stage.children).toHaveLength(0);
  rerender(view(true));
  expect(screen.getByRole("status")).toBe(stage);
  expect(stage.querySelector("img")).toHaveAttribute("src", "/terra-logo.png");
  expect(stage.children).toHaveLength(1);
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  expect(screen.getByText("Orçamento")).toBeVisible();
});

it("pulses on the home entry but never on an agency's internal URL", () => {
  mocks.domain.mockReturnValue(new Promise(() => {}));
  const home = renderGate("/");
  expect(screen.getByRole("status").querySelector("img")).toHaveClass("animate-brand-breathe");
  home.unmount();
  renderGate("/blog/destinos");
  expect(screen.queryByRole("status")).toBeNull();
});

it.each(["www.shoppingviagens.com.br", "www.immturismo.com.br"])(
  "keeps the same centered logo while the homepage loads on %s",
  async (hostname) => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { hostname, pathname: "/", search: "", hash: "", protocol: "https:" },
    });
    const agency = deferred<{ hostname: string; agency_slug: string; user_id: string }>();
    mocks.domain.mockReturnValueOnce(agency.promise);
    mocks.state.content = null;
    mocks.code.mockReturnValueOnce({ data: { error: "Roteiro não encontrado" }, error: null });
    const client = new QueryClient();
    const tree = render(<QueryClientProvider client={client}><AgencyDomainGate><p>Sem agência</p></AgencyDomainGate></QueryClientProvider>);
    const loader = tree.container.querySelector("[data-agency-public-startup]");
    const mark = loader?.querySelector(".agency-startup-logo-anchor img");
    expect(mark).toBeInTheDocument();
    expect(mark).toHaveClass("animate-brand-breathe", "motion-reduce:animate-none");
    await act(async () => agency.resolve({ hostname, agency_slug: "fixture", user_id: "owner" }));
    await tree.findByText("Roteiro não encontrado");
    expect(tree.container.querySelectorAll("[data-agency-public-startup]")).toHaveLength(1);
    expect(loader?.querySelector(".agency-startup-logo-anchor img")).toBe(mark);
    await waitFor(() => expect(tree.container.querySelector("[data-agency-public-startup]")).toBeNull());
    expect(tree.container.querySelector(".animate-brand-breathe, .animate-spin")).toBeNull();
    tree.unmount();
  },
);

it("never covers internal app pages with the public document opening", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync("src/App.tsx", "utf8");
  const documents = new Set(["orcamento", "roteiro", "viagem", "c", "v"]);
  const prefixes = [...app.matchAll(/path="\/([a-z0-9-]+)\/:[A-Za-z]+"/g)].map((m) => m[1]).filter((p) => !documents.has(p));
  expect(prefixes).toEqual(expect.arrayContaining(["reservas", "captura-cartao", "mentorias", "cursos"]));
  for (const prefix of prefixes) {
    expect(isPlatformDocumentPath("app.agentesdesonhos.com.br", `/${prefix}/3f2b8c1e-9a4d-4c6b-8e21-0a1b2c3d4e5f`), prefix).toBe(false);
  }
  expect(isPlatformDocumentPath("app.agentesdesonhos.com.br", "/curti/nUaxXacxFpDEyAp46nY9")).toBe(true);
});
