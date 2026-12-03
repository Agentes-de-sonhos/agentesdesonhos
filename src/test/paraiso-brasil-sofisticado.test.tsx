import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ParaisoBrasilMapSection } from "@/components/whitelabel/ParaisoBrasilMapSection";
import hotels from "@/data/paraiso/brasil-sofisticado-vitrine.json";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";

const BASE_URL = "https://brasil.paraisoviagens.com";

describe("Brasil Sofisticado na home da Paraíso", () => {
  it("usa a seleção própria de 152 hospedagens logo após Destaques, sem ativar Resorts Brasil", () => {
    const profile = resolveSiteProfile("www.paraisoviagens.com");
    expect(hotels).toHaveLength(152);
    expect(new Set(hotels.map((hotel) => hotel.slug)).size).toBe(152);
    expect(profile.sections?.destinations).toMatchObject({ order: 2 });
    expect(profile.sections?.resorts).toEqual({ enabled: true, order: 2.5 });
    expect(profile.sections?.differentials).toMatchObject({ order: 5 });
    expect(profile.resortsMap).toBeUndefined();
    expect(resolveSiteProfile("www.immturismo.com.br").sections?.resorts).not.toEqual(profile.sections?.resorts);
  });

  it("abre com Rio Grande do Norte e mostra até seis hotéis com links para o subdomínio", () => {
    render(<ParaisoBrasilMapSection hotels={hotels} baseUrl={BASE_URL} />);
    expect(screen.getByRole("heading", { name: "Brasil Sofisticado" })).toBeInTheDocument();
    expect(screen.getByText(/152 hospedagens selecionadas pela Paraíso Viagens/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rio Grande do Norte" })).toBeInTheDocument();
    expect(screen.getByText("mostrando 6 de 21 hospedagens")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Toca da Coruja/ })).toHaveAttribute("href", `${BASE_URL}/hotel/toca-da-coruja`);
    expect(screen.getByRole("link", { name: "Ver todas as 21 hospedagens de Rio Grande do Norte ↗" })).toHaveAttribute("href", `${BASE_URL}/?uf=RN`);
  });

  it("filtra São Paulo pelo mapa e mantém o limite de seis cards", () => {
    const { container } = render(<ParaisoBrasilMapSection hotels={hotels} baseUrl={BASE_URL} />);
    fireEvent.click(screen.getByRole("button", { name: "São Paulo, 13 hospedagens" }));
    expect(screen.getByRole("heading", { name: "São Paulo" })).toBeInTheDocument();
    expect(screen.getByText("mostrando 6 de 13 hospedagens")).toBeInTheDocument();
    expect(container.querySelectorAll("ul > li")).toHaveLength(6);
    expect(screen.getByRole("link", { name: /Rosewood São Paulo/ })).toHaveAttribute("href", `${BASE_URL}/hotel/rosewood-sao-paulo`);
  });
});
