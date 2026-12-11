import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { SmartDashboard } from "@/components/financial/SmartDashboard";
import { dashboardCashSummary, financialCutoffKey, financialMonthBounds, isValidFinancialCutoff } from "@/lib/financialClosingPeriod";
import { computeMonthIncomeSummary } from "@/lib/financialMonthSummary";
import { prepareDashboardExport } from "@/utils/financialExport";
import type { ExpenseEntry } from "@/types/financial";

const { state, updateUser, entries, sales, products } = vi.hoisted(() => ({
  state: { user: { id: "ricardo-test", user_metadata: {} } as { id: string; user_metadata: Record<string, unknown> } },
  updateUser: vi.fn(),
  entries: [
    { id: "nov-sale", status: "received", amount: 550, entry_date: "2026-11-29", received_date: "2026-12-08" },
    { id: "partial", status: "partial", amount: 1000, received_amount: 400, received_date: "2026-12-05", expected_date: "2026-12-23" },
    { id: "on-cut", status: "pending", amount: 85, expected_date: "2026-12-20" },
    { id: "january", status: "pending", amount: 200, entry_date: "2026-12-29", expected_date: "2027-01-01" },
    { id: "old", status: "pending", amount: 90, expected_date: "2026-11-15" },
    { id: "cancelled", status: "cancelled", amount: 999, received_date: "2026-12-08", expected_date: "2026-12-20" },
  ],
  sales: [{ id: "late-sale", sale_date: "2026-12-29", sale_amount: 2200 }],
  products: [{ sale_id: "late-sale", sale_price: 2200, commission_type: "fixed", commission_value: 200 }],
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => state }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { updateUser } } }));
vi.mock("@/hooks/useFinancial", () => ({ useFinancial: () => ({ sales, saleProducts: products, expenseEntries: [], incomeEntries: entries }) }));
vi.mock("@/hooks/useFinancialExport", async () => {
  const { useState } = await import("react");
  return { useFinancialExport: () => {
    const [showExport, setShowExport] = useState(false);
    return { showExport, setShowExport, agencyName: "Demonstração" };
  }};
});

const decemberKey = financialCutoffKey(12, 2026);
const period = (month = 12, year = 2026) => <MemoryRouter><SmartDashboard viewMonth={month} viewYear={year} /></MemoryRouter>;
const sampleExpense = (entry_date: string, id: string, amount: number, recurring = false) => ({
  entry_date, id, amount, expense_type: recurring ? "fixed" : "variable", is_recurring: recurring,
} as ExpenseEntry);

beforeEach(() => {
  state.user = { id: "ricardo-test", user_metadata: {} };
  updateUser.mockReset().mockImplementation(async ({ data }) => {
    Object.assign(state.user.user_metadata, data);
    return { error: null };
  });
});
afterEach(cleanup);

describe("data de corte da Visão Geral", () => {
  it("mantém comissões no recebimento real ou na previsão e inclui o dia de corte", () => {
    const expenses = [sampleExpense("2026-10-12", "recurring", 100, true), sampleExpense("2026-12-21", "after", 1000)];
    const cash = dashboardCashSummary(entries, expenses, "2026-12-01", "2026-12-20", "2026-12-11");
    expect(cash).toMatchObject({ received: 950, pending: 85, overdue: 90, totalExpenses: 100, actualResult: 850, forecastResult: 935 });
    const january = dashboardCashSummary(entries, [], "2027-01-01", "2027-01-31", "2026-12-11");
    expect(january).toMatchObject({ received: 0, pending: 200, totalExpenses: 0, forecastResult: 200 });
    expect(computeMonthIncomeSummary(entries, 12, 2026, "2026-12-11")).toMatchObject({ received: 950, pending: 685, overdue: 90 });
  });

  it("usa o saldo restante sem duplicar a parcela já recebida", () => {
    expect(dashboardCashSummary(entries, [], "2026-12-01", "2026-12-31", "2026-12-11"))
      .toMatchObject({ received: 950, pending: 685, actualResult: 950, forecastResult: 1635 });
  });

  it("mantém os limites civis e valida o mês e o dia", () => {
    const feb = financialMonthBounds(2, 2028);
    expect(feb).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(isValidFinancialCutoff("2028-02-29", feb.start, feb.end)).toBe(true);
    for (const bad of ["2028-02-30", "2028-02-00", "2028-03-01", "2028-02-2", null]) {
      expect(isValidFinancialCutoff(bad, feb.start, feb.end)).toBe(false);
    }
  });

  it("exporta os mesmos valores do caixa sem somar despesas do dia seguinte", () => {
    const result = prepareDashboardExport(sales, entries, [
      sampleExpense("2026-12-20", "yes", 50),
      sampleExpense("2026-12-21", "no", 990),
    ], products, { start: new Date(2026, 11, 1), end: new Date(2026, 11, 20, 23, 59, 59) }, "2026-12-11", financialMonthBounds(12, 2026));
    expect(result.rows.find(r => r.metric === "Resultado previsto")?.value).toMatch(/985,00/);
    expect(result.rows.find(r => r.metric === "Total de despesas")?.value).toMatch(/50,00/);
    expect(result.rows.find(r => r.metric === "Total vendido")?.value).toMatch(/2\.200,00/);
  });

  it("salva só a preferência do mês, mantém a venda de dia 29 e permite voltar ao mês inteiro", async () => {
    const ui = render(period());
    fireEvent.click(screen.getByRole("button", { name: "Personalizar período" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText(/Consultar de/), { target: { value: "2026-12-20" } });
    fireEvent.click(dialog.getByRole("button", { name: "Salvar período" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(updateUser).toHaveBeenCalledWith({ data: { [decemberKey]: "2026-12-20" } });
    ui.rerender(period());
    expect(screen.getByText("01/12/2026 a 20/12/2026")).toBeInTheDocument();
    expect(screen.getAllByText(/2\.200,00/).length).toBeGreaterThan(0);
    ui.rerender(period(1, 2027));
    expect(screen.getByText("01/01/2027 a 31/01/2027")).toBeInTheDocument();
    ui.rerender(period());
    fireEvent.click(screen.getByRole("button", { name: "Até 20/12" }));
    fireEvent.click(screen.getByRole("button", { name: "Usar mês inteiro" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(updateUser).toHaveBeenLastCalledWith({ data: { [decemberKey]: null } });
    ui.rerender(period());
    expect(screen.getByText("01/12/2026 a 31/12/2026")).toBeInTheDocument();
  });

  it("não aplica nem fecha o formulário quando não consegue salvar", async () => {
    updateUser.mockResolvedValue({ error: new Error("offline") });
    render(period());
    fireEvent.click(screen.getByRole("button", { name: "Personalizar período" }));
    fireEvent.change(screen.getByLabelText(/Consultar de/), { target: { value: "2026-12-20" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar período" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar");
    expect(state.user.user_metadata[decemberKey]).toBeUndefined();
  });
});
