import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BRAZIL_RESORTS } from "@/components/resorts-brasil/resortsData";
import { BrazilResortsMap } from "@/components/resorts-brasil/BrazilResortsMap";
import { getResortPage } from "@/components/hotel-page/resortsCatalog";
import { HotelDetailsView } from "@/components/hotel-page/HotelDetailsView";
import { VILA_GALE_RESORTS } from "@/components/hotel-page/vilaGaleBrasil";

describe("Vila Galé all-inclusive selection", () => {
  it("adds exactly the six requested resorts to the map and links every profile", () => {
    const rows = BRAZIL_RESORTS.filter((resort) => resort.slug.startsWith("vila-gale-"));
    expect(rows.map(({ uf }) => uf).sort()).toEqual(["AL", "BA", "CE", "PE", "RJ", "RN"]);
    expect(rows.map(({ slug }) => slug).sort()).toEqual(["alagoas", "angra", "cabo", "cumbuco", "mares", "touros"].map(key => "vila-gale-" + key));
    for (const { hotel, website } of VILA_GALE_RESORTS) {
      expect(website.startsWith("https://www.vilagale.com/")).toBe(true);
      expect(getResortPage(hotel.slug)).toEqual(hotel);
      expect(hotel.description).toHaveLength(4);
      expect(hotel.amenities.some(({ icon }) => icon === "all-inclusive")).toBe(true);
      expect(hotel.photos).toHaveLength(8);
      expect(new Set(hotel.photos.map(({ url }) => url)).size).toBe(8);
      expect(hotel.photos.every(({ credit, creditUrl }) => !credit && !creditUrl)).toBe(true);
      expect(hotel.galleryCredit).toBe("Acervo oficial Vila Galé");
      expect(hotel.google?.rating).toBeGreaterThan(4);
      expect(hotel.google?.totalReviews).toBeGreaterThan(1000);
      expect(hotel.location?.mapsUrl).toContain(hotel.location?.lat.toString());
    }
  });

  it.each([
    ["PE", "summerville-all-inclusive-resort"],
    ["BA", "jardim-atlantico"],
    ["AL", "salinas-maragogi-resort"],
  ])("preserves the sixth default compact card for %s", (uf, expectedSlug) => {
    expect(BRAZIL_RESORTS.filter((resort) => resort.uf === uf)[5]?.slug).toBe(expectedSlug);
  });

  it.each([
    ["Alagoas", "alagoas", "Alagoas"],
    ["Bahia", "mares", "Marés"],
    ["Ceará", "cumbuco", "Cumbuco"],
    ["Pernambuco", "cabo", "Cabo"],
    ["Rio de Janeiro", "angra", "Angra"],
    ["Rio Grande do Norte", "touros", "Touros"],
  ])("links the %s map pin to its Vila Galé page", (state, slug, name) => {
    render(<BrazilResortsMap resortHref={key => "/resorts-brasil/" + key} />);
    fireEvent.click(screen.getByRole("button", { name: new RegExp("^" + state + ", [0-9]+ resorts?$", "i") }));
    expect(screen.getByRole("link", { name: new RegExp("Vila Galé " + name) })).toHaveAttribute("href", "/resorts-brasil/vila-gale-" + slug);
  });

  it("uses the hotel's normal gallery, review, location and quote UI", () => {
    const hotel = getResortPage("vila-gale-mares")!;
    render(<HotelDetailsView hotel={hotel} onSubmitQuote={vi.fn()} />);
    expect(screen.getByTestId("gallery-credit")).toHaveTextContent("Acervo oficial Vila Galé");
    expect(screen.queryByTestId("photo-credit")).toBeNull();
    expect(screen.getByRole("heading", { name: /Avaliações do Google/ })).toBeInTheDocument();
    expect(screen.getByTitle("Mapa de Vila Galé Marés")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /cotação|orçamento/i }).length).toBeGreaterThan(0);
  });
});
