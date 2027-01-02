import type { Opportunity } from "@/types/crm";

export interface OpportunityQuoteValue {
  id: string; opportunity_id: string | null; total_amount: number | null;
  currency: string | null; created_at: string;
}
/** Latest linked quote is a reference only, never a write into opportunities or finance. */
export function withOpportunityQuoteValue(opportunity: Opportunity, quotes: OpportunityQuoteValue[]): Opportunity {
  const quote = quotes.filter((q) => q.opportunity_id === opportunity.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))[0];
  if (!quote) return opportunity;
  return { ...opportunity, manual_estimated_value: opportunity.estimated_value,
    estimated_value: Number(quote.total_amount) || 0, linked_quote_id: quote.id,
    site_offer_currency: quote.currency || "BRL" };
}
