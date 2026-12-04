import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { CurtiGtaInsuranceBanner } from "@/components/whitelabel/CurtiGtaInsuranceBanner";
import { ServiceLandingTheme } from "@/components/agencyServiceLandings/ServiceLandingTheme";
import TravelInsurancePage from "@/pages/whitelabel/TravelInsurancePage";
import { agencyServiceLandingMode, CURTI_GTA_QUOTE_URL } from "@/lib/agencyServiceLandings";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ submit: vi.fn(), state: "idle", error: null }) }));
afterEach(cleanup);

it.each(["curtiviagens.com.br", "www.curtiviagens.com.br"])("habilita as páginas e o tema Curti apenas para %s", hostname => {
  expect(agencyServiceLandingMode(hostname, "www.curtiviagens.com.br")).toBe("live");
  expect(agencyServiceLandingMode(hostname, "www.bagagemnamao.com.br")).toBeNull();
  expect(resolveSiteProfile(hostname).headerNav?.slice(2, 5).map(i => i.label)).toEqual(["Especialidades", "Locação de carro", "Seguro viagem"]);
  render(<ServiceLandingTheme info={{ hostname } as AgencyDomainInfo}><p>Conteúdo Curti</p></ServiceLandingTheme>);
  expect(screen.getByText("Conteúdo Curti").parentElement).toHaveClass("service-landing-curti");
});

it("direciona o botão azul da home para a página de seguro da Curti, na mesma aba", () => {
  render(<CurtiGtaInsuranceBanner container="wrapper" official />);
  const link = screen.getByRole("link", { name: "Cotar meu seguro viagem" });
  expect(link).toHaveAttribute("href", "/seguro-viagem");
  expect(link).toHaveClass("wl-curti-gta-cta");
  expect(link).not.toHaveAttribute("target");
});

it("abre o white label GTA só no botão da página de seguro da Curti", () => {
  render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname="www.curtiviagens.com.br" preview /></MemoryRouter></HelmetProvider>);
  const link = screen.getByRole("link", { name: "Cotar meu seguro viagem" });
  expect(link).toHaveAttribute("href", CURTI_GTA_QUOTE_URL);
  expect(link).toHaveAttribute("target", "_blank");
  expect(screen.getByRole("heading", { name: "Seguro Viagem GTA" })).toBeInTheDocument();
  expect(screen.queryByText(/Shopping Viagens|Coris|Allianz|Affinity/)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Solicitar ajuda da Curti Viagens" })).toHaveAttribute("href", "#cotar-seguro");
});
