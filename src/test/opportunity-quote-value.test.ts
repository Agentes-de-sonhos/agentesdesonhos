import { describe, it, expect } from "vitest";
import { withOpportunityQuoteValue } from "@/lib/opportunityQuoteValue";
import type { Opportunity } from "@/types/crm";
const opportunity = { id: "o1", estimated_value: 500 } as Opportunity;
describe("Valor da oportunidade", () => {
  it("mantém o valor manual quando não há orçamento", () => {
    expect(withOpportunityQuoteValue(opportunity, []).estimated_value).toBe(500);
  });
  it("usa o orçamento vinculado mais recente, sem somar ou alterar valor manual", () => {
    const result = withOpportunityQuoteValue(opportunity, [
      { id: "q1", opportunity_id: "o1", total_amount: 10000, currency: "BRL", created_at: "2027-01-01" },
      { id: "q2", opportunity_id: "o1", total_amount: 20000, currency: "USD", created_at: "2027-01-02" },
      { id: "q3", opportunity_id: "o2", total_amount: 90000, currency: "BRL", created_at: "2027-01-03" },
    ]);
    expect(result.estimated_value).toBe(20000);
    expect(result.manual_estimated_value).toBe(500);
    expect(result.linked_quote_id).toBe("q2");
    expect(result.site_offer_currency).toBe("USD");
    expect(opportunity.estimated_value).toBe(500);
  });
  it("zero no orçamento não vira o valor manual anterior", () => {
    expect(withOpportunityQuoteValue(opportunity, [{ id: "q1", opportunity_id: "o1", total_amount: 0, currency: "BRL", created_at: "2027-01-01" }]).estimated_value).toBe(0);
  });
});
