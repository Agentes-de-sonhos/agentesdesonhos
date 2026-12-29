import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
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
      if (n === 26) {
        expect(hero).toHaveClass("h-auto", "min-h-[360px]", "md:h-[500px]");
        expect(hero).not.toHaveClass("h-[360px]");
      } else {
        expect(hero).toHaveClass("h-[360px]", "md:h-[500px]");
      }
      expect(within(hero).queryByRole("button", { name: /planejar minha viagem/i })).not.toBeInTheDocument();
      const request = r.container.querySelector<HTMLElement>("#cotacao")!;
      expect(within(request).getByRole("heading", { name: "Por onde você quer começar?" })).toBeVisible();
      if (n !== 27) {
        expect(within(request).getByRole("button", { name: "Solicitar" })).toHaveAttribute("data-standard-briefing-request", "true");
      } else {
        expect(request.querySelector("[data-standard-briefing-request]")).toBeNull();
      }
      if (n === 13) {
        expect(hero.closest(".wl-std-dream-trip")).not.toBeNull();
        const footer = within(r.container.querySelector<HTMLElement>("#rodape")!);
        expect(footer.getByRole("img", { name: "Logo Dream Trip Viagens" }).parentElement).not.toHaveClass("bg-white");
        expect(footer.queryByText("Consultoria de viagens nacionais e internacionais sob medida.")).not.toBeInTheDocument();
        const about = within(r.container.querySelector<HTMLElement>("#sobre")!);
        expect(about.getByRole("heading", { name: "A Dream Trip nasceu de uma viagem a Maragogi" })).toBeVisible();
        expect(about.getByText(/Lucas e Paloma sentiram falta/)).toHaveTextContent("comparamos datas, rotas e tarifas");
        expect(about.getByText("Para nós, viajar não é só sobre destinos. É sobre experiências, pessoas e histórias.")).toBeVisible();
        const visa = within(r.container.querySelector<HTMLElement>("#visto-americano")!);
        expect(visa.getByText("Vistos e passaportes")).toBeVisible();
        expect(visa.getByRole("link", { name: "Conhecer a assessoria completa" })).toHaveAttribute("href", expect.stringContaining("/visto-americano"));
        fireEvent.click(visa.getByRole("tab", { name: "Recife" }));
        expect(visa.getByRole("tab", { name: "Recife" })).toHaveAttribute("aria-selected", "true");
        expect(visa.getByText("A consultar")).toBeVisible();
      }

      if (n === 13) {
        const highlights = within(r.container.querySelector<HTMLElement>("#destinos")!);
        expect(highlights.getByRole("heading", { name: "Qual destino combina com a sua próxima viagem?" })).toBeVisible();
        expect(highlights.queryByRole("heading", { name: "Por onde você quer começar?" })).not.toBeInTheDocument();
        fireEvent.click(highlights.getByRole("button", { name: "Créditos das fotos" }));
        const credits = within(document.body).getByRole("dialog", { name: "Créditos das fotos" });
        const creditsPanel = within(credits);
        expect(creditsPanel.getAllByRole("link", { name: "Fonte" })).toHaveLength(6);
        expect(creditsPanel.getByText("Gustavocrocha")).toBeVisible();
        expect(creditsPanel.getByText("Dpalma01")).toBeVisible();
        fireEvent.click(creditsPanel.getByRole("button", { name: "Fechar créditos das fotos" }));
      }
      expectCruiseSeason(r.container);
      const news = within(r.container.querySelector<HTMLElement>("#novidades")!);
      const cta = news.getByRole("button", { name: "Quero receber novidades" });
      expect(news.getByRole("img", { name: n === 26 ? "Asa de avião sobre as nuvens ao pôr do sol" : "Asa de avião vista da janela durante o voo" })).toBeVisible();
      if (n === 13) {
        const social = within(r.container).getByRole("region", { name: "Siga-nos nas redes" });
        expect(social.previousElementSibling?.id).toBe("novidades");
        expect(within(social).getAllByRole("link")).toHaveLength(2);
        const link = within(social).getByRole("link", { name: "Instagram da agência" });
        expect(link).toHaveAttribute("href", "https://www.instagram.com/dream_trip_viagens/");
        expect(link).toHaveAttribute("target", "_blank");
        const facebook = within(social).getByRole("link", { name: "Facebook da agência" });
        expect(facebook).toHaveAttribute("href", "https://www.facebook.com/people/Dream-Trip-Viagens/100090011755005/");
        expect(facebook).toHaveAttribute("target", "_blank");
      }
      if (n === 13 || n === 30) {
        fireEvent.click(cta);
        const dialog = within(document.body).getByRole("dialog", { name: "Quero receber novidades" });
        const popup = within(dialog);
        fireEvent.change(popup.getByLabelText("Primeiro nome"), { target: { value: "Exemplo" } });
        fireEvent.change(popup.getByLabelText("WhatsApp"), { target: { value: "11912345678" } });
        fireEvent.change(popup.getByLabelText("E-mail"), { target: { value: "teste@example.com" } });
        fireEvent.submit(dialog.querySelector("form")!);
        expect(popup.getByText("Teste concluído. Nenhum dado foi enviado.")).toBeVisible();
      }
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
