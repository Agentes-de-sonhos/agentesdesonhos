import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { OpportunityLabelPicker } from "@/components/crm/OpportunityLabelPicker";

const mutations = vi.hoisted(() => ({ assign: vi.fn(), unassign: vi.fn() }));
vi.mock("@/hooks/useOpportunityExtras", () => ({
  useOpportunityLabels: () => ({ labels: [{ id: "tag-1", name: "Prioridade", color: "#225588" }] }),
  useOpportunityLabelAssignments: () => ({ byOpportunity: {}, assignLabel: mutations.assign, unassignLabel: mutations.unassign }),
}));
vi.mock("@/components/crm/OpportunityLabelsManager", () => ({ OpportunityLabelsManager: () => <button>Nova etiqueta</button> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("separa gerenciamento da seleção e vincula uma etiqueta à oportunidade correta", () => {
  render(<OpportunityLabelPicker opportunityId="opp-1" externalManagement />);
  fireEvent.click(screen.getByRole("button", { name: /^Etiquetas$/ }));
  expect(screen.queryByRole("button", { name: /^Gerenciar$/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^Prioridade$/ }));
  expect(mutations.assign).toHaveBeenCalledWith({ opportunityId: "opp-1", labelId: "tag-1" });
});

it("gerencia na própria aba e fecha sem navegar nem abrir outra janela", () => {
  render(<OpportunityLabelPicker opportunityId="opp-1" externalManagement />);
  fireEvent.click(screen.getByRole("button", { name: /^Gerenciar etiquetas$/ }));
  const manager = screen.getByRole("region", { name: "Gerenciar etiquetas" });
  expect(within(manager).getByRole("button", { name: "Nova etiqueta" })).toBeVisible();
  fireEvent.click(within(manager).getByRole("button", { name: "Fechar gerenciamento" }));
  expect(screen.queryByRole("region", { name: "Gerenciar etiquetas" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Etiquetas$/ })).toBeVisible();
});