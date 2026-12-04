import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { OrlandoTicketsSection } from "@/components/orlando/OrlandoTicketsSection";

vi.mock("@/hooks/useAgencySiteRequest", () => ({
  useAgencySiteRequest: () => ({ submit: vi.fn(), state: "idle", error: null }),
}));
afterEach(cleanup);

describe("Cabeçalho Especialidades da Curti Viagens", () => {
  it.each(["curtiviagens.com.br", "www.curtiviagens.com.br"])("configura ordem e links em %s", hostname => {
    const specialties = resolveSiteProfile(hostname).headerNav?.find(item => item.label === "Especialidades");
    expect(specialties?.children?.map(item => item.label)).toEqual(["Orlando", "Visto americano", "Cruzeiros 26/27", "Resorts no Brasil"]);
    expect(specialties?.children?.[0].children?.map(({ label, to }) => [label, to])).toEqual([
      ["Disney", "/#orlando-disney"], ["Universal", "/#orlando-universal"], ["Parques e experiências", "/#ingressos-orlando"],
    ]);
    const { container } = render(<OrlandoTicketsSection hostname={hostname} />);
    expect(container.querySelector("#ingressos-orlando")).toBeInTheDocument();
    expect(within(container.querySelector<HTMLElement>("#orlando-disney")!).getByRole("heading", { name: /Disney/ })).toBeInTheDocument();
    expect(within(container.querySelector<HTMLElement>("#orlando-universal")!).getByRole("heading", { name: /Universal/ })).toBeInTheDocument();
    expect(screen.queryByText(/Etapa 1 de 4/)).not.toBeInTheDocument();
  });
  it("não muda o perfil de prévia nem cria âncoras em outra agência", () => {
    expect(resolveSiteProfile("briefing-20-v1.preview.local").nav?.find(item => item.label === "Especialidades")?.children?.[0].label).toBe("Parques Orlando");
    const { container } = render(<OrlandoTicketsSection hostname="www.bagagemnamao.com.br" />);
    expect(container.querySelector("[data-home-anchor-rail]")).not.toBeInTheDocument();
  });
});
