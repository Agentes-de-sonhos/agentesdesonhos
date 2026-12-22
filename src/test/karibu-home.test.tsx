import { HelmetProvider } from "react-helmet-async";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { OrlandoEditorialGallery } from "@/components/orlando/OrlandoEditorialGallery";
import { OrlandoTicketsSection } from "@/components/orlando/OrlandoTicketsSection";
import { KARIBU_PREVIEW_INFO, KARIBU_PREVIEW_PROFILE, MUNDO_EM_CORES_PREVIEW_PROFILE } from "@/lib/adsBriefingPreview";
import { resolveSections } from "@/lib/agencySiteConfig";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";
import { isUniversalLandingEnabled } from "@/lib/universalLandingAccess";
import { AgencyBrandSpinner, KaribuHomeIntro, isAgencyLoaderSuppressed } from "@/components/whitelabel/AgencyBrandSpinner";
import { cadasturCertificateFor } from "@/components/whitelabel/CadasturSeal";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import AgencySiteHome from "@/pages/whitelabel/AgencySiteHome";

const { reset, rpc } = vi.hoisted(() => ({ reset: vi.fn(), rpc: vi.fn(async (..._args: unknown[]): Promise<{ data: unknown[]; error: null }> => ({ data: [], error: null })) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc, auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));
vi.mock("@/lib/resortCuration", async (original) => ({ ...await original<typeof import("@/lib/resortCuration")>(), useAgencyResortCuration: () => ({ data: undefined }) }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ submit: vi.fn(), reset, state: "idle" }) }));
afterEach(() => { cleanup(); rpc.mockClear(); });

const officialHosts = ["kaributurismo.com.br", "www.kaributurismo.com.br"];
const preview = KARIBU_PREVIEW_INFO.hostname;
const home = (hostname = preview) => {
  const info = { ...KARIBU_PREVIEW_INFO, hostname };
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<HelmetProvider><QueryClientProvider client={qc}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
};

describe("Karibu homepage and Orlando configuration", () => {
  it("pulses the Karibu logo on home only, including the technical preview", () => {
    const previous = window.location.pathname;
    try {
      for (const [hostname, homePath] of [...officialHosts.map((host) => [host, "/"]), [preview, "/ads-briefing-preview/briefing-21-v1"]]) {
        window.history.replaceState(null, "", homePath);
        const intro = render(<KaribuHomeIntro hostname={hostname} />);
        expect(intro.container.querySelector("[data-karibu-home-intro] img")).toHaveAttribute("src", "/karibu-logo.png");
        expect(intro.container.querySelector("img")).toHaveClass("animate-brand-breathe");
        intro.unmount();
        for (const pathname of ["/disney", "/ingressos-orlando", "/carteira/CODE", "/ads-briefing-preview/briefing-21-v1/disney"]) {
          window.history.replaceState(null, "", pathname);
          expect(isAgencyLoaderSuppressed(hostname)).toBe(true);
          const fallback = render(<AgencyBrandSpinner hostname={hostname} />);
          expect(fallback.container).toBeEmptyDOMElement();
          fallback.unmount();
        }
      }
      expect(isAgencyLoaderSuppressed("omundoemcores.com.br")).toBe(false);
    } finally {
      window.history.replaceState(null, "", previous);
    }
  });
  it("shows the agency certificate from both the header and the footer", () => {
    const { container } = home();
    for (const host of [...officialHosts, preview]) {
      expect(cadasturCertificateFor(host)?.url).toBe("/karibu/certificado-cadastur.webp");
    }
    expect(cadasturCertificateFor("other.example")).toBeNull();
    for (const section of ["header", "#rodape"]) {
      const el = container.querySelector<HTMLElement>(section)!;
      const [seal] = within(el).getAllByRole("button", { name: "Ver certificado Cadastur" });
      fireEvent.click(seal);
      const modal = screen.getByRole("dialog", { name: "Certificado Cadastur" });
      expect(within(modal).getByRole("img", { name: "Certificado Cadastur da Karibu Viagens e Turismo" })).toHaveAttribute("src", "/karibu/certificado-cadastur.webp");
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByRole("dialog", { name: "Certificado Cadastur" })).toBeNull();
    }
  });
  it("uses the registered domain variants and preview without touching other profiles", () => {
    for (const hostname of [...officialHosts, preview]) {
      expect(resolveSiteProfile(hostname).key).toMatch(/^karibu/);
      expect(siteThemeRootClass(hostname)).toContain("wl-std-karibu");
      expect(isUniversalLandingEnabled(hostname)).toBe(true);
    }
    for (const hostname of ["caributurismo.com.br", "omundoemcores.com.br", "immturismo.com.br", "arenatravelgroup.com.br"]) {
      expect(siteThemeRootClass(hostname)).not.toContain("wl-std-karibu");
    }
    expect(MUNDO_EM_CORES_PREVIEW_PROFILE.featuredExperience?.enabled).toBe(true);
    expect(MUNDO_EM_CORES_PREVIEW_PROFILE.sections?.offers).toEqual({ enabled: false });
  });
  it("aligns the three banners and six destination cards to the briefing", () => {
    const p = KARIBU_PREVIEW_PROFILE;
    expect(p.hero?.map((slide) => slide.kicker)).toEqual(["CRUZEIROS", "ORLANDO · PARQUES E INGRESSOS", "DESTINOS NO BRASIL E NO EXTERIOR"]);
    expect(p.hero?.every((slide) => slide.title && slide.subtitle && slide.image)).toBe(true);
    expect(p.destinations?.map((destination) => destination.key)).toEqual(["vilagale", "temporada-brasileira", "turquia", "santiago-valle-nevado", "marrocos", "orlando-disney"]);
    expect(resolveSections(p.sections).map(({key}) => key).slice(0, 8)).toEqual(["offers", "flights", "blog", "destinations", "orlando", "authority", "resorts", "modules"]);
    expect(p.about?.title).toBe("Cerca de 30 anos de experiência, histórias e conexões");
    expect(p.about?.badge?.value).toBe("Desde 2011");
    expect(p.about?.text?.split("\n\n")).toHaveLength(4);
    expect(p.about?.text).toContain("Minha história no turismo começou há cerca de 30 anos.");
    expect(p.about?.facts).toEqual(["Cerca de 30 anos de experiência no turismo", "Atendimento personalizado", "Viagens nacionais, internacionais e cruzeiros", "Confiança e relacionamento duradouro"]);
    expect(p.about?.meaning?.title).toBe("Mais do que um nome, uma forma de receber.");
    expect(p.about?.meaning?.closing).toBe("Karibu Viagens — Seja bem-vindo às suas próximas histórias.");
    for (const hostname of officialHosts) expect(resolveSiteProfile(hostname).about).toEqual(p.about);
    for (const hostname of ["omundoemcores.com.br", "bagagemnamao.com.br", "bardelliviagens.com.br", "destinoscomaju.com.br", "curtiviagens.com.br", "100limites.tur.br"]) {
      expect(resolveSiteProfile(hostname).about?.meaning).toBeUndefined();
    }
    expect(p.about?.title).not.toContain("Roseli");
    expect(p.about?.images).toBeUndefined();
    expect(p.footer?.descriptionHidden).toBe(true);
    expect(p.faq).toHaveLength(7);
  });
  it("follows the shared standard order, no Xcaret, and resets to white after cruises", () => {
    const { container } = home();
    const ids = Array.from(container.querySelectorAll<HTMLElement>("[data-bagagem-section]")).map((el) => el.dataset.bagagemSection);
    // Sem ofertas publicadas e sem artigos, esses dois blocos não aparecem.
    expect(ids).toEqual(["flights", "destinations", "orlando", "authority", "resorts", "bagagemFlightSearch", "modules", "about", "differentials", "concierge", "faq", "newsletter"]);
    const surface = (key: string) => container.querySelector<HTMLElement>(`[data-bagagem-section="${key}"]`)!;
    expect(within(surface("bagagemFlightSearch")).getByRole("heading", { name: "O seu próximo voo começa aqui" })).toBeVisible();
    expect(screen.getAllByRole("heading", { name: "O seu próximo voo começa aqui" })).toHaveLength(1);
    const searchSection = surface("bagagemFlightSearch").querySelector("section")!;
    expect(searchSection).toHaveClass("bg-blue-50");
    expect(searchSection.firstElementChild).toHaveClass("py-5", "md:py-7");
    expect(searchSection.firstElementChild).not.toHaveClass("pb-10", "md:pb-14");
    expect(surface("destinations")).not.toHaveClass("wl-bagagem-home-tint");
    expect(surface("orlando")).toHaveClass("wl-bagagem-home-tint");
    expect(surface("authority")).toHaveClass("wl-bagagem-season");
    expect(surface("about")).not.toHaveClass("wl-bagagem-home-tint");
    expect(surface("newsletter")).not.toHaveClass("wl-bagagem-home-tint");
    expect(container.querySelector("#experiencia-xcaret")).toBeNull();
    expect(container.querySelector("#ofertas")).toBeNull();
    expect(container.querySelector("#rodape img[alt^='Logo ']")?.parentElement).not.toHaveClass("shadow");
  });
  it.each([preview, ...officialHosts])("shows the six displayed photos with accurate credits on %s", (hostname) => {
    const { container } = home(hostname);
    const highlights = container.querySelector<HTMLElement>("#destinos")!;
    const cards = [...highlights.querySelectorAll<HTMLImageElement>("[data-destination] img")];
    expect(cards).toHaveLength(6);
    const trigger = within(highlights).getByRole("button", { name: "Créditos das fotos" });
    expect(trigger.querySelector("svg")).toBeInTheDocument();
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Créditos das fotos" });
    const rows = within(dialog).getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("img")?.getAttribute("src"))).toEqual(cards.map((card) => card.getAttribute("src")));
    expect(rows[0]).toHaveTextContent("Rebecca Searle");
    expect(rows[0]).toHaveTextContent("não é foto do hotel");
    expect(rows[1]).toHaveTextContent("Ilustração gerada com IA.");
    expect(within(rows[1]).queryByRole("link")).not.toBeInTheDocument();
    expect(rows[2]).toHaveTextContent("Leventtuncay");
    expect(within(rows[2]).getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
    expect(rows[3]).toHaveTextContent("Zoz Jullye");
    expect(rows[4]).toHaveTextContent("cattan2011");
    expect(rows[5]).toHaveTextContent("© Disney");
    expect(within(rows[5]).getByRole("link", { name: "Fonte" })).toHaveAttribute("href", "https://disneyworld.disney.go.com/destinations/magic-kingdom/");
    expect(within(dialog).getByRole("button", { name: "Fechar créditos das fotos" })).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Créditos das fotos" })).not.toBeInTheDocument();
  });
  it("does not show Karibu credits on another agency", () => {
    const { container } = home("omundoemcores.com.br");
    expect(within(container.querySelector<HTMLElement>("#destinos")!).queryByRole("button", { name: "Créditos das fotos" })).not.toBeInTheDocument();
  });
  it("opens the chosen destinations and keeps Club Med and the hotel list without the Disney fleet on the home", () => {
    const { container } = home();
    expect(container.querySelector('[data-destination="vilagale"]')).toHaveAttribute("href", "#vila-gale-brasil");
    expect(container.querySelector('[data-destination="temporada-brasileira"]')).toHaveAttribute("href", "#autoridade");
    expect(container.querySelector('[data-destination="orlando-disney"]')).toHaveAttribute("href", "/disney");
    const hotels = screen.getByRole("region", { name: "Vila Galé no Brasil" });
    const carousel = within(hotels).getByRole("region", { name: "Resorts Vila Galé" });
    const nextResort = within(carousel).getByRole("button", { name: "Próximo resort" });
    const prevResort = within(carousel).getByRole("button", { name: "Resort anterior" });
    const slugs = ["angra", "cabo", "cumbuco", "mares", "touros", "alagoas"];
    for (const [index, slug] of slugs.entries()) {
      expect(within(carousel).getAllByRole("article")).toHaveLength(1);
      expect(within(carousel).getAllByRole("img")).toHaveLength(2);
      expect(within(carousel).getByRole("img", { name: "Logotipo Vila Galé" })).toHaveAttribute("data-karibu-vila-gale-logo");
      expect(carousel.querySelector(`a[href="/resorts-brasil/vila-gale-${slug}"]`)).toHaveTextContent("Ver mais sobre o hotel");
      expect(carousel.querySelector("[aria-live=polite]")).toHaveTextContent(`${index + 1} de 6`);
      fireEvent.click(nextResort);
    }
    expect(carousel.querySelector('a[href="/resorts-brasil/vila-gale-angra"]')).toBeInTheDocument();
    fireEvent.click(prevResort);
    expect(carousel.querySelector('a[href="/resorts-brasil/vila-gale-alagoas"]')).toBeInTheDocument();
    expect(hotels).toHaveTextContent("Acervo oficial Vila Galé");
    expect(hotels).not.toHaveTextContent(/Collection|Vila Galé Salvador/);
    expect(screen.queryByRole("region", { name: "Disney Cruise Line" })).not.toBeInTheDocument();
    expect(screen.getByTestId("club-med-snow-home")).toBeVisible();
    expect(screen.queryByTestId("destination-credits")).not.toBeInTheDocument();
    expect(screen.getByText("Turquia", { selector: "h3" })).toBeVisible();
  });
  it("uses carousel controls above the quote and renders the newsletter then the approved Instagram and footer", () => {
    const { container } = home();
    const desktopNav = container.querySelector('[data-hero-nav-placement="bottom-right"]') as HTMLElement;
    expect(desktopNav).not.toBeNull();
    expect(desktopNav.closest("#cotacao")).not.toBeNull();
    fireEvent.click(within(desktopNav).getByRole("button", { name: "Próximo destaque" }));
    expect(screen.getByRole("heading", { name: "Orlando no ritmo de quem viaja" })).toBeInTheDocument();
    const newsletter = document.getElementById("novidades")!;
    expect(newsletter.querySelector(".wl-karibu-newsletter")).toHaveClass("bg-[var(--std-deep)]");
    expect(within(newsletter).queryByRole("img")).not.toBeInTheDocument();
    expect(within(newsletter).getByRole("button", { name: "Quero me cadastrar" })).toHaveClass("bg-[var(--bagagem-turquoise)]");

    expect(newsletter.compareDocumentPosition(document.getElementById("rodape")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const social = screen.getByRole("region", { name: "Siga-nos nas redes" });
    expect(social).toHaveClass("bg-background");
    expect(newsletter.compareDocumentPosition(social) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(social.compareDocumentPosition(document.getElementById("rodape")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const links = within(social).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("Instagram da agência");
    expect(links[0]).toHaveAttribute("href", "https://www.instagram.com/karibuviagens/");
    expect(screen.queryByRole("link", { name: "WhatsApp da Karibu" })).toBeNull();
    fireEvent.click(within(newsletter).getByRole("button", { name: "Quero me cadastrar" }));
    expect(screen.getByRole("dialog", { name: "Receba as novidades da Karibu" })).toBeInTheDocument();
  });
  it("opens a Vila Galé-specific quote without generic destination or lodging type", async () => {
    home(officialHosts[0]);
    fireEvent.click(screen.getByRole("button", { name: "Cotar hospedagem com a Karibu" }));
    const modal = await screen.findByRole("dialog", { name: "Cote sua hospedagem na Vila Galé" });
    expect(within(modal).getByRole("combobox", { name: /Resort Vila Galé/i })).toBeInTheDocument();
    expect(within(modal).queryByLabelText(/^Destino/i)).not.toBeInTheDocument();
    expect(within(modal).queryByLabelText(/Tipo de hospedagem/i)).not.toBeInTheDocument();
  });
  it("puts six live Karibu Carnival packages ahead of other offers and flight blocks", async () => {
    rpc.mockImplementation(async (name) => ({ data: name === "get_public_offers" ? [
      { slug: "publica", title: "Oferta da Karibu", status: "published", channels: ["ofertas"] },
      ...["gramado", "bonito", "foz-do-iguacu", "jericoacoara", "buenos-aires", "santiago-do-chile"]
        .map((slug) => ({ slug: `carnaval-2027-${slug}`, title: `Pacote de Carnaval: ${slug}`, status: "published", channels: ["ofertas"] })),
      { slug: "rascunho", title: "Oferta em rascunho", status: "draft", channels: ["ofertas"] },
      { slug: "campanha", title: "Oferta somente de campanha", status: "published", channels: ["novembro"] },
      { slug: "vencida", title: "Oferta vencida", status: "published", expires_at: "2000-01-01T00:00:00Z" },
      { slug: "pausada", title: "Oferta pausada", status: "paused" },
    ] : [], error: null }));
    home(officialHosts[0]);
    await waitFor(() => expect(document.getElementById("ofertas")).not.toBeNull());
    const offerSection = document.getElementById("ofertas")!;
    await waitFor(() => expect(within(offerSection).getByRole("link", { name: /Pacote de Carnaval: gramado/ })).toHaveAttribute("href", "/ofertas/carnaval-2027-gramado"));
    expect(rpc).toHaveBeenCalledWith("get_public_offers", { p_hostname: officialHosts[0] });
    expect(within(offerSection).queryByText(/Oferta da Karibu|somente de campanha|vencida|pausada|rascunho/)).toBeNull();
    expect(within(offerSection).getAllByRole("link").filter((el) => el.getAttribute("href")?.startsWith("/ofertas/"))).toHaveLength(3);
    expect(within(offerSection).getByRole("link", { name: "Ver todas as ofertas" })).toHaveAttribute("href", "/ofertas");
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-bagagem-section]"))
      .map((el) => el.dataset.bagagemSection);
    expect(sections.slice(0, 2)).toEqual(["offers", "flights"]);
    const resortIndex = sections.indexOf("resorts");
    expect(resortIndex).toBeGreaterThan(1);
    expect(sections.slice(resortIndex, resortIndex + 4)).toEqual(["resorts", "bagagemFlightSearch", "modules", "about"]);
    expect(document.getElementById("cotacao")!.compareDocumentPosition(offerSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelectorAll("#ofertas")).toHaveLength(1);
    expect(rpc).not.toHaveBeenCalledWith("get_public_offers", { p_hostname: "immturismo.com.br" });
  });
  it("offers Disney and Universal links and shows the nine-photo gallery only on eligible hosts", () => {
    const { container, unmount } = render(<OrlandoTicketsSection hostname={officialHosts[0]} />);
    for (const target of ["/universal", "/disney"]) {
      const links = [...container.querySelectorAll<HTMLAnchorElement>(`a[href="${target}"]`)];
      expect(links).toHaveLength(2);
      expect(links.some((link) => link.querySelector("img"))).toBe(true);
      expect(links.some((link) => /saiba mais/i.test(link.textContent ?? ""))).toBe(true);
    }
    unmount();
    const { rerender } = render(<OrlandoEditorialGallery hostname={officialHosts[1]} />);
    expect(within(screen.getByRole("region", { name: "Parques e experiências em Orlando" })).getAllByRole("img", { hidden: true })).toHaveLength(9);
    rerender(<OrlandoEditorialGallery hostname="paraisoviagens.com" />);
    expect(screen.queryByRole("region")).toBeNull();
  });
});
