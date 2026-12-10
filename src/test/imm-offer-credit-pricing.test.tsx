import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { OfferPhotoGallery } from "@/components/offers/OfferPhotoGallery";
import { OfferCard } from "@/pages/whitelabel/AgencyOffersPage";
import { offerPricing, type PublicOffer } from "@/lib/offers";
import type { OfferDestinationPhoto } from "@/lib/offerDestinationPhotos";

const base = (extra: Partial<PublicOffer>): PublicOffer => ({
  status: "published", slug: "x", price_mode: "fixed", currency: "BRL", price_note: "por pessoa em apartamento duplo", ...extra,
});
const photo = (id: number): OfferDestinationPhoto => ({
  id: String(id), url: `https://images.pexels.com/photos/${id}.jpg`, source: "pexels", sourceUrl: `https://www.pexels.com/photo/${id}/`,
  author: `Autor ${id}`, authorUrl: `https://www.pexels.com/@autor${id}`, alt: `Foto ${id}`, license: "Pexels License", licenseUrl: "https://www.pexels.com/license/",
} as OfferDestinationPhoto);

describe("preços IMM com texto real", () => {
  it("reconhece '10x R$ 496' sem 'de' e não chama o preço de à vista quando há desconto à vista", () => {
    const p = offerPricing(base({ price_from: 4960, payment_conditions: "A partir de 10x R$ 496. 3% de desconto para pagamento à vista. Taxas de embarque não incluídas." }));
    expect(p.headline).toMatch(/10× de R\$\s*496,00/);
    expect(p.cashLine).toMatch(/^Valor informado:/);
  });
  it.each([
    [14340, "10x de R$ 1.434 (3% de desconto para pagamento à vista)"],
    [13720, "10x de R$ 1.372 ou 3% de desconto para pagamento à vista"],
  ])("não rotula %s como à vista", (price, text) => {
    const p = offerPricing(base({ price_from: price, payment_conditions: text }));
    expect(p.cashLine).not.toMatch(/vista/i);
    expect(`${p.headline} ${p.cashLine}`).not.toMatch(/sem juros/i);
  });
  it("usa 'À vista' quando confirmado e omite parcelas com entrada", () => {
    expect(offerPricing(base({ price_from: 4960, payment_conditions: "R$ 4.960 à vista ou 10x de R$ 496" })).cashLine).toMatch(/^À vista:/);
    const entry = offerPricing(base({ price_from: 4960, payment_conditions: "Entrada de R$ 496 + 9x R$ 496" }));
    expect(entry.cashLine).toBeNull();
    expect(entry.headline).toMatch(/4\.960,00/);
  });
});

describe("crédito sobre a foto (IMM)", () => {
  it("mostra o crédito sobre a foto ativa, sem lista duplicada, e acompanha a navegação", () => {
    render(<OfferPhotoGallery coverUrl={photo(1).url} photos={[photo(1), photo(2)]} creditOnPhoto />);
    const overlay = screen.getByTestId("offer-photo-credit-overlay");
    expect(within(overlay).getByRole("link", { name: "Autor 1" }).getAttribute("href")).toBe("https://www.pexels.com/@autor1");
    expect(within(overlay).getByRole("link", { name: "Pexels" })).toBeTruthy();
    expect(screen.queryByText("Créditos das imagens")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(within(screen.getByTestId("offer-photo-credit-overlay")).getByRole("link", { name: "Autor 2" })).toBeTruthy();
  });
  it("outros sites mantêm o crédito abaixo; sem crédito não há sobreposição", () => {
    render(<OfferPhotoGallery coverUrl={photo(1).url} photos={[photo(1)]} />);
    expect(screen.queryByTestId("offer-photo-credit-overlay")).toBeNull();
    expect(screen.getByText("Crédito da imagem")).toBeTruthy();
  });
  it("no card, o crédito fica fora do link do card", () => {
    render(<MemoryRouter><OfferCard offer={base({ title: "Santiago", price_from: 4960, cover_url: photo(1).url, destination_photos: [photo(1)] } as Partial<PublicOffer>)} href="/ofertas/x" creditOnPhoto /></MemoryRouter>);
    const overlay = screen.getByTestId("offer-card-credit-overlay");
    const cardLink = screen.getByRole("link", { name: /Santiago/ });
    expect(cardLink.contains(overlay)).toBe(false);
    expect(within(overlay).getAllByRole("link")).toHaveLength(2);
  });
  it("card sem foto creditada não mostra sobreposição", () => {
    render(<MemoryRouter><OfferCard offer={base({ title: "Sem crédito", price_from: 100, cover_url: "https://x.test/a.jpg" })} href="/x" creditOnPhoto /></MemoryRouter>);
    expect(screen.queryByTestId("offer-card-credit-overlay")).toBeNull();
  });
});

describe("valor à vista com desconto (IMM)", () => {
  const cases = [
    [4960, "A partir de 10x R$ 496. 3% de desconto para pagamento à vista. Taxas de embarque não incluídas.", /10× de R\$\s*496,00/, /^Valor à vista: R\$\s*4\.811,20$/],
    [14340, "10x de R$ 1.434 (3% de desconto para pagamento à vista)", /10× de R\$\s*1\.434,00/, /^Valor à vista: R\$\s*13\.909,80$/],
    [13720, "10x de R$ 1.372 ou 3% de desconto para pagamento à vista", /10× de R\$\s*1\.372,00/, /^Valor à vista: R\$\s*13\.308,40$/],
  ] as const;
  it.each(cases)("IMM %s", (price, text, head, cash) => {
    const p = offerPricing(base({ price_from: price, payment_conditions: text }), { cashDiscount: true });
    expect(p.headline).toMatch(head);
    expect(p.cashLine).toMatch(cash);
    expect(p.basis).toBe("por pessoa em acomodação dupla");
  });
  it.each(cases)("outra agência %s continua sem valor à vista", (price, text) => {
    expect(offerPricing(base({ price_from: price, payment_conditions: text })).cashLine).toMatch(/^Valor informado:/);
  });
  it("não aplica com juros, entrada, soma divergente ou percentual ambíguo", () => {
    const run = (price: number, text: string) => offerPricing(base({ price_from: price, payment_conditions: text }), { cashDiscount: true }).cashLine;
    expect(run(4960, "10x R$ 496 com juros. 3% de desconto para pagamento à vista")).not.toMatch(/Valor à vista/);
    expect(run(4960, "10x R$ 500. 3% de desconto para pagamento à vista")).not.toMatch(/Valor à vista/);
    expect(run(4960, "10x R$ 496. 3% de desconto para pagamento à vista ou 5% no Pix")).not.toMatch(/Valor à vista/);
    expect(run(4960, "Entrada + 10x R$ 496. 3% de desconto para pagamento à vista")).toBeNull();
  });
  it("aparece no card e no detalhe IMM com o rótulo exato", () => {
    const offer = base({ title: "Santiago", price_from: 4960, payment_conditions: cases[0][1] });
    render(<MemoryRouter><OfferCard offer={offer} href="/x" creditOnPhoto /></MemoryRouter>);
    expect(screen.getByText(/^Valor à vista: R\$\s*4\.811,20$/)).toBeTruthy();
  });
});

describe("hierarquia visual de fotos da IMM", () => {
  it("mantém crédito em uma linha junto ao contador e a legenda dentro da imagem", () => {
    const name = "Nome longo do fotógrafo para testar a linha única";
    const featured = { ...photo(1), author: name, alt: "City skyline in Santiago" };
    render(<OfferPhotoGallery destination="Santiago" photos={[featured, photo(2)]} creditOnPhoto />);
    const overlay = screen.getByTestId("offer-photo-credit-overlay");
    const counter = screen.getByText(/1 de 2/);
    expect(overlay.nextElementSibling).toBe(counter);
    expect(overlay.className).toContain("overflow-x-auto");
    const link = within(overlay).getByRole("link", { name });
    expect(link.parentElement?.className).toContain("whitespace-nowrap");
    expect(screen.getByText(/Santiago/, { selector: "p" }).className).toContain("bg-primary");
    fireEvent.keyDown(link, { key: "ArrowRight" });
    expect(screen.getByText(/1 de 2/)).toBe(counter);
  });
  it("mostra o crédito da foto única sem contador", () => {
    render(<OfferPhotoGallery photos={[photo(1)]} creditOnPhoto />);
    expect(screen.getByTestId("offer-photo-credit-overlay").nextElementSibling).toBeNull();
  });
  it("suaviza só a variante de capa da home", () => {
    const offer = base({ title: "Santiago", destination_photos: [photo(1)] });
    const view = render(<MemoryRouter><OfferCard offer={offer} href="/x" creditOnPhoto subtleCoverCredit /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Autor 1" }).parentElement?.className).toContain("bg-black/[0.55]");
    view.rerender(<MemoryRouter><OfferCard offer={offer} href="/x" creditOnPhoto /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Autor 1" }).parentElement?.className).toContain("bg-slate-950/70");
  });
});

it("usa ícones de 21px nos cinco serviços da home sem perder a quebra responsiva", () => {
  const offer = base({ title: "Santiago", included_services: ["Aéreo", "Hospedagem", "Traslado", "Passeio", "Seguro"].map(type => ({ type })) });
  const { container } = render(<MemoryRouter><OfferCard offer={offer} href="/ofertas/x" largeServiceIcons /></MemoryRouter>);
  const row = container.querySelector('[aria-label="Serviços inclusos"]');
  expect(row?.classList.contains("flex-wrap")).toBe(true);
  const icons = Array.from(row?.querySelectorAll("svg") ?? []);
  expect(icons).toHaveLength(5);
  expect(icons.every(icon => icon.classList.contains("size-[21px]") && icon.parentElement?.classList.contains("size-8"))).toBe(true);
});

describe("créditos do Wikimedia Commons", () => {
  const commons = (id: number): OfferDestinationPhoto => ({
    id: String(id), alt: `Vista ${id}`, author: `Fotógrafo ${id}`, license: "CC BY 4.0",
    url: `https://upload.wikimedia.org/wikipedia/commons/a/ab/vista-${id}.jpg`,
    sourceUrl: `https://commons.wikimedia.org/wiki/File:Vista-${id}.jpg`,
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  });
  it.each(["card", "galeria"])("abre uma janela com os créditos das duas fotos no %s", surface => {
    const photos = [commons(1), { ...commons(2), source: "commons" as const }];
    render(surface === "card"
      ? <MemoryRouter><OfferCard href="/ofertas/x" offer={base({ destination_photos: photos })} creditOnPhoto /></MemoryRouter>
      : <OfferPhotoGallery photos={photos} creditOnPhoto />);
    expect(screen.queryByText(/Fotógrafo 1/)).toBeNull();
    const trigger = screen.getByRole("button", { name: "Créditos das fotos" });
    expect(trigger.closest("a")).toBeNull();
    fireEvent.click(trigger);
    const dialog = within(screen.getByRole("dialog", { name: "Créditos das fotos" }));
    for (const photo of photos) {
      const row = within(dialog.getByText(photo.alt).closest("li")!);
      expect(row.getByRole("link", { name: /Wikimedia Commons/ }).getAttribute("href")).toBe(photo.sourceUrl);
      expect(row.getByRole("link", { name: photo.license }).getAttribute("href")).toBe(photo.licenseUrl);
    }
  });
});
