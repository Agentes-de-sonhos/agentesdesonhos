import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));
import { paymentToQuoteFields, validatePayment, describePayment, validateDraft } from "@/lib/quoteAiProposal";
import { pickSafeHotel } from "@/lib/quoteAiMedia";

describe("Criar com IA — pagamento", () => {
  it("10x sem juros vira parcelado sem entrada", () => {
    const p = validatePayment({ installments_count: 10, interest_free: true, terms_text: "10x sem juros no cartão" });
    expect(paymentToQuoteFields(p)).toEqual({ payment_display_mode: "installments", installments_count: 10, payment_terms: "10x sem juros no cartão" });
    expect(describePayment(p)).toBe("10x · sem juros");
  });
  it("entrada de 30% + 9x vira parcelado com entrada", () => {
    const f = paymentToQuoteFields(validatePayment({ installments_count: 9, has_entry: true, entry_percent: 30 }));
    expect(f).toMatchObject({ payment_display_mode: "installments_with_entry", installments_count: 9, entry_percentage: 30 });
  });
  it("só desconto à vista vira pagamento à vista com desconto", () => {
    expect(paymentToQuoteFields(validatePayment({ full_payment_discount_percent: 5 }))).toEqual({ payment_display_mode: "full_payment", full_payment_discount_percent: 5 });
  });
  it("sem condição no material não altera o orçamento", () => {
    expect(paymentToQuoteFields(validatePayment(null))).toBeNull();
    expect(paymentToQuoteFields(validatePayment({ installments_count: 500 }))).toBeNull();
    expect(validateDraft({ items: [] }).payment).toBeNull();
  });
});

describe("Criar com IA — hotel automático", () => {
  const hotels = [{ place_id: "p1", name: "Summerville Resort", secondary: "Porto de Galinhas, Ipojuca - PE, Brasil", is_hotel: true }];
  it("aceita hotel com nome e cidade corretos", () => {
    expect(pickSafeHotel("Summerville Resort", "Ipojuca", hotels)?.place_id).toBe("p1");
  });
  it("recusa sem cidade ou com cidade diferente", () => {
    expect(pickSafeHotel("Summerville Resort", "", hotels)).toBeNull();
    expect(pickSafeHotel("Summerville Resort", "Maceió", hotels)).toBeNull();
  });
});
