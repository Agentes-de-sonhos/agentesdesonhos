import { HelmetProvider } from "react-helmet-async";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import AgencySiteHome from "@/pages/whitelabel/AgencySiteHome";
import TravelInsurancePage from "@/pages/whitelabel/TravelInsurancePage";
import { isCompletePresentationHost, resolveAdsPreviewFixture } from "@/lib/adsBriefingPreview";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { resolveSiteTheme } from "@/lib/agencySiteTheme";
import { REQUINTE_PREVIEW_INFO as info, REQUINTE_PREVIEW_PROFILE as profile, REQUINTE_OFFICIAL_PROFILE } from "@/lib/requinteBriefingPreview";
import { cadasturCertificateFor } from "@/components/whitelabel/CadasturSeal";
import { AgencyBrandSpinner } from "@/components/whitelabel/AgencyBrandSpinner";
import { AgencyStartupBoundary } from "@/components/public/PublicAgencyStartup";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: vi.fn(async () => ({ data: [], error: null })), auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));
vi.mock("@/lib/resortCuration", async (original) => ({
  ...await original<typeof import("@/lib/resortCuration")>(), useAgencyResortCuration: () => ({ data: undefined }),
}));
afterEach(cleanup);

describe("Prévia Requinte Turismo", () => {
  it("dá respiro e cantos suaves somente ao logo de carregamento da Requinte", () => {
    for (const hostname of [info.hostname, "requinteturismo.com.br", "www.requinteturismo.com.br"]) {
      const view = render(<AgencyBrandSpinner hostname={hostname} size="lg" />);
      const logo = view.container.querySelector("img");
      expect(logo).toHaveAttribute("src", "/requinte-turismo/logo.png");
      expect(logo).toHaveClass("wl-requinte-spinner-mark", "animate-brand-breathe");
      cleanup();
    }
    const other = render(<AgencyBrandSpinner hostname="briefing-27-v1.preview.local" size="lg" />);
    expect(other.container.querySelector("img")).not.toHaveClass("wl-requinte-spinner-mark");
    cleanup();
    const real = render(<AgencyStartupBoundary cacheKey="requinte-startup-test" initialLogo="/requinte-turismo/logo.png"><div>Conteúdo</div></AgencyStartupBoundary>);
    expect(real.container.querySelector(".agency-startup-logo-anchor")).toHaveClass("agency-startup-logo-anchor--requinte");
    expect(real.container.querySelector("img")).toHaveClass("wl-requinte-spinner-mark", "animate-brand-breathe");
  });
  it("vincula o certificado enviado à prévia e aos domínios oficiais da Requinte", () => {
    expect(cadasturCertificateFor(info.hostname)).toMatchObject({ agency: "Requinte Turismo", validityLabel: "26/11/2026 a 26/11/2028" });
    expect(cadasturCertificateFor("requinteturismo.com.br")).toMatchObject({ agency: "Requinte Turismo", validityLabel: "26/11/2026 a 26/11/2028" });
    expect(cadasturCertificateFor("www.requinteturismo.com.br")).toMatchObject({ agency: "Requinte Turismo", validityLabel: "26/11/2026 a 26/11/2028" });
    expect(cadasturCertificateFor("briefing-27-v1.preview.local")).toBeNull();
  });
  it("isola o briefing, sem vincular domínio, identidade fiscal ou conta real", () => {
    const fixture = resolveAdsPreviewFixture("briefing-26-v1");
    expect(fixture?.strictBackendBlock).toBe(true);
    expect(fixture?.pages).toMatchObject({ orlandoTickets: true, visa: false, dmc: false, xcaret: null });
    expect(resolveSiteProfile(info.hostname)).toBe(profile);
    expect(resolveSiteProfile("requinteturismo.com.br")).not.toBe(profile);
    expect(resolveSiteProfile("requinteturismo.com.br")).toBe(REQUINTE_OFFICIAL_PROFILE);
    expect(resolveSiteProfile("www.requinteturismo.com.br")).toBe(REQUINTE_OFFICIAL_PROFILE);
    expect(isCompletePresentationHost("agentedesonhoproject.lovable.app")).toBe(false);
    expect(info).toMatchObject({ agency_slug: "", public_slug: null, logo_url: "/requinte-turismo/logo.png", phone: null, cnpj: null, is_primary: false });
    expect(profile).toMatchObject({ presentation: true, textualWordmark: false, alternateSurfaces: true });
    expect(profile.credentials).toBeUndefined();
    expect(profile.testimonials).toBeUndefined();
  });

  it("usa a paleta do briefing e vitrines próprias sem herdar outros clientes", () => {
    expect(resolveSiteTheme(info.hostname)).toBe("siteBaseEditorial");
    expect(info.primary_color).toBe("#164F76");
    expect(info.secondary_color).toBe("#39B7D4");
    expect(profile.hero?.map(h => h.image)).toEqual(["requinteSafari", "capitaisItalia", "orlandoMagicKingdom"]);
    expect(profile.destinations?.map(x => x.key)).toEqual(["africa-sul", "italia", "orlando", "esqui", "america-sul", "resorts"]);
    expect(profile.about?.ownerName).toBe("Fernanda Petratti");
    expect(profile.about?.badge?.value).toBe("Desde 1996");
    expect(JSON.stringify(profile)).not.toMatch(/Ivete|Xcaret|Mundo em Cores|Pristur/i);
  });

  it("adiciona Club Med na neve ao menu Especialidades da Requinte", () => {
    const expected = { label: "Club Med na neve", to: "/club-med-neve" };
    expect(profile.headerNav?.find((item) => item.label === "Especialidades")?.children).toContainEqual(expected);
    expect(profile.nav?.find((item) => item.label === "Especialidades")?.children).toContainEqual(expected);
  });

  it("apresenta Coris e GTA no seguro viagem da prévia e do site oficial da Requinte", () => {
    for (const host of [info.hostname, "requinteturismo.com.br", "www.requinteturismo.com.br"]) {
      render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname={host} info={{ ...info, hostname: host }} preview={host === info.hostname} /></MemoryRouter></HelmetProvider>);
      expect(screen.getByRole("heading", { name: "Coris e GTA" })).toBeVisible();
      expect(screen.getByRole("img", { name: "Coris Seguro Viagem" })).toHaveAttribute("src", "/seguro-viagem/coris-imm.png");
      expect(screen.getByRole("img", { name: "GTA — Global Travel Assistance" })).toBeVisible();
      expect(screen.getByRole("option", { name: "Comparar Coris e GTA" })).toBeVisible();
      expect(screen.queryByRole("img", { name: "Allianz Travel" })).not.toBeInTheDocument();
      expect(screen.queryByRole("img", { name: "Affinity Seguro Viagem" })).not.toBeInTheDocument();
      cleanup();
    }
  });

  it("renderiza a identidade, superfícies alternadas e o WhatsApp compacto ao fim do FAQ", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = render(<HelmetProvider><QueryClientProvider client={client}><MemoryRouter>
      <AgencySiteLayout info={info} noWhatsapp><AgencySiteHome info={info} noindex /></AgencySiteLayout>
    </MemoryRouter></QueryClientProvider></HelmetProvider>);
    expect(screen.getByRole("heading", { name: "Da savana à Cidade do Cabo" })).toBeVisible();
    // Natural mobile hero height reserves the measured overlap below the slide text and navigation.
    // Keep the 500px desktop framing and the existing floating quote layout.
    const hero = view.container.querySelector("#topo");
    expect(hero).toHaveClass("h-auto", "min-h-[360px]", "md:h-[500px]");
    expect(hero).not.toHaveClass("h-[360px]");
    expect(hero).toHaveAttribute("data-briefing-first-fold", "true");
    expect(view.container.querySelector("#cotacao h2")).toHaveTextContent("Por onde você quer começar?");
    expect(view.container.querySelector("header img")).toHaveAttribute("src", "/requinte-turismo/logo.png");
    expect(view.container.querySelector(".wl-std-requinte #destinos")?.parentElement).toHaveClass("wl-bagagem-home-surface");
    expect(view.container.querySelector(".wl-std-requinte #novidades")?.parentElement).not.toHaveClass("wl-alt-gradient");
    const sections = Array.from(view.container.querySelectorAll("[data-bagagem-section]")).map(el => el.getAttribute("data-bagagem-section"));
    const flight = sections.indexOf("flights");
    expect(flight).toBeGreaterThanOrEqual(0);
    expect(sections[flight + 1]).toBe("bagagemFlightSearch");
    expect(sections[sections.indexOf("destinations") + 1]).toBe("modules");
    expect(sections[sections.indexOf("modules") + 1]).toBe("orlando");
    expect(screen.getByTestId("club-med-snow-home")).toBeInTheDocument();
    expect(screen.getByAltText("Asa de avião sobre as nuvens ao pôr do sol")).toHaveAttribute("src", "/requinte-turismo/novidades-asa-aviao.webp");
    const about = view.container.querySelector<HTMLElement>("#sobre")!;
    expect(within(about).getByRole("heading", { name: "Requinte Turismo" })).toBeVisible();
    expect(within(about).getByText("Desde 1996")).toHaveClass("font-medium");
    expect(within(about).getByText("Experiência para planejar. Cuidado para acompanhar.")).toBeVisible();
    expect(within(about).getByText("QUEM SOMOS")).toBeVisible();
    expect(within(about).getAllByText("Requinte Turismo", { exact: true })).toHaveLength(1);
    expect(within(about).getByText(/Em 1999, Fernanda passou a integrar a agência/)).toBeVisible();
    expect(within(about).getByText("Viajar com a Requinte é contar com quem conhece o caminho e cuida de cada detalhe.")).toBeVisible();
    expect(within(about).getByText("Fernanda Petratti")).toBeVisible();
    expect(within(about).queryByRole("heading", { name: /Fernanda/ })).not.toBeInTheDocument();
    const faq = view.container.querySelector<HTMLElement>("#faq")!;
    const box = within(faq).getByRole("textbox", { name: "Sua dúvida" });
    const contact = within(faq).getByRole("region", { name: "Ainda tem alguma dúvida?" });
    expect(within(contact).getByText("Prévia: o envio fica desativado nesta versão.")).toBeVisible();
    expect(box).toHaveAttribute("rows", "1");
    fireEvent.change(box, { target: { value: "Olá, queria saber mais." } });
    expect(within(contact).getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(within(contact).queryByRole("link", { name: "Enviar" })).toBeNull();
    expect(within(faq).getByText("Há apoio depois que eu embarcar?").compareDocumentPosition(contact) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
