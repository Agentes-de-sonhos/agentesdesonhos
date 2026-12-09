import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { OFFER_CATEGORIES, publicOfferCoverBadge, type PublicOffer } from "@/lib/offers";
import { OfferCard } from "@/pages/whitelabel/AgencyOffersPage";

afterEach(cleanup);

describe("etiqueta na capa dos pacotes", () => {
  it.each(["Maragogi/AL", "Porto de Galinhas/PE", "Praia do Forte/BA", "Aquiraz/CE", "Arraial d’Ajuda/BA", "Pipa/RN", "Itacaré/BA", "Natal (RN)", "Recife-PE", "Nobres, Brasil"])("%s é nacional", destination => {
    expect(publicOfferCoverBadge({ category: "Pacotes", destination })).toBe("Pacote nacional");
  });
  it.each(["Barcelona", "Madri", "Santiago, Chile", "São Paulo / Buenos Aires"])("%s é internacional", destination => {
    expect(publicOfferCoverBadge({ category: "Pacotes", destination })).toBe("Pacote internacional");
  });
  it("permite confirmar a classificação no seletor atual do editor", () => {
    expect(OFFER_CATEGORIES).toEqual(expect.arrayContaining(["Pacote nacional", "Pacote internacional"]));
    expect(publicOfferCoverBadge({ category: "Pacote internacional" })).toBe("Pacote internacional");
    expect(publicOfferCoverBadge({ category: "Pacote nacional", destination: "Vila Nova" })).toBe("Pacote nacional");
    expect(publicOfferCoverBadge({ category: " PACOTES NACIONAIS " })).toBe("Pacote nacional");
  });
  it("não adivinha destinos ambíguos e mantém as demais categorias", () => {
    expect(publicOfferCoverBadge({ category: "Pacotes", destination: "Santiago" })).toBeNull();
    expect(publicOfferCoverBadge({ category: "Pacotes", destination: "A confirmar" })).toBeNull();
    expect(publicOfferCoverBadge({ category: "Pacotes", destination: "São Paulo e Vila Nova" })).toBeNull();
    expect(publicOfferCoverBadge({ category: "Pacotes", destination: "Paris, Brasil" })).toBeNull();
    expect(publicOfferCoverBadge({ category: "Cruzeiros", destination: "Recife" })).toBe("Cruzeiros");
  });
  it("mostra os rótulos singulares sobre a foto no card compartilhado", () => {
    const renderCard = (destination: string, category: string) => {
      const offer: PublicOffer = { slug: "teste", status: "published", title: "Viagem de janeiro", destination, category, cover_url: "/teste.jpg" };
      return <MemoryRouter><OfferCard offer={offer} href="/ofertas/teste" /></MemoryRouter>;
    };
    const view = render(renderCard("Itacaré/BA", "Pacotes"));
    const photo = screen.getByRole("img");
    expect(photo.parentElement).toContainElement(screen.getByText("Pacote nacional"));
    view.rerender(renderCard("Barcelona", "Pacotes"));
    expect(screen.getByRole("img").parentElement).toContainElement(screen.getByText("Pacote internacional"));
    view.rerender(renderCard("A confirmar", "Pacotes"));
    expect(screen.queryByText(/Pacote/i)).not.toBeInTheDocument();
  });
});
