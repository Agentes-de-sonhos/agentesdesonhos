import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaleClosedDialog } from "@/components/crm/kanban/SaleClosedDialog";
import { getConfirmedOperation, operationsBoardFocusUrl, visibleArchivedSaleIds } from "@/lib/saleClosedHandoff";

const c = { id: "opp", stage: "closed", stage_entered_at: "2026-12-15T03:00:00Z",
  linked_ops: [{ id: "op-new", created_at: "2026-12-15T03:00:01Z" }] };

describe("venda fechada: da oportunidade ao quadro de Operações", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  it("só confirma uma operação real em fechamento persistido", () => {
    expect(getConfirmedOperation(c)).toBe("op-new");
    expect(getConfirmedOperation(c, "wrong")).toBeNull();
    expect(getConfirmedOperation({ ...c, stage: "follow_up" })).toBeNull();
    expect(getConfirmedOperation({ ...c, linked_ops: [] })).toBeNull();
  });
  it("monta rota de destaque, sem abrir ficha e sem nova operação", () => {
    const url = operationsBoardFocusUrl("/gestao-clientes/operacoes?operation=old&new=1&tab=ops", "op-new");
    const parsed = new URL(url, "https://example.org");
    expect(parsed.pathname).toBe("/gestao-clientes/operacoes");
    expect(parsed.searchParams.get("highlightOperation")).toBe("op-new");
    expect(parsed.searchParams.has("operation")).toBe(false);
    expect(parsed.searchParams.has("new")).toBe(false);
    expect(parsed.searchParams.get("tab")).toBe("ops");
  });
  it("não fecha nem navega por tempo decorrido", () => {
    const go = vi.fn();
    render(<SaleClosedDialog open destination="Foz do Iguaçu" onDismiss={go} />);
    expect(screen.getByRole("dialog", { name: "Parabéns pela venda!" })).toBeVisible();
    expect(screen.getByText("Foz do Iguaçu")).toBeVisible();
    act(() => vi.advanceTimersByTime(60_000));
    expect(go).not.toHaveBeenCalled();
    expect(screen.getByText("Vendas arquivadas")).toBeVisible();
  });
  it.each(["Fechar aviso e ir para Operações", "Ir para Operações"])(
    "continua apenas por ação explícita: %s", (name) => {
      const go = vi.fn();
      render(<SaleClosedDialog open onDismiss={go} />);
      fireEvent.click(screen.getByRole("button", { name }));
      expect(go).toHaveBeenCalledOnce();
    },
  );
  it("não arquiva o cartão retido; libera ao fechar e não inventa vínculos", () => {
    const other = { ...c, id: "other" };
    const unconfirmed = { ...c, id: "unconfirmed", linked_ops: [] };
    expect([...visibleArchivedSaleIds([c, other, unconfirmed], c.id)]).toEqual(["other"]);
    expect([...visibleArchivedSaleIds([c, other, unconfirmed], null)]).toEqual(["opp", "other"]);
  });
});
