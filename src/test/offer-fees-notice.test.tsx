import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { OfferPublicPrice } from "@/components/offers/OfferPublicPrice";
import type { PublicOffer } from "@/lib/offers";

afterEach(cleanup);
const offer = (price_note: string) => ({
  slug: "x", title: "x", status: "published", price_mode: "fixed", price_from: 9790, currency: "BRL",
  max_installments: 10, installment_amount: 979, installments_use_cash_price: true, price_is_cash: true, price_note,
}) as unknown as PublicOffer;
const dubai = "Por pessoa em apartamento duplo. Não inclui taxas de embarque e impostos — consulte as taxas e o valor final.";
const notice = "+ taxas de embarque e impostos (consulte)";

describe("aviso de taxas junto do preço no cartão", () => {
  it("mostra 10× de R$ 979,00 com o aviso de taxas quando a agência opta", () => {
    render(<OfferPublicPrice offer={offer(dubai)} feesNotice />);
    expect(screen.getByText(/10× de R\$\s979,00/)).toBeInTheDocument();
    expect(screen.getByText(/À vista: R\$\s9\.790,00/)).toBeInTheDocument();
    expect(screen.getByText(notice)).toBeInTheDocument();
  });
  it("não mostra o aviso sem a opção da agência nem para outras notas de preço", () => {
    render(<OfferPublicPrice offer={offer(dubai)} />);
    render(<OfferPublicPrice offer={offer("Por pessoa. Taxas de embarque não incluídas.")} feesNotice />);
    expect(screen.queryByText(notice)).toBeNull();
  });
});
