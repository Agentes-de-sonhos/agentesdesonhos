import { describe, expect, it } from "vitest";
import { summarizeSalesPeriod } from "@/lib/salesPeriodMetrics";

describe("Indicadores compartilhados de vendas", () => {
  it("uses the sale month, counts each sale once and keeps the existing commission calculation", () => {
    const sales = [
      { id: "one", sale_date: "2026-12-01", sale_amount: 800 },
      { id: "two", sale_date: "2026-12-31", sale_amount: 200 },
      { id: "next", sale_date: "2027-01-01", sale_amount: 900 },
    ];
    const products = [
      { sale_id: "one", sale_price: 800, non_commissionable_taxes: 100, commission_type: "percentage", commission_value: 10 },
      { sale_id: "two", sale_price: 200, commission_type: "fixed", commission_value: 30 },
      { sale_id: "next", sale_price: 900, commission_type: "percentage", commission_value: 10 },
    ];
    expect(summarizeSalesPeriod(sales, products, 12, 2026)).toEqual({
      count: 2, totalSold: 1000, totalCommission: 100, averageTicket: 500, averageCommissionPercent: 10,
    });
  });
  it("shows zero for an empty month without dividing by zero", () => {
    expect(summarizeSalesPeriod([], [], 12, 2026)).toEqual({
      count: 0, totalSold: 0, totalCommission: 0, averageTicket: 0, averageCommissionPercent: null,
    });
  });
});
