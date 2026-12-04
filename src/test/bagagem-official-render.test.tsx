import { HelmetProvider } from "react-helmet-async";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { BAGAGEM_NA_MAO_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import { AgencyBrandSpinner, BagagemStartupOverlay, isBagagemStartupPath, isPasswordGateLoaderSuppressed } from "@/components/whitelabel/AgencyBrandSpinner";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import AgencySiteHome from "@/pages/whitelabel/AgencySiteHome";

const { reset } = vi.hoisted(() => ({ reset: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: vi.fn(async () => ({ data: [], error: null })), auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));
vi.mock("@/lib/resortCuration", async (original) => ({ ...await original<typeof import("@/lib/resortCuration")>(), useAgencyResortCuration: () => ({ data: undefined }) }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ submit: vi.fn(), reset, state: "idle" }) }));
afterEach(cleanup);

describe("home oficial da Bagagem na Mão", () => {
  it("pulsa o logotipo apenas na entrada dos domínios oficiais", () => {
    const prior = window.location.pathname;
    try {
      for (const host of ["bagagemnamao.com.br", "www.bagagemnamao.com.br"]) {
        window.history.replaceState(null, "", "/");
        expect(isBagagemStartupPath(host, "/")).toBe(true);
        const splash = render(<BagagemStartupOverlay hostname={host} />);
        const overlay = splash.container.querySelector("[data-bagagem-startup]");
        expect(overlay).toHaveStyle({ backgroundColor: "#fff" });
        const logo = overlay?.querySelector("img");
        expect(logo).toHaveClass("animate-brand-breathe", "motion-reduce:animate-none");
        expect(logo?.getAttribute("src")).toMatch(/briefing-19-v1-logo\.png$/);
        splash.unmount();
        for (const path of ["/universal", "/ingressos-orlando", "/resorts-brasil"]) {
          window.history.replaceState(null, "", path);
          expect(isPasswordGateLoaderSuppressed(host)).toBe(true);
          expect(isBagagemStartupPath(host, path)).toBe(false);
          const internal = render(<AgencyBrandSpinner hostname={host} />);
          expect(internal.container).toBeEmptyDOMElement();
          internal.unmount();
        }
      }
      window.history.replaceState(null, "", "/ads-briefing-preview/briefing-19-v1");
      expect(isBagagemStartupPath("briefing-19-v1.preview.local", "/")).toBe(false);
    } finally {
      window.history.replaceState(null, "", prior);
    }
  });

  it("renderiza as três imagens/cópias, links internos e captação sem convite exposto", () => {
    const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "bagagemnamao.com.br" };
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(<HelmetProvider><QueryClientProvider client={qc}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
    expect(screen.getByRole("heading", { name: "Mais tempo nos parques. Menos correria entre eles." })).toBeInTheDocument();
    const openingImage = container.querySelector<HTMLElement>('#topo img[src="/bagagem-na-mao/marcia-castelo-orlando.webp"]');
    expect(openingImage).toHaveClass("object-[79%_center]", "md:object-[center_30%]");
    const controls = within(container.querySelector<HTMLElement>('[data-hero-nav-placement="bottom-right"]')!);
    fireEvent.click(controls.getByRole("button", { name: "Próximo destaque" }));
    expect(screen.getByRole("heading", { name: "Dos parques ao navio, sem apertar o roteiro" })).toBeInTheDocument();
    fireEvent.click(controls.getByRole("button", { name: "Próximo destaque" }));
    expect(screen.getByRole("heading", { name: "Sua família não viaja em modo padrão" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "O que você deseja planejar?" })).toBeInTheDocument();
    expect(within(container.querySelector<HTMLElement>("#cotacao")!).getByRole("button", { name: "Solicitar" })).toBeInTheDocument();
    const clubMed = within(screen.getByTestId("club-med-snow-home"));
    expect(clubMed.getByRole("link", { name: "Conheça os resorts Club Med" })).toHaveAttribute("href", "/club-med-neve");
    const headerNav = container.querySelector<HTMLElement>("header nav")!;
    expect(Array.from(headerNav.children).map((el) => el.matches("a") ? el.textContent?.trim() : el.firstElementChild?.textContent?.trim())).toEqual(["Início", "Destaques", "Especialidades", "Locação de carro", "Seguro viagem", "Blog", "Sobre"]);
    const desktopNav = within(headerNav);
    expect(desktopNav.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/blog");
    const orlandoFlyout = desktopNav.getByRole("button", { name: "Orlando" });
    expect(orlandoFlyout).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(orlandoFlyout);
    expect(orlandoFlyout).toHaveAttribute("aria-expanded", "true");
    expect(desktopNav.getByRole("link", { name: "Parques e experiências" })).toHaveAttribute("href", "/#ingressos-orlando");
    expect(desktopNav.getByRole("link", { name: "Disney" })).toHaveAttribute("href", "/disney");
    expect(desktopNav.getByRole("link", { name: "Universal" })).toHaveAttribute("href", "/universal");
    expect(desktopNav.getByRole("link", { name: "Cruzeiros 26/27" })).toHaveAttribute("href", "/#autoridade");
    expect(desktopNav.getByRole("link", { name: "Perguntas frequentes" })).toHaveAttribute("href", "/#faq");
    expect(desktopNav.queryByRole("link", { name: "Dúvidas" })).toBeNull();
    fireEvent.keyDown(orlandoFlyout, { key: "Escape" });
    expect(orlandoFlyout).toHaveAttribute("aria-expanded", "false");
    const header = within(container.querySelector<HTMLElement>("header")!);
    const certificateFooter = within(container.querySelector<HTMLElement>("footer")!);
    const socials = within(screen.getByRole("region", { name: "Siga-nos nas redes" }));
    expect(socials.getByRole("link", { name: "Facebook da agência" })).toHaveAttribute("href", "https://www.facebook.com/bagagemnamao/");
    expect(socials.getByRole("link", { name: "Instagram da agência" })).toHaveAttribute("href", "https://www.instagram.com/bagagemnamaoviagens/");
    const footerSeal = certificateFooter.getByRole("img", { name: /Selo Profissional Amigo do Autista/ });
    expect(footerSeal).toHaveAttribute("src", "/bagagem-na-mao/selo-amigo-do-autista.png");
    expect(footerSeal.previousElementSibling).toContainElement(certificateFooter.getByRole("button", { name: "Ver certificado Cadastur" }));
    expect(header.queryByRole("img", { name: /Amigo do Autista/ })).toBeNull();
    expect(header.getAllByRole("button", { name: "Ver certificado Cadastur" })).toHaveLength(2);
    for (const button of [header.getAllByRole("button", { name: "Ver certificado Cadastur" })[0], certificateFooter.getByRole("button", { name: "Ver certificado Cadastur" })]) {
      fireEvent.click(button);
      const dialog = within(screen.getByRole("dialog", { name: "Certificado Cadastur" }));
      expect(dialog.getByRole("img", { name: "Certificado Cadastur da Bagagem na Mão Viagens" })).toHaveAttribute("src", "/bagagem-na-mao/certificado-cadastur.webp");
      expect(dialog.queryByTitle("Certificado Cadastur da Bagagem na Mão Viagens")).toBeNull();
      fireEvent.click(dialog.getByRole("button", { name: "Fechar" }));
      expect(screen.queryByRole("dialog", { name: "Certificado Cadastur" })).toBeNull();
    }
    expect(header.getByRole("link", { name: "Locação de carro" })).toHaveAttribute("href", "/locacao-de-carro");
    expect(header.getByRole("link", { name: "Seguro viagem" })).toHaveAttribute("href", "/seguro-viagem");
    const mobileToggle = header.getByRole("button", { name: "Abrir menu" });
    fireEvent.click(mobileToggle);
    const disclosure = container.querySelector("header details")!;
    expect(disclosure.querySelector("summary")).toHaveTextContent("Orlando");
    disclosure.setAttribute("open", "");
    expect(within(disclosure as HTMLElement).getByRole("link", { name: "Disney" })).toHaveAttribute("href", "/disney");
    fireEvent.click(mobileToggle);
    const surfaces = Array.from(container.querySelectorAll<HTMLElement>("[data-bagagem-section]"));
    expect(surfaces.slice(0, 7).map((item) => item.dataset.bagagemSection)).toEqual(["flights", "offers", "blog", "orlando", "destinations", "modules", "resorts"]);
    expect(within(surfaces[2]).getByText("Novos artigos em breve.")).toBeInTheDocument();
    expect(surfaces.filter((item) => item.classList.contains("wl-bagagem-home-tint")).map((item) => item.dataset.bagagemSection)).toEqual(["orlando", "modules", "differentials", "faq"]);
    expect(container.querySelector("#assinatura")).toBeNull();
    expect(container.querySelector("#ofertas")?.parentElement).not.toHaveClass("wl-bagagem-home-tint");
    expect(container.querySelector("#destinos")?.parentElement).not.toHaveClass("wl-bagagem-home-tint");
    expect(container.querySelector("#resorts")?.parentElement).not.toHaveClass("wl-bagagem-home-tint");
    expect(container.querySelector("#faq")?.parentElement).toHaveClass("wl-bagagem-home-tint");
    const offers = within(container.querySelector<HTMLElement>("#ofertas")!);
    expect(offers.getByRole("heading", { name: "Ofertas selecionadas" })).toBeInTheDocument();
    expect(offers.queryByRole("link", { name: "Ver todas as ofertas" })).toBeNull();
    const seasonIndex = surfaces.findIndex((surface) => surface.classList.contains("wl-bagagem-season"));
    expect(surfaces[seasonIndex]).toHaveAttribute("data-bagagem-section", "authority");
    expect(surfaces.at(seasonIndex + 1)).toHaveAttribute("data-bagagem-section", "about");
    expect(surfaces.at(seasonIndex + 1)).not.toHaveClass("wl-bagagem-home-tint");
    expect(surfaces.at(-2)).toHaveAttribute("data-bagagem-section", "faq");
    expect(surfaces.at(-1)).toHaveAttribute("data-bagagem-section", "newsletter");
    expect(container.querySelector("#destinos [data-bagagem-cta]")).toBeNull();
    const orlando = within(container.querySelector<HTMLElement>("#ingressos-orlando")!);
    expect(orlando.getByText("Ingressos e parques")).toHaveClass("wl-kicker");
    expect(orlando.getByText("Próximo passo")).toHaveClass("wl-orlando-step-kicker");
    expect(orlando.getAllByRole("link", { name: "Saiba mais" }).find((link) => link.getAttribute("href") === "/universal")).toHaveClass("wl-orlando-home-cta");
    expect(orlando.getAllByRole("button", { name: /Explorar o mapa de / })[0]).toHaveClass("wl-orlando-home-cta");
    expect(orlando.getByRole("link", { name: /Calcular meus dias/ })).toHaveClass("wl-orlando-home-cta");
    expect(container.querySelector('[data-destination="canada"] img')).toHaveAttribute("src", "/bagagem-na-mao/canada-lago-moraine.webp");
    expect(container.querySelector('[data-destination="resorts-all-inclusive"]')).toHaveAttribute("href", "/resorts-brasil/iberostar-bahia");
    expect(container.querySelectorAll('[data-testid="cruise-season-companies"] img')).toHaveLength(5);
    const helpBlock = screen.getByTestId("cruise-season-help");
    expect(helpBlock.previousElementSibling).toBe(screen.getByTestId("cruise-season-companies"));
    const cruiseHelp = within(helpBlock);
    const questionText = cruiseHelp.getByText("Em dúvida sobre o cruzeiro ideal para você?");
    const cruiseLink = cruiseHelp.getByRole("link", { name: "Qual cruzeiro combina com você?" });
    expect(questionText.nextElementSibling).toBe(cruiseLink);
    expect(container.querySelectorAll(".wl-step-num")).toHaveLength(4);
    const faq = within(screen.getByRole("region", { name: "Ainda tem alguma dúvida?" }));
    const question = faq.getByRole("textbox", { name: "Sua dúvida" });
    const blocked = faq.getByRole("button", { name: "Enviar" });
    expect(blocked).toBeDisabled();
    expect(blocked.parentElement).toBe(question.parentElement);
    expect(question).toHaveAttribute("rows", "1");
    expect(faq.getByText("A Bagagem na Mão Viagens responde pelo WhatsApp.")).toBeInTheDocument();
    expect(faq.queryByText(/Sua mensagem abre/)).toBeNull();
    fireEvent.change(question, { target: { value: "Olá, tenho uma dúvida." } });
    expect(faq.getByRole("link", { name: "Enviar" })).toHaveAttribute("href", "https://wa.me/5521988559515?text=Ol%C3%A1%2C%20tenho%20uma%20d%C3%BAvida.");
    const footer = within(container.querySelector<HTMLElement>("#rodape")!);
    expect(footer.getByRole("link", { name: "Falar por WhatsApp" })).toHaveAttribute("href", "https://wa.me/5521988559515");
    expect(footer.queryByText(/98855-9515/)).toBeNull();
    expect(footer.queryByText(/Um jeito novo de viajar, desde 2014/i)).toBeNull();
    expect(footer.getByText(/Rua Conde de Bonfim, 211/)).toBeInTheDocument();
    const footerLogo = footer.getByRole("img", { name: "Logo Bagagem na Mão Viagens" });
    expect(footerLogo).toHaveClass("h-16");
    expect(footerLogo.parentElement?.tagName).toBe("DIV");
    expect(footerLogo.parentElement?.className).not.toMatch(/shadow|ring|border|bg-white/);
    const about = within(container.querySelector<HTMLElement>("#sobre")!);
    expect(about.getByRole("heading", { name: "Uma viagem diferente para cada viajante" })).toBeInTheDocument();
    expect(about.getByText("Desde 2014", { exact: true })).toBeInTheDocument();
    const social = screen.getByRole("region", { name: "Siga-nos nas redes" });
    expect(container.querySelector("#novidades")?.nextElementSibling).toBe(social);
    expect(within(social).getByRole("link", { name: "Instagram da agência" })).toHaveAttribute("href", "https://www.instagram.com/bagagemnamaoviagens/");
    expect(container.querySelector('a[href*="chat.whatsapp.com"]')).toBeNull();
    const newsletterPanel = within(container.querySelector<HTMLElement>("#novidades .wl-bagagem-newsletter-panel")!);
    const groupButton = newsletterPanel.getByRole("button", { name: "Solicitar acesso ao grupo" });
    expect(newsletterPanel.queryByRole("img")).toBeNull();
    expect(container.querySelector("#novidades img")).toHaveAttribute("src", "/bagagem-na-mao/marcia-cruzeiro-disney.webp");
    expect(newsletterPanel.getByRole("heading", { name: "Oportunidades e atendimento pelo WhatsApp" })).toBeInTheDocument();
    fireEvent.click(groupButton);
    expect(screen.getByRole("dialog", { name: "Grupo de oportunidades da Bagagem na Mão" })).toBeInTheDocument();
    expect(document.querySelector('a[href*="chat.whatsapp.com"]')).toBeNull();
  });
});
