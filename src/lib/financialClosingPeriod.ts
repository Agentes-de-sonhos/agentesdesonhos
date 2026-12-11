import { projectExpensesInRange } from "@/utils/expenseRecurrence";
import type { ExpenseEntry } from "@/types/financial";
import { computeRangeIncomeSummary } from "./financialMonthSummary";

export const localFinancialDate = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");

export function financialMonthBounds(month: number, year: number) {
  return {
    start: localFinancialDate(new Date(year, month - 1, 1)),
    end: localFinancialDate(new Date(year, month, 0)),
  };
}

/** Per-authenticated-user UI preference, never used as authorization or as a ledger entry. */
export function financialCutoffKey(month: number, year: number) {
  return `finance_overview_cutoff_${year}_${String(month).padStart(2, "0")}`;
}

export function isValidFinancialCutoff(value: unknown, start: string, end: string): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= start && value <= end;
}

export const financialDateLabel = (day: string) => day.split("-").reverse().join("/");

export function dashboardCashSummary(
  incomeEntries: readonly unknown[], expenseEntries: ExpenseEntry[], start: string, end: string, today: string,
) {
  const income = computeRangeIncomeSummary([...incomeEntries], start, end, today);
  const expenses = projectExpensesInRange(expenseEntries, start, end);
  const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  return {
    ...income,
    totalExpenses,
    expenseCount: expenses.length,
    actualResult: income.received - totalExpenses,
    forecastResult: income.received + income.pending - totalExpenses,
  };
}
