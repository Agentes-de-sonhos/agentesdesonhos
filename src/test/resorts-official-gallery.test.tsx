import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { HotelGallery } from "@/components/hotel-page/HotelGallery";
import { getResortPage } from "@/components/hotel-page/resortsCatalog";
import { BRAZIL_RESORTS } from "@/components/resorts-brasil/resortsData";
import vilaGale from "@/components/hotel-page/vilaGaleBrasil.json";
import official from "@/components/hotel-page/resortsOfficialPhotos.json";
import { existsSync } from "node:fs";

it("keeps 88 catalog routes and serves only local official photos for replaced galleries", () => {
  const slugs = new Set([...BRAZIL_RESORTS.map(r => r.slug), ...vilaGale.map(r => r.hotel.slug)]);
  expect(slugs.size).toBe(88);
  for (const slug of slugs) expect(getResortPage(slug), slug).not.toBeNull();
  for (const [slug, photos] of Object.entries(official)) {
    const hotel = getResortPage(slug);
    expect(slugs.has(slug), slug).toBe(true);
    expect(hotel?.galleryCreditMode, slug).toBe("dialog");
    expect(hotel?.photos).toEqual(photos);
    expect(photos.length).toBeGreaterThanOrEqual(4);
    expect(photos.length).toBeLessThanOrEqual(12);
    for (const p of photos) {
      expect(p.url).toMatch(/^\/resorts\//);
      expect(existsSync(`public${p.url}`), p.url).toBe(true);
      expect(p.sourceUrl).toMatch(/^https:\/\//);
    }
  }
});
it("opens a single accessible credits dialog without overlays or affecting photo zoom", () => {
  const photos=[
    {url:"/a.webp",alt:"Piscina",sourceUrl:"https://example.com/galeria",credit:"Acervo oficial"},
    {url:"/b.webp",alt:"Quarto",sourceUrl:"https://example.com/galeria",credit:"Acervo oficial"}
  ];
  render(<HotelGallery photos={photos} hotelName="Resort" creditMode="dialog"/>);
  expect(screen.queryByTestId("photo-credit")).toBeNull();
  const camera = screen.getByRole("button",{name:"Créditos das fotos"});
  fireEvent.click(camera);
  const dlg=screen.getByRole("dialog",{name:"Créditos das fotos"});
  expect(within(dlg).getAllByText("Crédito: Acervo oficial")).toHaveLength(1);
  expect(within(dlg).getAllByRole("link")).toHaveLength(1);
  expect(within(dlg).getByRole("link")).toHaveAttribute("href","https://example.com/galeria");
  fireEvent.keyDown(dlg,{key:"Escape"});
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Ampliar foto 1"}));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(screen.queryByTestId("photo-credit")).toBeNull();
});
