import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OfferPublicPrice } from "@/components/offers/OfferPublicPrice";
import { offerPricing, type PublicOffer } from "@/lib/offers";

const offer = (extra: Partial<PublicOffer> = {}): PublicOffer => ({
  status: "published", slug: "santiago", price_mode: "fixed", price_from: 4960, currency: "BRL",
  price_note: "Por pessoa em apto duplo", ...extra,
});

describe("preço público das ofertas", () => {
  it.each(["card", "detail"] as const)("mostra a condição confirmada de Santiago em %s", (size) => {
    render(<OfferPublicPrice offer={offer({ max_installments: 10, installments_use_cash_price: true })} size={size} />);
    expect(screen.getByText("A partir de")).toBeTruthy();
    expect(screen.getByText(/10× de R\$\s*496,00/)).toBeTruthy();
    expect(screen.getByText(/À vista: R\$\s*4\.960,00/)).toBeTruthy();
    expect(screen.getByText("por pessoa em acomodação dupla")).toBeTruthy();
  });

  it("usa o valor independente em 12 parcelas, sem presumir pagamento à vista", () => {
    const explicit = offerPricing(offer({ max_installments: 12, installment_amount: 500 }));
    expect(explicit.headline).toMatch(/12× de R\$\s*500,00/);
    expect(explicit.cashLine).toMatch(/^Valor informado:/);
    const confirmed = offerPricing(offer({ max_installments: 12, installment_amount: 500, price_is_cash: true }));
    expect(confirmed.cashLine).toMatch(/^À vista:/);
    expect(offerPricing(offer({
      max_installments: 12, installment_amount: 500, payment_conditions: "R$ 4.900 à vista após desconto",
    })).cashLine).toMatch(/^Valor informado:/);
  });

  it("lê condições escritas importadas anteriormente, sem recalcular o parcelado", () => {
    const old = offerPricing(offer({ payment_conditions: "R$ 4.960 à vista ou 10x de R$ 496,00." }));
    expect(old.headline).toMatch(/10× de R\$\s*496,00/);
    expect(old.cashLine).toMatch(/^À vista:/);
  });

  it("não calcula parcelas quando só o limite está informado", () => {
    const noTerms = offerPricing(offer({ max_installments: 10 }));
    expect(noTerms.headline).toMatch(/R\$\s*4\.960,00/);
    expect(noTerms.cashLine).toBeNull();
    expect(noTerms.installmentsLabel).toBe("Parcelamento em até 10×");
  });

  it("não omite entrada nem arredonda parcelas calculadas sem divisão exata", () => {
    expect(offerPricing(offer({
      max_installments: 10, installment_amount: 496, payment_conditions: "Entrada de R$ 100 e 10x de R$ 496",
    })).cashLine).toBeNull();
    expect(offerPricing(offer({
      price_from: 4960.01, max_installments: 10, installments_use_cash_price: true,
    })).cashLine).toBeNull();
  });

  it("não infere acomodação dupla e não divide valor explicitamente por pessoa", () => {
    const grouped = offerPricing(offer({ base_pax: 2, price_note: null }));
    expect(grouped.basis).toBe("por pessoa");
    expect(grouped.headline).toMatch(/R\$\s*2\.480,00/);
    expect(offerPricing(offer({ base_pax: 2 })).headline).toMatch(/R\$\s*4\.960,00/);
  });

  it("preserva a solicitação de cotação sem revelar preço quando for sob consulta", () => {
    render(<OfferPublicPrice offer={offer({ price_mode: "on_request", max_installments: 10 })} />);
    expect(screen.getByText("Solicite uma cotação")).toBeTruthy();
    expect(screen.queryByText("A partir de")).toBeNull();
  });
});
