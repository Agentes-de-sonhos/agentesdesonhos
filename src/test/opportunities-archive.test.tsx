import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArchivedSalesColumn } from "@/components/crm/kanban/ArchivedSalesColumn";
import type { ArchivedOpportunityRow } from "@/hooks/useOpportunityArchive";
import { archiveSearchValue, archivedOpportunityIds, firstArchiveOperation, opportunityArchiveReadyAt } from "@/lib/opportunityArchive";

const t = "2026-12-15T01:00:00.000Z";
const end = Date.parse(t);
const row = {
  id: "o1", stage: "closed", stage_entered_at: t, destination: "Foz",
  client: { name: "Cliente teste" },
  linked_ops: [{ id: "op1", created_at: "2026-12-15T01:00:01.000Z" }],
} as ArchivedOpportunityRow;

afterEach(cleanup);
describe("Vendas arquivadas", () => {
  it("waits three seconds after a confirmed closure and real operation", () => {
    expect(opportunityArchiveReadyAt(row)).toBe(end + 4000);
    expect(archivedOpportunityIds([row], end + 3999).size).toBe(0);
    expect(archivedOpportunityIds([row], end + 4000)).toEqual(new Set(["o1"]));
  });

  it("keeps closed cards without an operation or persisted time in Fechado", () => {
    expect(opportunityArchiveReadyAt({ ...row, linked_ops: [] })).toBeNull();
    expect(opportunityArchiveReadyAt({ ...row, stage_entered_at: null })).toBeNull();
    expect(opportunityArchiveReadyAt({ ...row, stage_entered_at: "not a date" })).toBeNull();
  });

  it("opens the first actual operation if imported historical data has duplicates", () => {
    expect(firstArchiveOperation({ ...row, linked_ops: [
      { id: "invalid", created_at: null },
      { id: "op2", created_at: "2026-12-15T01:00:03.000Z" },
      row.linked_ops![0],
    ] })?.id).toBe("op1");
  });

  it("renders a collapsed archive without cards; expansion gives record and operation links", () => {
    const onOpen = vi.fn(), onToggle = vi.fn(), onMore = vi.fn();
    const props = { onOpen, onToggle, rows: [row], isLoading: false, hasError: false,
      hasNext: true, isLoadingMore: false, onMore, onRetry: vi.fn(),
      operationUrl: (id: string) => `/gestao-clientes?tab=operacoes&operation=${id}` };
    const view = render(<MemoryRouter><ArchivedSalesColumn {...props} expanded={false} /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Expandir coluna Vendas arquivadas" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Cliente teste")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expandir coluna Vendas arquivadas" }));
    expect(onToggle).toHaveBeenCalledOnce();
    view.rerender(<MemoryRouter><ArchivedSalesColumn {...props} expanded /></MemoryRouter>);
    const record = screen.getByRole("button", { name: "Ver oportunidade de Cliente teste" });
    expect(record).not.toHaveAttribute("draggable");
    fireEvent.click(record);
    expect(onOpen).toHaveBeenCalledWith(row);
    expect(screen.getByRole("link", { name: "Abrir operação" })).toHaveAttribute("href", "/gestao-clientes?tab=operacoes&operation=op1");
    fireEvent.click(screen.getByRole("button", { name: "Ver mais vendas" }));
    expect(onMore).toHaveBeenCalledOnce();
  });

  it("escapes search values inside the REST grammar and rejects wildcard-only input", () => {
    expect(archiveSearchValue('Foz, "Centro"')).toBe('"*Foz, \\"Centro\\"*"');
    expect(archiveSearchValue("_%*")).toBeNull();
  });
});
