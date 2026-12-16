import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { getQuotePriceBasis, getEffectiveQuoteTotal, isPerPersonPricing } from "@/lib/quotePricing";
import { PublicInvestmentSummary } from "@/components/quote/PublicInvestmentSummary";
import { QuoteTotalAmountCard } from "@/components/quote/QuoteTotalAmountCard";

const baseQuote = {
  id: "q1",
  adults_count: 2,
  children_count: 0,
  currency: "BRL",
  pricing_mode: "package",
  package_total_amount: 13860,
  total_amount: 13860,
  investment_summary_layout: "consolidated",
  services: [],
};

const payment = {
  mode: "installments_with_entry" as const,
  installments: 9,
  entryPercentage: 30,
  fullPaymentDiscountPercent: 0,
  methodLabel: null,
};

function renderSummary(quote: any) {
  return render(
    <PublicInvestmentSummary
      quote={quote}
      services={[]}
      displayMode="both"
      groupingMode="grouped"
      globalPayment={payment}
      useServicePayment={false}
      paymentTerms={null}
    />,
  );
}

describe("valor do orçamento: total da viagem ou por pessoa", () => {
  it("orçamentos sem escolha continuam como total da viagem", () => {
    expect(getQuotePriceBasis({})).toBe("total");
    expect(getQuotePriceBasis({ price_basis: "qualquer" })).toBe("total");
    expect(isPerPersonPricing({ price_basis: "per_person" })).toBe(true);
  });

  it("marcar por pessoa não multiplica nem divide o valor informado", () => {
    expect(getEffectiveQuoteTotal({ ...baseQuote, price_basis: "per_person" })).toBe(13860);
    expect(getEffectiveQuoteTotal({ ...baseQuote, price_basis: "total" })).toBe(13860);
  });

  it("cliente vê o valor como total quando o agente não marcou por pessoa", () => {
    renderSummary({ ...baseQuote, price_basis: "total" });
    expect(screen.getByText("Valor total do pacote")).toBeInTheDocument();
    expect(screen.queryByText(/por pessoa/i)).toBeNull();
  });

  it("cliente vê o mesmo valor identificado como por pessoa", () => {
    renderSummary({ ...baseQuote, price_basis: "per_person" });
    expect(screen.getByText("Valor do pacote por pessoa")).toBeInTheDocument();
    expect(screen.getByText("Forma de pagamento por pessoa")).toBeInTheDocument();
    expect(screen.queryByText("Valor total do pacote")).toBeNull();
    expect(screen.getAllByText(/13\.860,00/).length).toBeGreaterThan(0);
  });

  it("editor grava a escolha por pessoa e volta ao total", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <QuoteTotalAmountCard quote={{ ...baseQuote, price_basis: "total" }} onSavePricing={vi.fn()} onSavePriceBasis={save} />,
    );
    expect(screen.getByRole("radio", { name: "Total da viagem" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Por pessoa" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith("per_person"));

    rerender(
      <QuoteTotalAmountCard quote={{ ...baseQuote, price_basis: "per_person" }} onSavePricing={vi.fn()} onSavePriceBasis={save} />,
    );
    expect(screen.getByRole("radio", { name: "Por pessoa" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Total da viagem" }));
    await waitFor(() => expect(save).toHaveBeenLastCalledWith("total"));
  });
});
