import { describe, it, expect, vi } from "vitest";
import { render, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Page from "@/pages/adsPreview/AdsBriefingPreview";
import AgencySiteHome from "@/pages/whitelabel/AgencySiteHome";
import { VIAJE_NA_MAGIA_OFFICIAL_HOSTS, VIAJE_NA_MAGIA_PREVIEW_INFO } from "@/lib/adsBriefingPreview";

vi.mock("@/pages/NotFound", () => ({ default: () => <p>Página não encontrada</p> }));

function expectCruiseSeason(container: HTMLElement) {
  const season = within(container).getByTestId("cruise-season-authority");
  expect(within(season).getByRole("heading", { name: "Viva a Temporada Brasileira 2026-2027" })).toBeVisible();
  expect(within(season).getByRole("link", { name: "Ver os navios" })).toHaveAttribute("href", expect.stringContaining("/cruzeiros/temporada-brasileira-2026-2027"));
  const companies = within(container).getByTestId("cruise-season-companies");
  expect(within(companies).getByText(/^Na .+, você encontra as principais companhias marítimas. Planeje seu próximo cruzeiro\.$/)).toBeVisible();
  expect(within(companies).getAllByRole("img").map((logo) => logo.getAttribute("alt"))).toEqual([
    "Logotipo da Disney Cruise Line",
    "Logotipo da MSC Cruzeiros",
    "Logotipo da Norwegian Cruise Line",
    "Logotipo da Royal Caribbean",
    "Logotipo da Costa Cruzeiros",
  ]);
}

describe("primeira dobra no ponto de entrada de cada prévia", () => {
  it.each([13, 26, 27, 30])("briefing-%s renderiza o mesmo banner e solicitador", async (n) => {
    const job = `briefing-${n}-v1`;
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const r = render(
      <HelmetProvider><QueryClientProvider client={cache}>
        <MemoryRouter initialEntries={[`/ads-briefing-preview/${job}`]}>
          <Routes><Route path="/ads-briefing-preview/:jobId/*" element={<Page />} /></Routes>
        </MemoryRouter>
      </QueryClientProvider></HelmetProvider>,
    );
    try {
      const hero = await waitFor(() => {
        const node = r.container.querySelector<HTMLElement>("#topo");
        expect(node).not.toBeNull();
        return node!;
      }, { timeout: 3500 });
      expect(hero).toHaveAttribute("data-briefing-first-fold", "true");
      expect(hero).toHaveClass("h-[360px]", "md:h-[500px]");
      expect(within(hero).queryByRole("button", { name: /planejar minha viagem/i })).not.toBeInTheDocument();
      const request = r.container.querySelector<HTMLElement>("#cotacao")!;
      expect(within(request).getByRole("heading", { name: "Por onde você quer começar?" })).toBeVisible();
      if (n !== 27) {
        expect(within(request).getByRole("button", { name: "Solicitar" })).toHaveAttribute("data-standard-briefing-request", "true");
      } else {
        expect(request.querySelector("[data-standard-briefing-request]")).toBeNull();
      }
      if (n === 13) expect(hero.closest(".wl-std-dream-trip")).not.toBeNull();

      expectCruiseSeason(r.container);
    } finally {
      r.unmount();
      cache.clear();
    }
  });
  it.each(VIAJE_NA_MAGIA_OFFICIAL_HOSTS)("usa o mesmo bloco no perfil oficial %s", (hostname) => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const r = render(
      <HelmetProvider><QueryClientProvider client={cache}><MemoryRouter>
        <AgencySiteHome info={{ ...VIAJE_NA_MAGIA_PREVIEW_INFO, hostname }} noindex />
      </MemoryRouter></QueryClientProvider></HelmetProvider>,
    );
    try {
      expectCruiseSeason(r.container);
      expect(within(r.container).getByText(/^Na Viaje na Magia Turismo, você encontra/)).toBeVisible();
    } finally {
      r.unmount();
      cache.clear();
    }
  });
});
