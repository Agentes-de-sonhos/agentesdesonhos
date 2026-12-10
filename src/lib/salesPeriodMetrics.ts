type PeriodSale = { id: string; sale_date: string; sale_amount: number };
type CommissionProduct = {
  sale_price: number;
  commission_type: string;
  commission_value: number;
  non_commissionable_taxes?: number | null;
};

export type SalesPeriodMetrics = {
  count: number;
  totalSold: number;
  totalCommission: number;
  averageTicket: number;
  averageCommissionPercent: number | null;
};

export function saleProductCommission(product: CommissionProduct) {
  const base = Number(product.sale_price) - (Number(product.non_commissionable_taxes) || 0);
  return product.commission_type === "percentage"
    ? base * Number(product.commission_value) / 100
    : Number(product.commission_value);
}

export function summarizeSalesPeriod(
  sales: readonly PeriodSale[],
  products: readonly (CommissionProduct & { sale_id: string })[],
  month?: number,
  year?: number,
): SalesPeriodMetrics {
  const start = month && year ? `${year}-${String(month).padStart(2, "0")}-01` : null;
  const end = month && year
    ? month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`
    : null;
  const periodSales = start && end ? sales.filter(sale => sale.sale_date >= start && sale.sale_date < end) : sales;
  const ids = new Set(periodSales.map(sale => sale.id));
  const count = periodSales.length;
  const totalSold = periodSales.reduce((sum, sale) => sum + Number(sale.sale_amount), 0);
  const totalCommission = products.reduce((sum, product) => ids.has(product.sale_id) ? sum + saleProductCommission(product) : sum, 0);
  return {
    count, totalSold, totalCommission,
    averageTicket: count ? totalSold / count : 0,
    averageCommissionPercent: totalSold > 0 ? (totalCommission / totalSold) * 100 : null,
  };
}

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");

export function saleMatchesClient(clientName: string, query: string) {
  const name = fold(clientName || "");
  return fold(query).trim().split(/\s+/).every(part => name.includes(part));
}
