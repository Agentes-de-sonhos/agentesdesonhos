import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OfferEditorDialog } from "@/components/offers/OfferEditorDialog";
import { offerPricing } from "@/lib/offers";
import type { OfferRow } from "@/hooks/useOffers";

const { save, invoke } = vi.hoisted(() => ({ save: vi.fn(), invoke: vi.fn() }));
vi.mock("@/hooks/useOffers", () => ({ useOffers: () => ({ save: { mutateAsync: save }, restore: { mutateAsync: vi.fn() } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

const photo = { id: "1", url: "https://upload.wikimedia.org/wikipedia/commons/a/00/santiago.jpg", sourceUrl: "https://commons.wikimedia.org/wiki/File:Santiago.jpg", alt: "Vista de Santiago", author: "Fotógrafa", license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/" };

describe("salvar oferta com fotos e preço no editor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    save.mockResolvedValue("offer");
    invoke.mockResolvedValue({ data: { photos: [photo] } });
  });
  it("usa o destino da oferta, persiste a capa e mostra 10× de R$496 sem alterar o preço base", async () => {
    const offer = { id: "1", title: "Réveillon Santiago", origin: "manual", destination: "Santiago do Chile",
      display_channels: ["ofertas"], category: "Pacotes", currency: "BRL", price_mode: "fixed", price_from: 4960,
      max_installments: 10, price_note: "Por pessoa em apartamento duplo" } as OfferRow;
    render(<OfferEditorDialog open onOpenChange={vi.fn()} mode="edit" offer={offer} />);
    fireEvent.click(screen.getByRole("button", { name: "Buscar fotos do destino" }));
    fireEvent.click(await screen.findByRole("button", { name: /Selecionar foto 1/ }));
    fireEvent.change(screen.getByLabelText("Preço"), { target: { value: "4.960,00" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /também é o valor à vista/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Calcular parcelas iguais/ }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(invoke).toHaveBeenCalledWith("offer-destination-photos", { body: { destination: "Santiago do Chile", sources: "stock" } });
    const saved = save.mock.calls[0][0].values;
    expect(saved).toMatchObject({ destination_photos: [photo], cover_url: photo.url, installments_use_cash_price: true, price_is_cash: true });
    expect(saved.price_from).toBeUndefined();
    expect(offerPricing({ ...offer, ...saved }).headline).toMatch(/10× de R\$\s*496,00/);
  });
});
