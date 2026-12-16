import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { render, screen, fireEvent } from "@testing-library/react";
import { QuoteAiComposeDialog } from "@/components/quote/ai-compose/QuoteAiComposeDialog";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));
vi.mock("@/lib/pdfText", () => ({ extractPdfText: vi.fn() }));
vi.mock("@/lib/fullPackageImportPayload", () => ({ hasSufficientText: () => true }));
vi.mock("@/components/quote/full-package-import/FullPackageImportModal", () => ({ mapBlockToService: vi.fn() }));

describe("pré-criação antiga 'Montar com IA (teste)' fica oculta", () => {
  const src = readFileSync("src/pages/GerarOrcamento.tsx", "utf8");
  const start = src.indexOf("  if (!id) {\n    const activeTab");
  const end = src.indexOf("</DashboardLayout>", start);
  const preBranch = src.slice(start, end);
  const rest = src.slice(end);

  it("o botão antigo não aparece mais; o modal segue montado no ramo (!id)", () => {
    expect(start).toBeGreaterThan(0);
    expect(src).not.toContain("Montar com IA (teste)");
    expect(src).not.toContain("setShowAiPre(true)");
    expect(preBranch).toContain("open={showAiPre}");
    expect(preBranch).toContain("onConfirmPlan=");
  });
  it("o editor mantém só o modal de orçamento criado (onConfirmService)", () => {
    expect(rest).not.toContain("open={showAiPre}");
    expect(rest).toContain("open={showAiCompose}");
    expect(rest).toContain("onConfirmService=");
  });
});

describe("modal de pré-criação", () => {
  it("abre e fechar não confirma nada (nenhum serviço, nenhum orçamento)", () => {
    const onConfirmPlan = vi.fn();
    const onOpenChange = vi.fn();
    render(<QuoteAiComposeDialog open onOpenChange={onOpenChange} onConfirmPlan={onConfirmPlan} />);
    expect(screen.getByText("Gerar prévia")).toBeTruthy();
    fireEvent.keyDown(document.activeElement || document.body, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirmPlan).not.toHaveBeenCalled();
  });
});
