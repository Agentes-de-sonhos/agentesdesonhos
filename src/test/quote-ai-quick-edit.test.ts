import { describe, it, expect } from "vitest";
import { computeChoiceTotals, editDraftItem, removeDraftItem, type ProposalDraft, type ProposalItem } from "@/lib/quoteAiProposal";

const item = (id: string, role: ProposalItem["role"], amount: number | null, group: string | null = null): ProposalItem => ({
  id, type: "hotel", role, group_key: group, group_title: group ? "Hotel" : null, label: id, summary: "", amount, currency: "BRL",
  price_basis: "total", sort_date: null, source: null, data: {},
});
const draft = (items: ProposalItem[]): ProposalDraft => ({ version: 1, title: null, client_name: null, destination: null, start_date: null, end_date: null,
  adults: 2, children: 0, items, payment: null, questions: [], not_included: [], notes: [] });

describe("edição rápida da prévia", () => {
  it("alterar valor muda o total", () => {
    const d = editDraftItem(draft([item("voo", "common", 1000)]), "voo", { amount: 1500 });
    expect(computeChoiceTotals(d)[0].total).toBe(1500);
  });
  it("remover item tira do total", () => {
    const d = removeDraftItem(draft([item("voo", "common", 1000), item("traslado", "common", 200)]), "traslado");
    expect(computeChoiceTotals(d)[0].total).toBe(1000);
  });
  it("virar opcional sai do total e do grupo", () => {
    const d = editDraftItem(draft([item("voo", "common", 1000), item("passeio", "common", 300)]), "passeio", { role: "optional" });
    expect(computeChoiceTotals(d)[0].total).toBe(1000);
    expect(d.items[1].group_key).toBeNull();
  });
  it("nome vazio mantém o anterior e valor negativo vira sob consulta", () => {
    const d = editDraftItem(draft([item("voo", "common", 1000)]), "voo", { label: "  ", amount: -5 });
    expect(d.items[0].label).toBe("voo");
    expect(d.items[0].amount).toBeNull();
  });
});
