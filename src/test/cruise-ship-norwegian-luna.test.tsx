import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/lib/cruiseShips/harmonyAssets", () => ({ HARMONY_ASSETS: { caribbean: "/geo.json" } }));
vi.mock("leaflet", () => ({ default: null }));
vi.mock("leaflet/dist/leaflet.css", () => ({}));
const submit = vi.fn();
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, submit, reset: vi.fn() }) }));

import { NORWEGIAN_LUNA as luna } from "@/lib/cruiseShips/norwegianLuna";
import { CRUISE_SHIPS, findCruiseShip } from "@/lib/cruiseShips";
import { SEASON_SHIPS } from "@/lib/cruiseShips/season";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import CruiseShipRoutePage from "@/pages/whitelabel/CruiseShipRoutePage";
import { withLunaSpecialty, LUNA_AGENCY_PATH } from "@/lib/cruiseShips/lunaAgencyRelease";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import CruiseShipLovablePreview from "@/pages/whitelabel/CruiseShipLovablePreview";

describe("Norwegian Luna", () => {
  beforeEach(() => submit.mockClear());
  it("is reachable by direct route but never listed or in the Brazilian season", () => {
    expect(findCruiseShip("ncl", "norwegian-luna")).toBe(luna);
    expect(CRUISE_SHIPS).not.toContain(luna);
    expect(SEASON_SHIPS).not.toContain(luna);
  });
  it("adds a nested Navio Luna item only on O Mundo em Cores", () => {
    const nav = [{ label: "Especialidades", to: "/#campanhas", children: [{ label: "Disney", to: "/disney" }] }];
    for (const host of ["www.omundoemcores.com.br", "omundoemcores.com.br"]) {
      const links = withLunaSpecialty(nav, host);
      expect(links[0].children[1]).toMatchObject({ label: "Norwegian Cruise Line", children: [{ label: "Navio Luna", to: LUNA_AGENCY_PATH }] });
      expect(withLunaSpecialty(links, host)).toEqual(links);
    }
    expect(withLunaSpecialty(nav, "www.curtiviagens.com.br")).toBe(nav);
    expect(withLunaSpecialty(nav, "briefing-14-v1.preview.local")).toBe(nav);
  });
  const publicRoute = (hostname: string) => render(
    <MemoryRouter initialEntries={[LUNA_AGENCY_PATH]}><Routes><Route path="/cruzeiros/:line/:ship"
      element={<CruiseShipRoutePage info={{ hostname, agency_name: "O Mundo em Cores" } as AgencyDomainInfo} />} /></Routes></MemoryRouter>
  );
  it("keeps stats, shows cabin descriptions directly, and removes duplicate sections on the agency page", () => {
    publicRoute("www.omundoemcores.com.br");
    const page = screen.getByTestId("cruise-ship-page");
    expect(page).toHaveClass("csp-luna-editorial");
    expect(within(page).queryByRole("navigation", { name: "Seções" })).not.toBeInTheDocument();
    expect(within(page).getByRole("link", { name: /Conhecer os roteiros/ })).toHaveAttribute("href", "#csp-roteiros");
    const cabins = within(page).getByRole("region", { name: "Cabines do Norwegian Luna" });
    expect(cabins).toHaveClass("csp-luna-cabin-rail");
    expect(cabins).toHaveAttribute("tabindex", "0");
    expect(within(page).getByText(/Deslize para ver as outras cabines/)).toBeInTheDocument();
    expect(within(cabins).getAllByRole("article")).toHaveLength(luna.cabins.items.length);
    expect(within(cabins).getAllByRole("button", { name: /Tenho interesse/ })).toHaveLength(luna.cabins.items.length);
    const seasons = within(page).getByRole("region", { name: "Temporadas do Norwegian Luna" });
    expect(seasons).toHaveClass("csp-luna-season-rail");
    expect(seasons).toHaveAttribute("tabindex", "0");
    expect(within(seasons).getAllByRole("article")).toHaveLength(3);
    expect(within(seasons).getByText(/até abril de 2027/i)).toBeInTheDocument();
    expect(within(seasons).getByText(/abril a outubro de 2027/i)).toBeInTheDocument();
    expect(within(seasons).getByText(/outubro de 2027 a abril de 2028/i)).toBeInTheDocument();
    expect(within(page).getByText("3.565")).toBeInTheDocument();
    expect(within(page).queryByRole("button", { name: "Ver ficha técnica" })).not.toBeInTheDocument();
    expect(within(page).queryByText("Mais tempo ao ar livre", { exact: true })).not.toBeInTheDocument();
    expect(within(page).queryByText("Conhecer a categoria +")).not.toBeInTheDocument();
    expect(within(page).getByText(/A cabine não tem janela/)).toBeInTheDocument();
    fireEvent.click(within(page).getByRole("tab", { name: "Entretenimento" }));
    expect(within(page).getByText(/Os grandes sucessos de Elton John ganham o palco/)).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Solicitar orçamento" })).toBeInTheDocument();
  });
  it.each(["www.omundoemcores.com.br", "omundoemcores.com.br"])("limits both responsive mascot placements to the agency on %s", (hostname) => {
    publicRoute(hostname);
    const image = screen.getByRole("img", { name: /Mascote de O Mundo em Cores/ });
    expect(image).toHaveAttribute("src", "/images/norwegian-luna/mascote-o-mundo-em-cores.webp");
    expect(image).toHaveAttribute("loading", "lazy");
    expect(image.closest("section")).toHaveClass("quote-luna-with-mascot");
    expect(image.closest(".luna-quote-brand")).toContainElement(image);
    const dock = document.querySelector(".mobile-quote-dock")!;
    expect(dock.querySelector(".luna-mobile-mascot")).toHaveAttribute("src", image.getAttribute("src"));
    expect(dock.querySelector(".luna-mobile-mascot")).toHaveAttribute("alt", "");
    expect(within(dock as HTMLElement).getByRole("link", { name: /Solicitar orçamento/, hidden: true })).toHaveAttribute("href", "#csp-orcamento");
    expect(screen.getByRole("form", { name: "Solicitar orçamento" })).toBeInTheDocument();
  });
  it("does not include the agency mascot when the shared Luna content is reused on another host", () => {
    render(<CruiseShipPage ship={luna} hostname="www.curtiviagens.com.br" />);
    expect(screen.queryByRole("img", { name: /Mascote de O Mundo em Cores/ })).not.toBeInTheDocument();
    expect(document.querySelector(".luna-mobile-mascot")).not.toBeInTheDocument();
    expect(document.querySelector(".csp-luna-cabin-rail")).not.toBeInTheDocument();
    expect(screen.queryByText(/Deslize para ver as outras cabines/)).not.toBeInTheDocument();
  });
  it("blocks direct Luna access on other agencies", () => {
    publicRoute("www.curtiviagens.com.br");
    expect(screen.getByRole("heading", { name: "Página indisponível" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Solicitar orçamento" })).toBeNull();
  });
  it("sends a structured quote using only the authorized agency hostname", () => {
    submit.mockClear();
    publicRoute("www.omundoemcores.com.br");
    const form = screen.getByRole("form", { name: "Solicitar orçamento" });
    fireEvent.change(within(form).getByLabelText("Nome completo"), { target: { value: "Pessoa Teste" } });
    fireEvent.change(within(form).getByLabelText("WhatsApp com DDD"), { target: { value: "11999999999" } });
    fireEvent.change(within(form).getByLabelText("Roteiro de interesse"), { target: { value: "product:LUNA7MIARTBBPICMACZMMIA" } });
    fireEvent.click(within(form).getByRole("checkbox", { name: /Concordo/ }));
    expect(within(form).getByRole("button", { name: "Solicite o seu orçamento" })).toBeEnabled();
    fireEvent.submit(form);
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ service_key: "cruzeiros", service_label: "Cruzeiro — Norwegian Luna",
      details: expect.objectContaining({ navio: "Norwegian Luna", roteiro: expect.stringContaining("LUNA7MIARTBBPICMACZMMIA") }) }));
    expect(screen.getByRole("button", { name: /Ver todas as 16 fotos/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Entretenimento" }));
    expect(screen.getByRole("img", { name: "ELTON: A Celebration of Elton John" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Abrir vídeo oficial do Norwegian Luna" }));
    expect(screen.getByTitle("Vídeo oficial NCL: First Look at Norwegian Luna")).toHaveAttribute("src", expect.stringContaining("youtube-nocookie.com/embed/8twugKELuEY"));
  });
  it("has no photos, video, dated sailings or prices", () => {
    expect(luna.photos).toHaveLength(0);
    expect(luna.hero.video).toBeNull();
    expect(luna.routes.feed.sailings).toHaveLength(0);
    expect(JSON.stringify(luna)).not.toMatch(/\$|US\$|R\$/);
  });
  it("every itinerary starts and ends at its home port and maps only known ports", () => {
    for (const p of luna.routes.products!) {
      expect(p.days.length).toBe(p.nights + 1);
      expect(p.days[0].port).toBe(p.days.at(-1)!.port);
      p.days.filter(d => d.port !== "Navegação").forEach(d => expect(luna.routes.coordinates[d.port]).toBeTruthy());
    }
  });
  it("renders without gallery and does not submit on a preview host", () => {
    render(<CruiseShipPage ship={luna} hostname="ncl-luna.preview.local" />);
    expect(screen.queryByText(/Ver todas as/)).toBeNull();
    const details = screen.getByTestId("route-details");
    expect(within(details).getByText("Dia 1")).toBeTruthy();
    fireEvent.click(within(details).getByRole("button", { name: "Quero orçamento deste roteiro" }));
    const form = screen.getByRole("form", { name: "Solicitar orçamento" });
    expect((form.querySelector("select[name=roteiro]") as HTMLSelectElement).value).toBe("product:LUNA7MIARTBBPICMACZMMIA");
    fireEvent.submit(form);
    expect(submit).not.toHaveBeenCalled();
  });
  it("uses the shared media gallery with 16 official photos and cabin images only in preview", () => {
    render(<MemoryRouter initialEntries={["/preview/navios/ncl/norwegian-luna"]}><Routes><Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} /></Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Ver todas as 16 fotos/ }));
    const album = screen.getByRole("dialog", { name: "Conheça cada ambiente." });
    expect(album.querySelectorAll(".album-grid img")).toHaveLength(16);
    fireEvent.click(within(album).getByRole("button", { name: "Cabines" }));
    expect(album.querySelectorAll(".album-grid img")).toHaveLength(5);
    expect(within(album).getByText("Quarto da suíte duplex The Haven")).toBeInTheDocument();
    expect(screen.queryByText(/Wikimedia/)).toBeNull();
    expect(screen.getByRole("button", { name: "Solicite o seu orçamento" })).toBeDisabled();
    expect(luna.photos).toHaveLength(0);
  });
  it("fills every cabin card and keeps the requested map and summary changes in the technical preview", () => {
    const { container } = render(<MemoryRouter initialEntries={["/preview/navios/ncl/norwegian-luna"]}><Routes><Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} /></Routes></MemoryRouter>);
    const cards = container.querySelectorAll(".cabin-visual img");
    expect(cards).toHaveLength(7);
    for (const [label, code] of [["Studio", "Stateroom-T1"], ["Vista para o mar", "Stateroom-OB-OX"], ["Club Balcony Suite", "Stateroom-M4-MA"]]) {
      expect(screen.getByRole("img", { name: `Imagem ilustrativa da categoria ${label}` }).getAttribute("src")).toContain(code);
    }
    expect(container.querySelector("#itineraryMap")).toHaveStyle({ backgroundColor: "#DDEFF9" });
    expect(container.querySelectorAll(".csp-route-summaries article")).toHaveLength(3);
    expect(container.querySelectorAll(".csp-route-summaries a")).toHaveLength(0);
    expect(screen.queryByText(/^Resumos de temporada vêm/)).toBeNull();
    expect(screen.queryByRole("link", { name: /Ficha oficial do itinerário/ })).not.toBeInTheDocument();
    const ports = screen.getByRole("group", { name: "Escolha de onde quer embarcar para ver os roteiros." });
    const miami = within(ports).getByRole("button", { name: /^Miami Caribe e Bahamas/ });
    const novaYork = within(ports).getByRole("button", { name: /^Nova York Bermudas/ });
    expect(within(ports).getByText("ou")).toBeInTheDocument();
    expect(miami).toHaveAttribute("aria-pressed", "true");
    const itinerary = screen.getByRole("combobox", { name: "Itinerário" });
    const florida = within(itinerary).getAllByRole("option").map(o => o.textContent);
    fireEvent.click(novaYork);
    expect(novaYork).toHaveAttribute("aria-pressed", "true");
    expect(miami).toHaveAttribute("aria-pressed", "false");
    const bermuda = within(itinerary).getAllByRole("option").map(o => o.textContent);
    expect(bermuda).not.toEqual(florida);
    expect(bermuda.every(text => /Bermudas/i.test(text ?? ""))).toBe(true);
    fireEvent.click(miami);
    expect(within(itinerary).getAllByRole("option").map(o => o.textContent)).toEqual(florida);
  });
  it("shows the supplied Elton poster only in the Luna preview Entertainment tab", () => {
    render(<MemoryRouter initialEntries={["/preview/navios/ncl/norwegian-luna"]}><Routes><Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} /></Routes></MemoryRouter>);
    const tab = screen.getByRole("tab", { name: "Entretenimento" });
    const panel = within(tab.closest("section")!).getByRole("tabpanel");
    expect(within(panel).queryByRole("img", { name: /Elton/ })).toBeNull();
    fireEvent.click(tab);
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(within(panel).getByRole("img", { name: "ELTON: A Celebration of Elton John" })).toHaveAttribute("src", "/images/norwegian-luna/elton-show.webp");
    expect(luna.experiences.tabs.find((item) => item.key === "shows")?.image).toBe("");
  });
  it("loads the exact official YouTube player only after a click, without autoplay", () => {
    const { container } = render(<MemoryRouter initialEntries={["/preview/navios/ncl/norwegian-luna"]}><Routes><Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} /></Routes></MemoryRouter>);
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Abrir vídeo oficial do Norwegian Luna" }));
    const player = container.querySelector("iframe");
    expect(player).not.toBeNull();
    const url = new URL(player?.getAttribute("src") ?? "");
    expect(url.origin).toBe("https://www.youtube-nocookie.com");
    expect(url.pathname).toBe("/embed/8twugKELuEY");
    expect(url.searchParams.get("autoplay")).toBe("0");
    expect(url.searchParams.get("controls")).toBe("1");
    const gallery = screen.getByRole("dialog", { name: "Vídeo e fotos do Norwegian Luna" });
    expect(gallery).toHaveClass("csp-gallery-showing-video");
    expect(within(gallery).queryByRole("link", { name: /Assistir no YouTube/ })).not.toBeInTheDocument();
    expect(within(gallery).getByRole("link", { name: player!.title })).toHaveAttribute("href", "https://www.youtube.com/watch?v=8twugKELuEY");
    expect(within(gallery).getByRole("button", { name: "Fechar galeria" }).closest(".csp-gallery-toolbar")).not.toContainElement(player);
    expect(within(gallery).getByRole("button", { name: "Assistir ao vídeo" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText(/Foto 1 \/ 16/)).toBeInTheDocument();
    fireEvent.submit(screen.getByRole("form", { name: "Solicitar orçamento" }));
    expect(submit).not.toHaveBeenCalled();
  });
  it("ignores preview video content on a real agency host", () => {
    render(<CruiseShipPage ship={luna} hostname="agencia.tur.br" previewVideo={{id:"8twugKELuEY",title:"Vídeo da prévia"}} />);
    expect(screen.queryByTitle("Vídeo da prévia")).toBeNull();
  });
});
