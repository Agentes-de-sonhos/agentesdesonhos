import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaleClosedDialog } from "@/components/crm/kanban/SaleClosedDialog";
import { getConfirmedOperation, operationsBoardFocusUrl, SALE_CLOSED_HANDOFF_MS } from "@/lib/saleClosedHandoff";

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
  it("parabeniza e direciona automaticamente depois de mostrar o aviso", () => {
    const go = vi.fn();
    render(<SaleClosedDialog open onStay={() => {}} onOpenBoard={go} />);
    expect(screen.getByRole("dialog", { name: "Parabéns pela venda!" })).toBeVisible();
    expect(screen.getByText("Vendas arquivadas")).toBeVisible();
    act(() => vi.advanceTimersByTime(SALE_CLOSED_HANDOFF_MS - 1));
    expect(go).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(go).toHaveBeenCalledOnce();
  });
  it("permite ficar no funil e cancela o redirecionamento", () => {
    const go = vi.fn();
    function Fixture() {
      const [open, setOpen] = useState(true);
      return <SaleClosedDialog open={open} onStay={() => setOpen(false)} onOpenBoard={go} />;
    }
    render(<Fixture />);
    fireEvent.click(screen.getByRole("button", { name: "Ficar no funil" }));
    act(() => vi.advanceTimersByTime(SALE_CLOSED_HANDOFF_MS + 10));
    expect(go).not.toHaveBeenCalled();
  });
});
