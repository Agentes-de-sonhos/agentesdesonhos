import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { OfferPhotoGallery } from "@/components/offers/OfferPhotoGallery";
import { OfferImagePicker } from "@/components/offers/OfferImagePicker";
import { type OfferDestinationPhoto } from "@/lib/offerDestinationPhotos";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

const cc = (id: number): OfferDestinationPhoto => ({
  id: String(id),
  url: `https://upload.wikimedia.org/wikipedia/commons/example-${id}.jpg`,
  sourceUrl: `https://commons.wikimedia.org/wiki/File:Example-${id}.jpg`,
  alt: `Santiago foto ${id}`,
  author: `Autor ${id}`,
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
});

describe("galeria pública de ofertas", () => {
  it("não tem navegação redundante quando só há capa", () => {
    render(<OfferPhotoGallery coverUrl={cc(1).url} photos={[cc(1)]} />);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByRole("img").getAttribute("alt")).toBe(cc(1).alt);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Crédito da imagem")).toBeTruthy();
  });

  it("inicia na capa escolhida, navega e não repete fotos com a mesma URL", () => {
    render(<OfferPhotoGallery coverUrl={cc(2).url} photos={[cc(1), cc(2), cc(1)]} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe(cc(2).alt);
    expect(screen.getAllByRole("button")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(screen.getByRole("img").getAttribute("alt")).toBe(cc(1).alt);
    fireEvent.click(screen.getByRole("button", { name: "Foto anterior" }));
    expect(screen.getByRole("img").getAttribute("alt")).toBe(cc(2).alt);
  });

  it("preserva uma capa manual anterior à seleção", () => {
    const url = "https://example.com/capa.jpg";
    render(<OfferPhotoGallery coverUrl={url} title="Viagem" photos={[cc(1)]} />);
    expect(screen.getByRole("img").getAttribute("src")).toBe(url);
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(screen.getByRole("img").getAttribute("alt")).toBe(cc(1).alt);
  });
});

describe("editor de fotos de ofertas", () => {
  beforeEach(() => invoke.mockReset());

  it("busca pelo destino, limita sugestões a cinco e permite trocar e remover a capa", async () => {
    invoke.mockResolvedValue({ data: { photos: [1, 2, 3, 4, 5, 6].map(cc) } });
    function Fixture() {
      const [choice, setChoice] = useState({ photos: [] as OfferDestinationPhoto[], coverUrl: "" });
      return <><output data-testid="cover">{choice.coverUrl}</output><OfferImagePicker destination=" Santiago do Chile " {...choice} onChange={setChoice} /></>;
    }
    render(<Fixture />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar fotos do destino" }));
    expect(await screen.findAllByRole("button", { name: /^Selecionar foto/ })).toHaveLength(5);
    expect(invoke).toHaveBeenCalledWith("offer-destination-photos", { body: { destination: "Santiago do Chile", sources: "stock" } });
    fireEvent.click(screen.getByRole("button", { name: "Selecionar foto 1: Santiago foto 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Selecionar foto 2: Santiago foto 2" }));
    expect(screen.getByTestId("cover").textContent).toBe(cc(1).url);
    fireEvent.click(screen.getByRole("button", { name: "Usar foto 2 como capa: Santiago foto 2" }));
    expect(screen.getByTestId("cover").textContent).toBe(cc(2).url);
    fireEvent.click(screen.getByRole("button", { name: "Remover foto 2: Santiago foto 2" }));
    expect(screen.getByTestId("cover").textContent).toBe(cc(1).url);
  });

  it("conta a capa manual no limite e libera a quinta escolha ao promover uma foto", async () => {
    const manual = "https://example.com/capa.jpg";
    invoke.mockResolvedValue({ data: { photos: [1, 2, 3, 4, 5].map(cc) } });
    function Fixture() {
      const [choice, setChoice] = useState({ photos: [cc(1), cc(2), cc(3), cc(4)], coverUrl: manual });
      return <><output data-testid="cover">{choice.coverUrl}</output><OfferImagePicker destination="Santiago" {...choice} onChange={setChoice} /></>;
    }
    render(<Fixture />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar fotos do destino" }));
    const fifth = await screen.findByRole("button", { name: "Selecionar foto 5: Santiago foto 5" });
    expect(fifth.hasAttribute("disabled")).toBe(true);
    expect(screen.getByText(/O link próprio já ocupa uma vaga/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Usar foto 1 como capa: Santiago foto 1" }));
    expect(fifth.hasAttribute("disabled")).toBe(false);
    fireEvent.click(fifth);
    expect(screen.getByText("Selecionadas (5/5)")).toBeTruthy();
  });

  it("orienta a manter uso de link próprio quando a busca indisponível falha", async () => {
    invoke.mockResolvedValue({ error: new Error("offline") });
    render(<OfferImagePicker destination="Santiago" photos={[]} coverUrl="" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar fotos do destino" }));
    expect(await screen.findByText(/use o campo de link próprio/i)).toBeTruthy();
  });
});

describe("fotos Unsplash/Pexels nas ofertas", () => {
  const un: OfferDestinationPhoto = { id: "unsplash:a", source: "unsplash", url: "https://images.unsplash.com/photo-a?ixid=x&w=1600",
    sourceUrl: "https://unsplash.com/photos/a?utm_source=agentes_de_sonhos&utm_medium=referral", alt: "Sagrada Família", author: "Ana",
    authorUrl: "https://unsplash.com/@ana?utm_source=agentes_de_sonhos&utm_medium=referral", license: "Unsplash License",
    licenseUrl: "https://unsplash.com/license?utm_source=agentes_de_sonhos&utm_medium=referral", downloadLocation: "https://api.unsplash.com/photos/a/download?ixid=x" };
  beforeEach(() => invoke.mockReset());

  it("registra o uso no Unsplash só ao selecionar, não ao listar", async () => {
    invoke.mockResolvedValue({ data: { photos: [un] } });
    const onChange = vi.fn();
    render(<OfferImagePicker destination="Barcelona" coverUrl="" photos={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar fotos do destino" }));
    const select = await screen.findByRole("button", { name: /Selecionar foto 1/ });
    expect(invoke).toHaveBeenCalledTimes(1);
    fireEvent.click(select);
    expect(invoke).toHaveBeenLastCalledWith("offer-destination-photos", { body: { action: "unsplash_download", downloadLocation: un.downloadLocation } });
    expect(onChange.mock.calls[0][0].photos[0]).toMatchObject({ source: "unsplash", author: "Ana", authorUrl: un.authorUrl });
  });

  it("credita autor e Unsplash com links na galeria pública e mantém fotos do Commons", () => {
    render(<OfferPhotoGallery coverUrl={un.url} photos={[un, cc(1)]} />);
    expect(screen.getByRole("link", { name: "Ana" }).getAttribute("href")).toContain("utm_medium=referral");
    expect(screen.getByRole("link", { name: "Unsplash" })).toBeTruthy();
    expect(screen.getByText(/Autor 1 · Wikimedia Commons/)).toBeTruthy();
  });
});
