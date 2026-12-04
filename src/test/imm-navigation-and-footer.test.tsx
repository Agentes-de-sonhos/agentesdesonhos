import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgencyBrandBar, AgencyFooter, siteNavLinks } from "@/components/whitelabel/AgencySiteLayout";
import { SocialStrip } from "@/components/whitelabel/SocialStrip";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

vi.mock("@/hooks/usePublicBlog", () => ({
  usePublicBlogStatus: () => ({ data: { enabled: true, has_posts: true } }),
}));
afterEach(cleanup);

const labels = ["Início", "Destaques", "Especialidades", "Sobre"];
const info = { hostname: "www.immturismo.com.br", agency_name: "IMM Viagens e Turismo", phone: "(11) 99694-2844" } as AgencyDomainInfo;

describe("navegação e rodapé da IMM Turismo", () => {
  it.each(["immturismo.com.br", "www.immturismo.com.br"])("mantém a ordem e as rotas em %s", (hostname) => {
    const nav = siteNavLinks(hostname);
    expect(nav.map(({ label }) => label)).toEqual(labels);
    expect(nav[2].children?.map(({ label }) => label)).toEqual(["Orlando", "Resorts no Brasil", "Cruzeiros 26/27", "Leste Europeu"]);
    expect(nav[2].children?.[0].children).toEqual([
      { label: "Disney", to: "/disney" },
      { label: "Universal", to: "/universal" },
      { label: "Parques e Ingressos", to: "/#ingressos-orlando" },
    ]);
    expect(nav[2].children?.[1].to).toBe("/resorts-brasil");
    expect(nav[2].children?.[2].to).toBe("/cruzeiros/temporada-brasileira-2026-2027");
    expect(nav[2].children?.[3].to).toBe("/circuitos/leste-europeu-premium-2027");
  });

  it("expõe o submenu de Orlando no desktop e no menu móvel", () => {
    render(<MemoryRouter><AgencyBrandBar info={info} /></MemoryRouter>);
    const desktop = screen.getByRole("navigation");
    expect(within(desktop).queryByText("Blog")).not.toBeInTheDocument();
    expect(within(desktop).queryByText(/xcaret/i)).not.toBeInTheDocument();
    fireEvent.click(within(desktop).getByRole("button", { name: "Orlando" }));
    expect(within(desktop).getByRole("link", { name: "Disney" })).toHaveAttribute("href", "/disney");
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    const mobile = screen.getAllByRole("navigation")[1];
    const summary = within(mobile).getByText("Orlando");
    expect(summary.tagName).toBe("SUMMARY");
    summary.parentElement!.setAttribute("open", "");
    expect(within(mobile).getByRole("link", { name: "Parques e Ingressos" })).toHaveAttribute("href", "/#ingressos-orlando");
    expect(within(mobile).getByRole("link", { name: "Universal" })).toHaveAttribute("href", "/universal");
  });

  it("publica identificação e links oficiais sem expor o telefone", () => {
    const strip = resolveSiteProfile(info.hostname).socialStrip!;
    render(<MemoryRouter><SocialStrip strip={strip} /><AgencyFooter info={info} /></MemoryRouter>);
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText("I.M.M. Viagens e Turismo Ltda.")).toBeInTheDocument();
    expect(within(footer).getByText("CNPJ 01.672.628/0001-04")).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Falar no WhatsApp" })).toHaveAttribute("href", "https://wa.me/5511996942844");
    expect(footer.querySelector('a[href^="tel:"]')).toBeNull();
    expect(footer).not.toHaveTextContent("99694-2844");
    const social = screen.getByRole("region", { name: "Acompanhe a IMM Turismo nas redes sociais" });
    expect(within(social).getByRole("link", { name: "Instagram da agência" })).toHaveAttribute("href", "https://www.instagram.com/imm_turismo/");
    expect(within(social).getByRole("link", { name: "Facebook da agência" })).toHaveAttribute("href", "https://www.facebook.com/immturismo/");
  });

  it("não aplica o rodapé da IMM a outros domínios", () => {
    for (const host of ["www.shoppingviagens.com.br", "www.innovati.tur.br", "immturismo.com.br.example.net"]) {
      expect(resolveSiteProfile(host).footer?.cnpj).not.toBe("01.672.628/0001-04");
    }
  });
});
