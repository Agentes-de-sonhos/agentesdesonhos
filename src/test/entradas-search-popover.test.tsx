import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EntradasManager } from "@/components/financial/EntradasManager";

const makeSale = (id: string, client_name: string) => ({ id, client_name, sale_date: "2026-12-08" });
const sales = [makeSale("s1", "Cliente Aurora"), makeSale("s2", "Cliente Horizonte")];
const saleProducts = sales.map(({ id: sale_id }, n) => ({
  id: "p" + n, sale_id, description: n ? "Passeio Histórico" : "Traslado Executivo",
  supplier_name: n ? "Operadora B" : "Operadora Delta", commission_type: "fixed",
  commission_value: 50, expected_date: "2026-12-22", requires_invoice: n === 0,
}));
vi.mock("@/hooks/useFinancial", () => ({
  useFinancial: () => ({ incomeEntries: [], saleProducts, sales }),
}));
vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ can: () => true }),
}));
vi.mock("@/hooks/useFinancialExport", () => ({
  useFinancialExport: () => ({ showExport: false, setShowExport: vi.fn(), agencyName: "" }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

afterEach(cleanup);
function show(path = "/financeiro?tab=entradas") {
  render(<MemoryRouter initialEntries={[path]}>
    <QueryClientProvider client={new QueryClient()}>
      <EntradasManager viewMonth={12} viewYear={2026} />
    </QueryClientProvider>
  </MemoryRouter>);
  return userEvent.setup();
}

describe("Busca recolhida em Entradas", () => {
  it.each(["Cliente Aurora", "Operadora Delta", "Traslado Executivo"])("filtra por %s", async (term) => {
    const user = show();
    const tools = screen.getByRole("group", { name: "Filtros e ações de entradas" });
    const trigger = within(tools).getByRole("button", { name: "Buscar entradas" });
    expect(screen.queryByRole("textbox", { name: "Buscar entradas" })).not.toBeInTheDocument();
    await user.click(trigger);
    const search = await screen.findByRole("textbox", { name: "Buscar entradas" });
    expect(search).toHaveFocus();
    await user.type(search, term);
    expect(screen.getByText("Cliente Aurora")).toBeInTheDocument();
    expect(screen.queryByText("Cliente Horizonte")).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("textbox", { name: "Buscar entradas" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAccessibleName("Buscar entradas (busca ativa)");
    expect(screen.queryByText("Cliente Horizonte")).not.toBeInTheDocument();
    await user.click(trigger);
    expect(screen.getByRole("textbox", { name: "Buscar entradas" })).toHaveValue(term);
    await user.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(screen.getByRole("textbox", { name: "Buscar entradas" })).toHaveFocus();
    expect(screen.getByText("Cliente Horizonte")).toBeInTheDocument();
  });

  it("mantém a busca do link, os filtros e as ações existentes", async () => {
    const user = show("/financeiro?tab=entradas&busca=Delta&nf=pending&meses=todos");
    const tools = screen.getByRole("group", { name: "Filtros e ações de entradas" });
    expect(tools).not.toHaveClass("overflow-x-auto");
    expect(within(tools).getByRole("button", { name: "Todos os meses" })).toHaveAttribute("aria-pressed", "true");
    expect(within(tools).getByRole("button", { name: "Pendentes de NF" })).toHaveAttribute("aria-pressed", "true");
    expect(within(tools).getByRole("button", { name: "Nova Entrada" })).toBeEnabled();
    expect(within(tools).getByRole("button", { name: "Mais ações de entradas" })).toBeEnabled();
    await user.click(within(tools).getByRole("button", { name: "Buscar entradas (busca ativa)" }));
    expect(screen.getByRole("textbox", { name: "Buscar entradas" })).toHaveValue("Delta");
    await user.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(screen.queryByText("Cliente Horizonte")).not.toBeInTheDocument();
  });
});
