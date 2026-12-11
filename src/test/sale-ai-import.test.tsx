import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SaleAiImportDialog } from "@/components/financial/import/SaleAiImportDialog";
import { matchSaleSupplier, normalizeSaleAiBlock, saleDraftPayload, validateImportedSaleStep } from "@/lib/saleAiImport";

const { invoke, supplierRows } = vi.hoisted(() => ({ invoke: vi.fn(), supplierRows: [{ id: "vendor-one", name: "Operadora Aérea", owner_agency_id: "agency" }] }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: { invoke },
    from: () => ({
      select: () => ({
        eq: () => ({ ilike: () => ({ or: () => ({ limit: async () => ({ data: supplierRows }) }), is: () => ({ limit: async () => ({ data: [] }) }) }) }),
      }),
    }),
  },
}));
vi.mock("@/hooks/useAgencyOwnerId", () => ({ useAgencyOwnerId: () => ({ agencyOwnerId: "agency" }) }));
vi.mock("@/hooks/useAgencySupplierTerms", () => ({ useAgencySupplierTerms: () => ({ data: null }) }));
vi.mock("@/hooks/useSupplierServiceCatalog", () => ({ useSupplierServiceRules: () => ({ data: [] }) }));
vi.mock("@/components/financial/SupplierSelector", () => ({
  SupplierSelector: ({ value }: { value: { supplier_name: string; operator_id: string | null } }) => <p>{value.supplier_name}: {value.operator_id || "sem vínculo"}</p>,
}));
vi.mock("@/components/financial/commission/ServiceSelect", () => ({ ServiceSelect: () => <span>Catálogo disponível</span> }));
vi.mock("@/components/financial/commission/SaleCommissionFields", () => ({
  SaleCommissionFields: ({ data }: { data: { commission_value: number } }) => <p>Comissão: {data.commission_value}</p>,
  useCommissionSuggestion: () => ({}), suggestionToPatch: () => null,
}));
afterEach(() => { cleanup(); invoke.mockReset(); });
const block = (label = "Transfer de teste") => ({
  type: "transfer", label,
  financial: { supplier_name: "Operadora Aerea", sale_price_brl: 450, supplier_cost_brl: 390, commission_kind: "percentage", commission_value: 10, requires_invoice: false, expected_date: "2026-12-21" },
});
function start(onConfirm = vi.fn(), mode: "create" | "edit" = "create") {
  const view = render(<SaleAiImportDialog mode={mode} onClose={vi.fn()} onConfirm={onConfirm} />);
  return { ...view, onConfirm };
}
function paste() { fireEvent.change(screen.getByLabelText("Cole o texto da venda"), { target: { value: "Uma descrição fictícia para o teste" } }); }
const button = (name: string | RegExp) => screen.getByRole("button", { name });
function review() {
  fireEvent.click(button("Continuar"));
  fireEvent.click(button("Continuar"));
  fireEvent.click(button("Continuar"));
  fireEvent.click(button("Confirmar serviço"));
}
describe("Importação financeira assistida", () => {
  it("never sends the document to an older server that cannot guarantee draft-only extraction", async () => {
    invoke.mockResolvedValueOnce({ data: null, error: { context: new Response(null, { status: 400 }) } });
    const { onConfirm } = start(); paste();
    fireEvent.click(button("Analisar documentos"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nenhum arquivo foi enviado");
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0][1].body).toEqual({ financialSale: "capability", saleAction: "create" });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("reviews each of two services in four editable steps before submitting them together", async () => {
    invoke.mockResolvedValueOnce({ data: { financial_sale_version: 1 } })
      .mockResolvedValueOnce({ data: { financial_sale_version: 1, blocks: [block(), block("Transfer 2")], destination: "Recife" } });
    const { onConfirm } = start(); paste();
    fireEvent.click(button("Analisar documentos"));
    await screen.findByText("Serviço 1 de 2");
    expect(screen.getByText("Operadora Aérea: vendor-one")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Preço de venda (R$)"), { target: { value: "460" } });
    review(); expect(screen.getByText("Serviço 2 de 2")).toBeVisible();
    review(); expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(button(/Confirmar importação/));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledOnce());
    expect(onConfirm).toHaveBeenCalledWith([
      expect.objectContaining({ sale_price: 460, operator_id: "vendor-one", commission_value: 10 }),
      expect.objectContaining({ sale_price: 450, description: "Transfer 2" }),
    ], "Recife");
  });

  it("rejects more than five documents and does not submit anything", () => {
    const { container } = start();
    const input = container.ownerDocument.querySelector('input[type="file"]')!;
    const files = Array.from({ length: 6 }, (_, i) => new File(["%PDF-fixture"], `servico-${i}.pdf`, { type: "application/pdf" }));
    fireEvent.change(input, { target: { files } });
    expect(screen.getByRole("alert")).toHaveTextContent("até cinco");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("preserves extra detected services for review in the next five-item batch", async () => {
    invoke.mockResolvedValueOnce({ data: { financial_sale_version: 1 } })
      .mockResolvedValueOnce({ data: { financial_sale_version: 1, blocks: Array.from({ length: 6 }, (_, i) => block(`Teste ${i+1}`)) } });
    const { onConfirm } = start(vi.fn(), "edit"); paste(); fireEvent.click(button("Analisar documentos"));
    await screen.findByText("Serviço 1 de 5");
    for (let i = 0; i < 5; i++) review();
    fireEvent.click(button(/Confirmar importação/));
    await screen.findByText("5 serviço(s) importado(s)");
    fireEvent.click(button("Revisar próximos serviços"));
    expect(screen.getByText("Serviço 1 de 1")).toBeVisible();
    expect(onConfirm.mock.calls[0][0]).toHaveLength(5);
  });
});
describe("Dados financeiros importados", () => {
  it("leaves ambiguous or non-BRL amounts and a missing commission unresolved", () => {
    const d = normalizeSaleAiBlock({ type: "hotel", label: "Hotel", total_brl: 2000, financial: { supplier_cost_brl: 900, sale_price_brl: "USD 500", expected_date: "2026-02-30" } }, "documento", "test")!;
    expect(d).toMatchObject({ priceKnown: false, sale_price: 0, cost_price: 900, commission_kind: null, expected_date: "" });
    expect(validateImportedSaleStep(d, 0)).toBeTruthy();
    expect(validateImportedSaleStep({ ...d, sale_price: 1500 }, 1)).toBeTruthy();
    expect(validateImportedSaleStep(d, 3)).toBeTruthy();
  });
  it("uses an exact accessible supplier, not an approximation or another agency's supplier", () => {
    const options = [...supplierRows, { id: "other", name: "Operadora Aerea", owner_agency_id: "another" }];
    expect(matchSaleSupplier("Operadora Aerea", options, "agency")?.id).toBe("vendor-one");
    expect(matchSaleSupplier("Operadora", options, "agency")).toBeUndefined();
    expect(matchSaleSupplier("Operadora Aerea", options, "unrelated")).toBeUndefined();
  });
  it("does not forward source document names or discard valid fields for an invoice waiver", () => {
    const payload = saleDraftPayload(normalizeSaleAiBlock(block(), "voucher-privado.pdf", "test")!);
    expect(payload).not.toHaveProperty("sourceFile");
    expect(payload).toMatchObject({ invoice_status: "dispensada", expected_date: "2026-12-21", commission_value: 10 });
  });
});
