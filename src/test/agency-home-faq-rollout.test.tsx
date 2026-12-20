import { HelmetProvider } from "react-helmet-async";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { BAGAGEM_NA_MAO_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { resolveSiteStatus } from "@/lib/agencySiteStatus";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import { InnovatiFounderStory } from "@/components/whitelabel/InnovatiFounder";
import AgencySiteHome from "@/pages/whitelabel/AgencySiteHome";
import UniversalLandingPage from "@/pages/whitelabel/UniversalLandingPage";
import DisneyLandingPage from "@/pages/whitelabel/DisneyLandingPage";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: vi.fn(async () => ({ data: [], error: null })), auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));
vi.mock("@/lib/resortCuration", async (original) => ({ ...await original<typeof import("@/lib/resortCuration")>(), useAgencyResortCuration: () => ({ data: undefined }) }));
const { submitRequest, resetRequest } = vi.hoisted(() => ({ submitRequest: vi.fn(), resetRequest: vi.fn() }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ submit: submitRequest, reset: resetRequest, state: "idle" }) }));
vi.mock("@/hooks/usePublicBlog", () => ({ usePublicBlogStatus: () => ({}), usePublicBlogList: () => ({}) }));
vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
afterEach(cleanup);

const liveHosts = [
  ["100limites.tur.br", "100 Limites Viagens", "48996086615"],
  ["arenatravelgroup.com.br", "Arena Travel Group", "4792690807"],
  ["bagagemnamao.com.br", "Bagagem na Mão Viagens", "21988559515"],
  ["destinoscomaju.com.br", "Destinos com a Ju", "11957414840"],
  ["www.essyatur.com.br", "Essyatur", "11962193690"],
  ["immturismo.com.br", "IM&M Viagens e Turismo", "11996942844"],
  ["kaributurismo.com.br", "Karibu Turismo", "11947577307"],
  ["paraisoviagens.com", "Paraíso Viagens", "48999466467"],
  ["pristur.com.br", "Pristur Viagens", "11983017038"],
  ["www.bardelliviagens.com.br", "Bardelli Viagens", "11975767319"],
  ["www.curtiviagens.com.br", "Curti Viagens", "11992506672"],
  ["www.dricaviagens.com.br", "Drica Viagens", "21987907853"],
  ["www.innovati.tur.br", "Innovati Travel", "11918578547"],
  ["www.omundoemcores.com.br", "O Mundo em Cores", "11999954734"],
  ["www.shoppingviagens.com.br", "Shopping Viagens", "11947148466"],
] as const;

describe("FAQ compacto nas páginas institucionais de agência", () => {
  it.each(liveHosts)("renderiza nome, campo e WhatsApp público em %s", (hostname, name, phone) => {
    const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname, agency_name: name, phone };
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(<HelmetProvider><QueryClientProvider client={qc}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
    const destinations = container.querySelector<HTMLElement>("#destinos");
    expect(destinations).not.toBeNull();
    if (destinations) expect(within(destinations).getByText("Destaques", { exact: true })).toBeInTheDocument();
    const highlightsLink = container.querySelector<HTMLAnchorElement>('header nav a[href="/#destinos"]');
    expect(highlightsLink).not.toBeNull();
    if (highlightsLink) expect(highlightsLink).toHaveTextContent(/^Destaques$/);
    const faq = within(container.querySelector<HTMLElement>("#faq")!);
    const block = faq.getByRole("region", { name: "Ainda tem alguma dúvida?" });
    const row = within(block);
    expect(row.getByText(`${name.startsWith("O ") ? name : `A ${name}`} responde pelo WhatsApp.`)).toBeInTheDocument();
    const input = row.getByPlaceholderText("Escreva sua dúvida aqui");
    const send = row.getByRole("button", { name: "Enviar" });
    expect(send).toBeDisabled();
    expect(send.parentElement).toBe(input.parentElement);
    expect(input).toHaveAttribute("rows", "1");
    const last = Array.from(faq.queryAllByRole("button")).filter((q) => q.getAttribute("data-orientation") === "vertical").at(-1);
    if (last) expect(last.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(input, { target: { value: "   " } });
    expect(row.getByRole("button", { name: "Enviar" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "Quero saber mais & tirar dúvidas." } });
    const link = row.getByRole("link", { name: "Enviar" });
    const url = new URL(link.getAttribute("href")!);
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toMatch(/^\/55\d{10,11}$/);
    expect(url.searchParams.get("text")).toBe("Quero saber mais & tirar dúvidas.");
    expect(link).toHaveAttribute("target", "_blank");
    expect(row.queryByText(/Sua mensagem abre/)).toBeNull();
  });
  it("não altera a publicação de Faé, cuja página inicial está em construção", () => {
    expect(resolveSiteStatus("faeviagens.com.br")).toBe("under_construction");
  });
});

it("ajusta só a home oficial da Innovati e mantém as rotas de Orlando", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.innovati.tur.br", agency_name: "Innovati Travel", phone: "11918578547", logo_url: "/innovati-logo.png" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  expect(container.querySelector(".wl-innovati-official > header")).not.toBeNull();
  expect(container.querySelector("#assinatura, [data-innovati-section=highlights], a[href='/#assinatura']")).toBeNull();
  for (const id of ["destinos", "resorts", "ingressos-orlando", "autoridade", "sobre", "faq"]) {
    expect(container.querySelector(`[data-innovati-section] > #${id}`)).not.toBeNull();
  }
  expect(container.querySelector("[data-innovati-section=authority] > #autoridade")).not.toBeNull();
  const park = within(container.querySelector<HTMLElement>("#ingressos-orlando")!);
  expect(park.getByRole("link", { name: "Saiba mais sobre Universal Orlando Resort" })).toHaveAttribute("href", "/universal");
  const footer = container.querySelector<HTMLElement>("#rodape")!;
  const logo = within(footer as HTMLElement).getByRole("img", { name: "Logo Innovati Travel" });
  expect(logo.parentElement?.tagName).toBe("DIV");
  expect(footer).not.toHaveTextContent("Consultoria de viagens e roteiros sob medida em Franco da Rocha");
  expect(footer).not.toHaveTextContent("91857-8547");
  expect(within(footer as HTMLElement).getByRole("link", { name: "Falar por WhatsApp" })).toHaveAttribute("href", "https://wa.me/5511918578547");
});

it.each(["innovati.tur.br", "www.innovati.tur.br"])("mostra os dados do Cadastur no rodapé de %s", (hostname) => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname, agency_name: "Innovati Travel" };
  const client = new QueryClient();
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><p>Home</p></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const footer = within(container.querySelector<HTMLElement>("footer")!);
  expect(footer.getByText("50.665.208 Jussara Nepomuceno dos Santos Beraldes")).toBeInTheDocument();
  expect(footer.getByText("CNPJ 50.665.208/0001-06")).toBeInTheDocument();
});

it("mostra os nove parceiros na ordem aprovada, entre Como funciona e Avaliações", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.innovati.tur.br", agency_name: "Innovati Travel", phone: "11918578547" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const partners = container.querySelector<HTMLElement>("#parceiros")!;
  const process = container.querySelector<HTMLElement>("#atendimento")!;
  const reviews = container.querySelector('[data-innovati-section="avaliacoes"]')!;
  expect(process.compareDocumentPosition(partners) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(partners.compareDocumentPosition(reviews) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const section = within(partners);
  const pause = section.getByRole("button", { name: "Pausar rotação automática" });
  expect(pause).not.toHaveClass("border");
  fireEvent.click(pause);
  expect(section.getByRole("button", { name: "Retomar rotação automática" })).toBeInTheDocument();
  expect(section.getByRole("heading", { name: "Parceiros" })).toBeInTheDocument();
  expect(section.getAllByRole("img").map((img) => img.getAttribute("alt"))).toEqual([
    "MSC Cruzeiros", "RCA Turismo", "Cativa Operadora", "Orinter", "Incomum", "Schultz", "Diversa", "Visual", "BestBuy Travel",
  ]);
  expect(section.getByRole("img", { name: "Cativa Operadora" })).toHaveAttribute("src", "/innovati-travel/cativa-operadora.png");
  expect(container.querySelector('a[href="https://www.facebook.com/innovatitravel"]')).toBeInTheDocument();
});

it("coloca Visto Americano depois de Especialidades e ancora a seção da home da Innovati", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.innovati.tur.br", agency_name: "Innovati Travel", phone: "11918578547" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const nav = within(container.querySelector<HTMLElement>("header nav")! as HTMLElement);
  const visaLink = nav.getByRole("link", { name: "Visto Americano" });
  expect(visaLink).toHaveAttribute("href", "/#visto-americano");
  const specialties = nav.getByText("Especialidades", { exact: true });
  expect(specialties.compareDocumentPosition(visaLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(container.querySelectorAll("#visto-americano")).toHaveLength(1);
  const section = within(container.querySelector<HTMLElement>("#visto-americano")! as HTMLElement);
  expect(section.getByRole("heading", { name: "Quanto tempo falta para a sua entrevista?" })).toBeInTheDocument();
  expect(section.getByText(/A Innovati Travel orienta/)).toBeInTheDocument();
  expect(section.queryByText(/Curti Viagens/)).toBeNull();
  expect(section.getByRole("link", { name: "Conhecer a assessoria completa" })).toHaveAttribute("href", "/visto-americano");
  const recife = section.getByRole("tab", { name: "Recife" });
  fireEvent.click(recife);
  expect(recife).toHaveAttribute("aria-selected", "true");
  expect(section.getByRole("heading", { name: "Recife" })).toBeInTheDocument();
  expect(container.querySelector("#resorts svg")).toHaveAttribute("data-map-palette", "innovati");
});

it("mantém os controles da Innovati à esquerda no fluxo do banner, acima da cotação", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.innovati.tur.br", agency_name: "Innovati Travel", phone: "11918578547" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const banner = container.querySelector<HTMLElement>("#topo")!;
  const controls = banner.querySelector<HTMLElement>('[data-hero-nav-placement="inline-left"]')!;
  const requestArea = container.querySelector<HTMLElement>("#cotacao")!;
  expect(controls).toHaveClass("justify-start");
  expect(controls.compareDocumentPosition(requestArea) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(banner.className).not.toContain("lg:h-");
  expect(parseInt(banner.style.paddingBottom, 10)).toBeGreaterThanOrEqual(56);
  expect(within(requestArea).queryByRole("button", { name: "Próximo destaque" })).toBeNull();
  const nav = within(controls);
  expect(within(banner).getByRole("heading", { name: "Disney do jeito da sua família" })).toBeInTheDocument();
  expect(within(banner).getByRole("img", { name: /Disney do jeito/ })).toHaveAttribute("src", expect.stringContaining("disney-magic-kingdom"));
  fireEvent.click(nav.getByRole("button", { name: "Próximo destaque" }));
  expect(nav.getByRole("button", { name: "Ir para o destaque 2" })).toHaveAttribute("aria-current", "true");
  expect(within(banner).getByRole("heading", { name: "Seu próximo destino pode começar no mar" })).toHaveAttribute("data-innovati-cruise-headline", "true");
  expect(within(banner).getByRole("img", { name: /destino pode começar no mar/ })).toHaveAttribute("src", "/imm/hero-cruzeiros.jpg");
  fireEvent.click(nav.getByRole("button", { name: "Destaque anterior" }));
  expect(nav.getByRole("button", { name: "Ir para o destaque 1" })).toHaveAttribute("aria-current", "true");
  expect(banner.querySelector("h1")).not.toHaveAttribute("data-innovati-cruise-headline");
  const steps = container.querySelector<HTMLElement>("#atendimento")!;
  expect(steps.querySelector(".wl-kicker")).toHaveTextContent(/Como funciona/i);
  expect(steps.querySelector(".wl-steps-card h3")).not.toHaveClass("wl-kicker");
  expect(Array.from(steps.querySelectorAll(".wl-step-num"), n => n.textContent)).toEqual(["1", "2", "3", "4"]);
});

it("exibe resumo e história completa da Innovati com a mesma foto na posição correta", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.innovati.tur.br", agency_name: "Innovati Travel", phone: "11918578547" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const story = resolveSiteProfile(info.hostname).about!.fullStory!;
  const section = container.querySelector<HTMLElement>("#sobre")!;
  const about = within(section);
  expect(about.getByRole("heading", { name: "Jussara, fundadora da Innovati Travel" })).toBeInTheDocument();
  expect(about.getByText("2018", { exact: true })).toBeInTheDocument();
  expect(about.getByText(/^Pode me chamar de Ju!/)).toBeInTheDocument();
  const cta = about.getByRole("link", { name: "Conheça minha história" });
  expect(cta).toHaveAttribute("href", "/sobre");
  expect(about.getByRole("img", { name: story.portrait.alt })).toHaveClass("rotate-90");
  expect(section.querySelector("[data-agency-full-story]")).toBeNull();
  const { container: dedicated } = render(<HelmetProvider><MemoryRouter initialEntries={["/sobre"]}><InnovatiFounderStory story={story} /></MemoryRouter></HelmetProvider>);
  const full = within(dedicated);
  expect(full.getByRole("heading", { name: "Minha história com as viagens", level: 1 })).toBeInTheDocument();
  expect(story.paragraphs).toHaveLength(9);
  expect(Array.from(dedicated.querySelectorAll("[data-agency-full-story] > p"), (p) => p.textContent)).toEqual(story.paragraphs);
  const portrait = full.getByRole("img", { name: story.portrait.alt });
  expect(portrait).toHaveAttribute("src", "/innovati-travel/jussara.webp");
  expect(portrait).toHaveClass("rotate-90");
  for (const title of ["Valores", "Missão", "Visão"]) expect(full.getByRole("heading", { name: title })).toBeInTheDocument();
  expect(full.getAllByRole("listitem").map((li) => li.textContent)).toEqual(story.values);
  expect(full.getByText(story.mission, { exact: true })).toBeInTheDocument();
  expect(full.getByText(story.vision, { exact: true })).toBeInTheDocument();
  expect(resolveSiteProfile("briefing-24-v1.preview.local").about?.fullStory).toBeUndefined();
  expect(resolveSiteProfile("immturismo.com.br").about?.fullStory).toBeUndefined();
});

it("inclui Novidades da Innovati após o FAQ, com modal de cadastro e o Instagram da agência", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.innovati.tur.br", agency_name: "Innovati Travel", phone: "11918578547" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const node = container.querySelector<HTMLElement>("#novidades")!;
  expect(container.querySelector<HTMLElement>("#faq")!.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const section = within(node);
  expect(section.getByRole("heading", { name: "Receba oportunidades de viagem no WhatsApp" })).toBeInTheDocument();
  expect(section.queryByRole("link", { name: /entrar no grupo/i })).not.toBeInTheDocument();
  fireEvent.click(section.getByRole("button", { name: "Entrar no grupo" }));
  const dialog = within(document.body).getByRole("dialog", { name: "Entre no grupo da Innovati" });
  for (const label of ["Nome", "WhatsApp", "E-mail"]) expect(within(dialog).getByLabelText(label)).toBeInTheDocument();
  expect(within(dialog).queryByRole("link", { name: "Abrir grupo no WhatsApp" })).not.toBeInTheDocument();
  expect(node.nextElementSibling).toHaveTextContent("Acompanhe a Innovati Travel");
});

it.each(["innovati.tur.br", "www.innovati.tur.br"])("abre o certificado certo nos selos do cabeçalho e rodapé de %s", (hostname) => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname, agency_name: "Innovati Travel", phone: "11918578547" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><p>Home</p></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const header = within(container.querySelector<HTMLElement>("header")!);
  const footer = within(container.querySelector<HTMLElement>("footer")!);
  const headerSeals = header.getAllByRole("button", { name: "Ver certificado Cadastur" });
  expect(headerSeals).toHaveLength(2); // versão desktop e versão mobile
  for (const trigger of [...headerSeals, footer.getByRole("button", { name: "Ver certificado Cadastur" })]) {
    fireEvent.click(trigger);
    const modal = within(document.body).getByRole("dialog", { name: "Certificado Cadastur" });
    expect(within(modal).getByRole("img", { name: "Certificado Cadastur da Innovati Travel" })).toHaveAttribute("src", "/innovati-travel/certificado-cadastur.webp");
    fireEvent.click(within(modal).getByRole("button", { name: "Fechar" }));
  }
});

it("mantém as setas da Shopping à direita e acima do solicitador", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.shoppingviagens.com.br", agency_name: "Shopping Viagens", phone: "11947148466" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const banner = container.querySelector<HTMLElement>("#topo")!;
  const controls = banner.querySelector<HTMLElement>('[data-hero-nav-placement="above-quote-right"]')!;
  const requestArea = container.querySelector<HTMLElement>("#cotacao")!;
  expect(controls).toHaveClass("justify-end");
  expect(controls.compareDocumentPosition(requestArea) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(controls.parentElement).toBe(banner.lastElementChild);
  expect(banner.className).not.toContain("lg:h-");
  expect(within(requestArea).queryByRole("button", { name: "Próximo destaque" })).toBeNull();
  const nav = within(controls);
  expect(within(banner).getByRole("heading", { name: "Mais tempo para curtir a Disney" })).toBeInTheDocument();
  expect(banner.querySelector("img")).toHaveAttribute("src", expect.stringContaining("disney-magic-kingdom"));
  fireEvent.click(nav.getByRole("button", { name: "Próximo destaque" }));
  expect(within(banner).getByRole("heading", { name: "Que tal explorar novos destinos pelo mar?" })).toHaveAttribute("data-shopping-cruise-headline", "true");
  expect(banner.querySelector("img")).toHaveAttribute("src", "/imm/hero-cruzeiros.jpg");
  expect(nav.getByRole("button", { name: "Ir para o destaque 2" })).toHaveAttribute("aria-current", "true");
  fireEvent.click(nav.getByRole("button", { name: "Destaque anterior" }));
  expect(nav.getByRole("button", { name: "Ir para o destaque 1" })).toHaveAttribute("aria-current", "true");
  expect(container.querySelector("header [aria-label='Ver certificado Cadastur']")).not.toBeNull();
  expect(container.querySelector("footer [aria-label='Ver certificado Cadastur']")).not.toBeNull();
  expect(container.querySelector("header img[alt='Logo Shopping Viagens']")).toHaveAttribute("src", "/shopping-viagens/logo-transparente.webp");
  expect(container.querySelector("footer img[alt='Logo Shopping Viagens']")).toHaveAttribute("src", "/shopping-viagens/logo-transparente.webp");
  const support = container.querySelector<HTMLElement>("#rodape .wl-footer-contact")!;
  expect(support.querySelectorAll("svg")).toHaveLength(5);
  expect(container.querySelector("#rodape .lucide-map-pin")?.parentElement).toHaveTextContent("São Paulo/SP");
  expect(within(support).getByRole("link", { name: "Falar por WhatsApp" })).toHaveAttribute("href", expect.stringContaining("wa.me/"));
  expect(container.querySelector("#rodape > div > .wl-footer-copyright")).not.toBeNull();
  const header = container.querySelector<HTMLElement>("header")!;
  const desktop = header.querySelector<HTMLElement>("nav")!;
  expect([...desktop.querySelectorAll(":scope > a, :scope > div > a")].map(link => link.textContent?.trim())).toEqual(["Início", "Destaques", "Especialidades", "Sobre"]);
  expect(desktop.querySelector('a[href="/#autoridade"]')?.closest(".wl-nav-submenu")?.parentElement?.firstElementChild).toHaveTextContent("Especialidades");
  fireEvent.click(within(header).getByRole("button", { name: "Abrir menu" }));
  const mobile = header.querySelectorAll("nav")[1];
  expect([...mobile.querySelectorAll(":scope > div > a")].map(link => link.textContent?.trim())).toEqual(["Início", "Destaques", "Especialidades", "Sobre"]);
  expect(mobile.querySelector('a[href="/#autoridade"]')?.parentElement?.parentElement?.firstElementChild).toHaveTextContent("Especialidades");
  expect(container.querySelector("#resorts svg")).toHaveAttribute("data-map-palette", "shopping");
  const highlights = container.querySelector<HTMLElement>("#destinos")!;
  expect(highlights.querySelectorAll("[data-destination]")).toHaveLength(6);
  expect(highlights.querySelector('[data-destination="disney"]')).toHaveAttribute("href", "/disney");
  expect(highlights.querySelector('[data-destination="iberostar-waves-bahia"]')).toHaveAttribute("href", "/resorts-brasil/iberostar-bahia");
  expect(highlights.querySelector('[data-destination="resorts-nordeste"]')).toHaveAttribute("href", "/resorts-brasil");
  expect(highlights.querySelector('[data-destination="estados-unidos"] img')).toHaveAttribute("src", expect.stringContaining("nova-york"));
  const ids = Array.from(container.querySelectorAll("main section[id]"), el => el.id);
  expect(ids.indexOf("destinos")).toBeLessThan(ids.indexOf("ingressos-orlando"));
  expect(ids.indexOf("ingressos-orlando")).toBeLessThan(ids.indexOf("resorts"));
});

it("personaliza a Universal só na Shopping e mantém o filtro de hospedagem funcionando", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.shoppingviagens.com.br", agency_name: "Shopping Viagens", phone: "11947148466" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const renderFor = (hostname: string) => <HelmetProvider><QueryClientProvider client={client}><MemoryRouter><UniversalLandingPage info={{ ...info, hostname }} noindex /></MemoryRouter></QueryClientProvider></HelmetProvider>;
  const { container, rerender } = render(renderFor(info.hostname));
  const universal = container.querySelector<HTMLElement>("main[data-shopping-universal]")!;
  expect(universal.querySelectorAll("[data-universal-kicker]").length).toBeGreaterThanOrEqual(8);
  expect(container.querySelector("header img[alt='Logo Shopping Viagens']")).toHaveAttribute("src", "/shopping-viagens/logo-transparente.webp");
  expect(within(universal).getByRole("link", { name: "Planejar minha Universal" })).toHaveClass("wl-universal-plan");
  const hotels = within(universal.querySelector<HTMLElement>("#hoteis")!);
  expect(hotels.getByRole("tab", { name: "Todos" })).toHaveAttribute("aria-selected", "true");
  fireEvent.click(hotels.getByRole("tab", { name: "Premium" }));
  expect(hotels.getByRole("tab", { name: "Premium" })).toHaveAttribute("aria-selected", "true");
  expect(hotels.getAllByRole("article").length).toBeLessThan(6);
  rerender(renderFor("www.curtiviagens.com.br"));
  expect(container.querySelector("main[data-shopping-universal]")).toBeNull();
  expect(within(container.querySelector<HTMLElement>("main")!).queryByText("Gastronomia e entretenimento")).toBeNull();
});

it("personaliza a Disney da Shopping e retira o rodapé de revisão do modelo compartilhado", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.shoppingviagens.com.br", agency_name: "Shopping Viagens", phone: "11947148466" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const renderFor = (hostname: string) => <HelmetProvider><QueryClientProvider client={client}><MemoryRouter><DisneyLandingPage info={{ ...info, hostname }} /></MemoryRouter></QueryClientProvider></HelmetProvider>;
  const { container, rerender } = render(renderFor(info.hostname));
  const disney = container.querySelector<HTMLElement>("main[data-shopping-disney]")!;
  expect(disney.querySelector("[data-testid='disney-configurator'] [data-disney-kicker]")).toHaveTextContent("Etapa 1 de 4");
  expect(within(disney).getByRole("link", { name: /^Solicitar cotação$/ })).toHaveClass("wl-disney-quote");
  const hotels = within(disney.querySelector<HTMLElement>("#hoteis")!);
  const moderate = hotels.getByRole("tab", { name: /^Moderada/ });
  fireEvent.click(moderate);
  expect(moderate).toHaveAttribute("aria-selected", "true");
  expect(within(disney).queryByText(/Conteúdo revisado em fontes oficiais/)).toBeNull();
  expect(within(disney).getAllByText(/^Foto:/).length).toBeGreaterThan(0);
  rerender(renderFor("www.curtiviagens.com.br"));
  expect(container.querySelector("main[data-shopping-disney]")).toBeNull();
  expect(within(container.querySelector<HTMLElement>("main")!).queryByText(/Conteúdo revisado em fontes oficiais/)).toBeNull();
});

it.each(["E-mail", "WhatsApp"] as const)("cadastra novidades da Shopping por %s, com consentimento e sem grupo", async (channel) => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "www.shoppingviagens.com.br", agency_name: "Shopping Viagens", phone: "11947148466", whatsapp_group_url: "https://chat.whatsapp.com/OtherAgency" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  submitRequest.mockClear();
  submitRequest.mockResolvedValueOnce({ success: true });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const newsletter = container.querySelector<HTMLElement>("#novidades")!;
  const instagram = within(container.querySelector<HTMLElement>("main")!).getByRole("link", { name: "Instagram da agência" });
  expect(instagram).toHaveAttribute("href", "https://www.instagram.com/shoppingviagens/");
  expect(newsletter.compareDocumentPosition(instagram) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(within(newsletter).getByRole("button", { name: "Quero receber novidades" }));
  const dialog = within(screen.getByRole("dialog", { name: "Receba as novidades" }));
  const button = dialog.getByRole("button", { name: "Cadastrar" });
  expect(button).toBeDisabled();
  fireEvent.click(dialog.getByRole("radio", { name: channel }));
  fireEvent.change(dialog.getByLabelText("Primeiro nome"), { target: { value: "Ana" } });
  const byEmail = channel === "E-mail";
  expect(dialog.queryByRole("textbox", { name: byEmail ? "WhatsApp" : "E-mail" })).toBeNull();
  fireEvent.change(dialog.getByRole("textbox", { name: channel }), { target: { value: byEmail ? "ana@example.com" : "11999999999" } });
  fireEvent.click(dialog.getByRole("checkbox"));
  fireEvent.click(button);
  await waitFor(() => expect(dialog.getByRole("status")).toHaveTextContent("Cadastro confirmado"));
  expect(submitRequest).toHaveBeenCalledWith(expect.objectContaining({
    service_key: "inspiracoes", lead_name: "Ana", consent: true,
    lead_email: byEmail ? "ana@example.com" : "",
    lead_phone: byEmail ? "" : "11999999999",
    preferred_channel: byEmail ? "email" : "whatsapp",
  }));
  expect(dialog.queryByRole("link", { name: /grupo/ })).toBeNull();
});

it("remove o botão de créditos apenas da primeira dobra da JE", () => {
  const info = { ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "jeviagens.tur.br", agency_name: "JE Viagens" };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter><AgencySiteLayout info={info}><AgencySiteHome info={info} noindex /></AgencySiteLayout></MemoryRouter></QueryClientProvider></HelmetProvider>);
  const banner = within(container.querySelector<HTMLElement>("#topo")!);
  expect(banner.getByRole("heading", { name: "A magia começa em Orlando" })).toBeInTheDocument();
  expect(banner.queryByRole("button", { name: "Créditos das fotos" })).toBeNull();
  expect(within(container.querySelector<HTMLElement>("#destinos")!).getByRole("button", { name: "Créditos das fotos" })).toBeInTheDocument();
});

it.each([["Disney", DisneyLandingPage], ["Universal", UniversalLandingPage]] as const)("aplica o tratamento de seções de %s só à JE", (_name, Page) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const renderFor = (hostname: string, embedded = false) => <HelmetProvider><QueryClientProvider client={client}><MemoryRouter><Page info={{ ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname }} embedded={embedded} noindex /></MemoryRouter></QueryClientProvider></HelmetProvider>;
  const { container, rerender } = render(renderFor("www.jeviagens.tur.br"));
  expect(container.querySelectorAll("main[data-je-park-sections] > section")).toHaveLength(7);
  expect(container.querySelectorAll("main[data-je-park-sections] > section + section")).toHaveLength(6);
  rerender(renderFor("briefing-30-v1.preview.local", true));
  expect(container.querySelector("main[data-je-park-sections]")).not.toBeNull();
  rerender(renderFor("www.curtiviagens.com.br"));
  expect(container.querySelector("main[data-je-park-sections]")).toBeNull();
});
