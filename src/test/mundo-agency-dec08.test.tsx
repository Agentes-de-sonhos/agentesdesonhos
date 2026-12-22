import { HelmetProvider } from "react-helmet-async";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { MUNDO_EM_CORES_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import AgencySiteHome from "@/pages/whitelabel/AgencySiteHome";
import TravelInsurancePage from "@/pages/whitelabel/TravelInsurancePage";
import CarRentalPage from "@/pages/whitelabel/CarRentalPage";
import { agencyServiceLandingMode } from "@/lib/agencyServiceLandings";
import { BAGAGEM_DISNEY_SHIPS, canShowBagagemDisney } from "@/lib/cruiseShips/disneyAgencyRelease";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: vi.fn(async () => ({ data: [], error: null })), auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));
vi.mock("@/lib/resortCuration", async (original) => ({ ...await original<typeof import("@/lib/resortCuration")>(), useAgencyResortCuration: () => ({ data: undefined }) }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ submit: vi.fn(), reset: vi.fn(), state: "idle" }) }));
vi.mock("@/pages/whitelabel/AgencyOffersPage", async (original) => ({
  ...await original<typeof import("@/pages/whitelabel/AgencyOffersPage")>(),
  OfferCard: () => <article>Oferta fictícia para validar ordenação</article>,
  usePublicOffers: (host: string, enabled = true) => ({
    data: enabled && host === "www.omundoemcores.com.br" ? [{ slug: "oferta-teste", status: "published" }] : [],
  }),
}));
afterEach(cleanup);

const info = { ...MUNDO_EM_CORES_PREVIEW_INFO, hostname: "www.omundoemcores.com.br" };
function page(body: React.ReactNode) {
  return render(<HelmetProvider><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{body}</MemoryRouter></QueryClientProvider></HelmetProvider>);
}

describe("O Mundo em Cores: rodada de 8 de dezembro", () => {
  it("mantém as dez seções aprovadas na ordem, sem duplicar o buscador", () => {
    const { container } = page(<AgencySiteLayout info={info}><AgencySiteHome info={info} /></AgencySiteLayout>);
    const ids = ["ofertas", "destinos", "experiencia-xcaret", "ingressos-orlando", "resorts", "passagens-aereas", "encontre-seu-proximo-voo", "autoridade", "campanhas", "sobre"];
    expect([...container.querySelectorAll(ids.map(id => "#" + id).join(","))].map(el => el.id)).toEqual(ids);
    expect(screen.getAllByRole("heading", { name: "O seu próximo voo começa aqui" })).toHaveLength(1);
    const search = within(container.querySelector<HTMLElement>("#encontre-seu-proximo-voo")!);
    expect(search.getByRole("link", { name: /Ver todos os bloqueios/ })).toHaveAttribute("href", expect.stringMatching(/^\/passagens-aereas/));
    expect(container.querySelector("#passagens-aereas")).not.toContainElement(search.getByRole("heading"));
    expect(screen.getByTestId("club-med-snow-home")).toHaveAttribute("id", "campanhas");
  });

  it("abre as três páginas dos Destaques com as fotos correspondentes", () => {
    const { container } = page(<AgencySiteLayout info={info}><AgencySiteHome info={info} /></AgencySiteLayout>);
    const cases = [
      ["cruzeiros", "/cruzeiros/ncl/norwegian-luna", "Norwegian Luna", "ncl_luna_seatrial_56.jpeg"],
      ["club-med", "/club-med-neve", "Club Med na Neve", "89290-tvs3jdgg6p"],
      ["resorts-nacionais", "/resorts-brasil/iberostar-praia-do-forte", "Iberostar Selection Praia do Forte", "iberostar-praia-do-forte.avif"],
    ];
    for (const [key, href, title, image] of cases) {
      const card = container.querySelector<HTMLElement>('#destinos [data-destination="' + key + '"]')!;
      expect(card.tagName).toBe("A");
      expect(card).toHaveAttribute("href", href);
      expect(within(card).getByRole("heading", { name: title })).toBeInTheDocument();
      expect(within(card).getByRole("img")).toHaveAttribute("src", expect.stringContaining(image));
    }
  });

  it("separa somente as três transições solicitadas", () => {
    const { container } = page(<AgencySiteLayout info={info}><AgencySiteHome info={info} /></AgencySiteLayout>);
    const dividers = [...container.querySelectorAll("[data-mundo-section-divider]")];
    expect(dividers.map(el => el.getAttribute("data-mundo-section-divider"))).toEqual(["orlando", "flights", "about"]);
    expect(dividers.map(el => el.previousElementSibling?.querySelector("section")?.id)).toEqual(["experiencia-xcaret", "resorts", "campanhas"]);
  });

  it("usa uma única foto das cinco placas por dispositivo, só no primeiro slide", () => {
    const { container } = page(<AgencySiteLayout info={info}><AgencySiteHome info={info} /></AgencySiteLayout>);
    const photo = screen.getByAltText("Placas: Viagens, Artes, Novidades, Criando Memórias.");
    expect(photo).toHaveAttribute("src", expect.stringContaining("placas-celular.webp"));
    expect(photo.closest("picture")?.querySelector("source")).toHaveAttribute("srcset", expect.stringContaining("placas-panoramico.webp"));
    expect(container.querySelectorAll("#topo img")).toHaveLength(1);
    fireEvent.click(screen.getAllByRole("button", { name: "Ir para o destaque 2" })[0]);
    expect(screen.queryByAltText("Placas: Viagens, Artes, Novidades, Criando Memórias.")).not.toBeInTheDocument();
    expect(screen.getByAltText(/Panorama da baía de Kotor/)).toHaveAttribute("src", "/images/mundo-em-cores/europa-kotor-panoramico.webp");
    expect(container.querySelector("#topo")).toHaveAttribute("data-mundo-europe-hero", "true");
    fireEvent.click(screen.getAllByRole("button", { name: "Ir para o destaque 3" })[0]);
    expect(container.querySelector("#topo")).not.toHaveAttribute("data-mundo-europe-hero");
  });

  it("libera as oito páginas Disney, sem liberar em domínios vizinhos", () => {
    for (const host of ["omundoemcores.com.br", info.hostname]) {
      for (const name of BAGAGEM_DISNEY_SHIPS) expect(canShowBagagemDisney(host, "disney-cruise-line", "disney-" + name)).toBe(true);
      expect(canShowBagagemDisney(host, "disney-cruise-line", "disney-believe")).toBe(false);
    }
    expect(canShowBagagemDisney("shoppingviagens.com.br", "disney-cruise-line", "disney-wish")).toBe(false);
  });

  it("habilita as páginas de serviço no tenant certo e reutiliza o seguro CORIS", () => {
    expect(agencyServiceLandingMode(info.hostname, info.hostname)).toBe("live");
    expect(agencyServiceLandingMode(info.hostname, "bagagemnamao.com.br")).toBeNull();
    const insurance = page(<TravelInsurancePage hostname={info.hostname} info={info} preview={false} />);
    expect(screen.getByRole("heading", { name: "Coris Seguro Viagem" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Cotação de seguro viagem" })).toBeInTheDocument();
    expect(screen.queryByText(/Seguro Viagem GTA|Bagagem na Mão/)).toBeNull();
    insurance.unmount();
    page(<CarRentalPage hostname={info.hostname} info={info} preview={false} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("O carro certo para a sua viagem");
  });
});
