import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FlightCard } from "@/components/whitelabel/flight/ImmFlightSpotlight";
import type { FlightSpotlightRow } from "@/lib/immFlightSpotlight";

const base = { id: "example", market: "nacional", destination: "Recife", origin: "São Paulo", airport: "GRU", destinationAirport: "REC", out: "2027-02-05", back: "2027-02-09", image: "", priceBrl: 1290 } as FlightSpotlightRow;
describe("parcelas nos bloqueios da home", () => {
  it("destaca 10x e mantém o total com taxas", () => {
    render(<FlightCard row={base} full={false} onRequest={vi.fn()} />);
    expect(screen.getByText(/10x de R\$\s*129,00/)).toBeVisible();
    expect(screen.getByText(/Total:\s*R\$\s*1\.290,00 por pessoa, com taxas/)).toBeVisible();
    expect(screen.queryByText(/Consulte pagamento/)).not.toBeInTheDocument();
  });
  it("não fabrica parcelas se não houver preço", () => {
    render(<FlightCard row={{ ...base, priceBrl: undefined }} full={false} onRequest={vi.fn()} />);
    expect(screen.getByText("Aéreo sob consulta")).toBeVisible();
    expect(screen.queryByText(/10x de/)).not.toBeInTheDocument();
  });
  it("não muda o valor principal nos resultados completos", () => {
    render(<FlightCard row={base} full onRequest={vi.fn()} />);
    expect(screen.getByText(/R\$\s*1\.290,00/)).toBeVisible();
    expect(screen.queryByText(/10x de/)).not.toBeInTheDocument();
  });
});
