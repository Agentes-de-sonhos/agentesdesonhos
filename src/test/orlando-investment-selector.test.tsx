import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { UsdGroupInvestments } from "@/components/whitelabel/GroupTourDetails";
import { ORLANDO_MAGICA_GROUPS as groups } from "@/lib/circuits/orlandoMagica";
import { GRUPO_JAPAO_2027 as japan } from "@/lib/circuits/grupoJapao2027";
import { circuitMoney } from "@/lib/circuits/presentation";

// Native selection exercises state/pricing in jsdom; the real Radix menu is checked in Chromium.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (value: string) => void; children: ReactNode }) => <select aria-label="Escolha sua acomodação" value={value} onChange={e => onValueChange(e.target.value)}>{children}</select>,
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));
afterEach(cleanup);
const findText = (text: string) => screen.getByText(text.replace(/\s+/g, " ").trim());
const brl = (usd: number) => circuitMoney(Math.round(usd * 5 * 1.035 * 100) / 100, "BRL");

describe("Orlando accommodation investment", () => {
  it.each(groups)("starts with adult quadruple for $slug", circuit => {
    render(<UsdGroupInvestments circuit={circuit} rate={5} date="2026-12-10" />);
    expect(screen.getByRole("combobox")).toHaveValue(circuit.priceUsd!.lines[0].label);
    expect(findText(brl(circuit.priceUsd!.lines[0].cashUsd))).toBeInTheDocument();
    expect(screen.getByRole("combobox").querySelectorAll("option")).toHaveLength(circuit.priceUsd!.lines.length);
  });
  it("changes cash, financed and USD for every published room, without changing fee or exchange", () => {
    const circuit = groups[0];
    render(<UsdGroupInvestments circuit={circuit} rate={5} date="2026-12-10" />);
    for (const line of circuit.priceUsd!.lines) {
      fireEvent.change(screen.getByRole("combobox"), { target: { value: line.label } });
      expect(findText(brl(line.cashUsd))).toBeInTheDocument();
      expect(findText(brl(line.financedUsd))).toBeInTheDocument();
      expect(findText(`Valor em dólar: ${circuitMoney(line.cashUsd, "USD")} à vista · ${circuitMoney(line.financedUsd, "USD")} parcelado`)).toBeInTheDocument();
      expect(findText(brl(140))).toBeInTheDocument();
      expect(findText(`Câmbio de 10/12/2026: US$ 1 = ${brl(1)}`)).toBeInTheDocument();
    }
  });
  it("shows original dollars when the exchange is unavailable", () => {
    render(<UsdGroupInvestments circuit={groups[0]} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "Criança · Duplo" } });
    expect(findText(circuitMoney(6414, "USD"))).toBeInTheDocument();
    expect(findText(circuitMoney(13 * 540, "USD"))).toBeInTheDocument();
  });
  it("resets to the next group's adult room on navigation", () => {
    const { rerender } = render(<UsdGroupInvestments circuit={groups[0]} rate={5} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "Criança · Duplo" } });
    rerender(<UsdGroupInvestments circuit={groups[3]} rate={5} />);
    expect(screen.getByRole("combobox")).toHaveValue("Adulto · Quádruplo");
    expect(findText(brl(6402))).toBeInTheDocument();
  });
  it("preserves Japan's direct prices without a selector", () => {
    render(<UsdGroupInvestments circuit={japan} rate={5} />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    for (const line of japan.priceUsd!.lines) expect(findText(brl(line.cashUsd))).toBeInTheDocument();
  });
});