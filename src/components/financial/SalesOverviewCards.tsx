import { ShoppingBag, DollarSign, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SalesPeriodMetrics } from "@/lib/salesPeriodMetrics";

const fmt = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function SalesOverviewCards({ count, totalSold, averageTicket, averageCommissionPercent }: SalesPeriodMetrics) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <ShoppingBag className="h-3.5 w-3.5" /> Vendas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xl font-bold">{count}</div>
          <p className="text-xs text-muted-foreground">no período</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5" /> Total vendido
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xl font-bold">{fmt(totalSold)}</div>
          <p className="text-xs text-muted-foreground">valor bruto</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <ArrowUpCircle className="h-3.5 w-3.5" /> Ticket médio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xl font-bold">{fmt(averageTicket)}</div>
          <p className="text-xs text-muted-foreground">por venda</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <ArrowDownCircle className="h-3.5 w-3.5" /> Comissão média
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-xl font-bold">{averageCommissionPercent !== null ? `${averageCommissionPercent.toFixed(1)}%` : "—"}</div>
          <p className="text-xs text-muted-foreground">média do período</p>
        </CardContent>
      </Card>
    </div>
  );
}
