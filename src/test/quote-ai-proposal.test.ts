import { describe, it, expect } from "vitest";
import { computeChoiceTotals, cleanBadge, orderItems, validateDraft, type ProposalItem } from "@/lib/quoteAiProposal";

const it_ = (id: string, p: Partial<ProposalItem>): ProposalItem => ({
  id, type: "hotel", role: "common", group_key: null, group_title: null, label: id, summary: "",
  amount: 100, currency: "BRL", price_basis: "total", sort_date: null, source: null, data: {}, ...p,
});

describe("Criar com IA — totais", () => {
  it("Porto de Galinhas: aéreo comum entra uma vez em cada alternativa e os hotéis nunca somam", () => {
    const items = [
      it_("aereo", { type: "flight", amount: 2000 }),
      it_("A", { role: "alternative", group_key: "h", amount: 3000 }),
      it_("B", { role: "alternative", group_key: "h", amount: 4000 }),
      it_("C", { role: "alternative", group_key: "h", amount: 5000 }),
    ];
    expect(computeChoiceTotals({ items }).map((t) => t.total)).toEqual([5000, 6000, 7000]);
  });
  it("opcional fica fora do total base", () => {
    const items = [it_("aereo", { amount: 1000 }), it_("seguro", { role: "optional", amount: 300 })];
    expect(computeChoiceTotals({ items })[0].total).toBe(1000);
  });
  it("valor ausente, base por pessoa ou moedas diferentes não geram total fechado", () => {
    expect(computeChoiceTotals({ items: [it_("a", { amount: null })] })[0].total).toBeNull();
    expect(computeChoiceTotals({ items: [it_("a", { price_basis: "per_person" })] })[0].total).toBeNull();
    expect(computeChoiceTotals({ items: [it_("a", {}), it_("b", { currency: "USD" })] })[0].total).toBeNull();
  });
  it("precisão monetária", () => {
    expect(computeChoiceTotals({ items: [it_("a", { amount: 0.1 }), it_("b", { amount: 0.2 })] })[0].total).toBe(0.3);
  });
  it("trechos sequenciais em ordem de data, não de chegada", () => {
    const o = orderItems([it_("orlando", { sort_date: "2027-01-12" }), it_("miami", { sort_date: "2027-01-08" })]);
    expect(o.map((x) => x.id)).toEqual(["miami", "orlando"]);
  });
  it("etiqueta que repete o nome do hotel é removida", () => {
    expect(cleanBadge("Hotel Nannai", "Nannai Resort & Spa")).toBe("Hotel Nannai");
    expect(cleanBadge("Nannai Resort", "Nannai Resort & Spa")).toBeNull();
    expect(cleanBadge("Café da manhã incluído", "Nannai Resort")).toBe("Café da manhã incluído");
  });
  it("validação do servidor: alternativa sempre tem grupo; valor negativo vira pendente", () => {
    const d = validateDraft({ items: [{ role: "alternative", amount: -5 }] });
    expect(d.items[0].group_key).toBe("alternativas");
    expect(d.items[0].amount).toBeNull();
  });
});
