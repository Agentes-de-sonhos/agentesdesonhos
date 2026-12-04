import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ServiceLandingTheme } from "@/components/agencyServiceLandings/ServiceLandingTheme";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
afterEach(cleanup);

describe("A identidade das páginas de serviço da Bagagem na Mão", () => {
  it.each(["bagagemnamao.com.br", "www.bagagemnamao.com.br"])("herda o tema da home em %s", (hostname) => {
    render(<ServiceLandingTheme info={{ hostname } as AgencyDomainInfo}><p>Conteúdo</p></ServiceLandingTheme>);
    expect(screen.getByText("Conteúdo").parentElement).toHaveClass("service-landing-bagagem");
    expect(screen.getByText("Conteúdo").parentElement).not.toHaveAttribute("style");
  });
  it.each(["www.immturismo.com.br", "www.shoppingviagens.com.br", "bagagemnamao.com.br.example.org"])("não aplica o tema da Bagagem a %s", (hostname) => {
    render(<ServiceLandingTheme info={{ hostname } as AgencyDomainInfo}><p>Conteúdo</p></ServiceLandingTheme>);
    expect(screen.getByText("Conteúdo").parentElement).not.toHaveClass("service-landing-bagagem");
  });
});
