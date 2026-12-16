import { describe, expect, it } from "vitest";
import { quoteAiAccess } from "../../supabase/functions/quote-ai-compose/access";
import { isQuoteAiBetaEnabled } from "@/lib/quoteAiPilot";

describe("Criar orçamento com IA — liberação geral", () => {
  it("libera o novo chat para conta válida fora da lista individual", () => {
    const access = quoteAiAccess({ switchValue: "true", legacyAllowed: false, platformAccess: true });
    expect(access).toEqual({ eligible: true, legacyEligible: false });
    expect(isQuoteAiBetaEnabled(access.eligible)).toBe(true);
  });
  it("não depende da antiga configuração para liberar o novo chat", () => {
    expect(quoteAiAccess({ switchValue: undefined, legacyAllowed: false, platformAccess: true }).eligible).toBe(true);
  });
  it("preserva o desligamento global explícito", () => {
    expect(quoteAiAccess({ switchValue: "false", legacyAllowed: true, platformAccess: true })).toEqual({ eligible: false, legacyEligible: false });
  });
  it("nega contas sem acesso válido, mesmo na lista antiga", () => {
    expect(quoteAiAccess({ switchValue: "true", legacyAllowed: true, platformAccess: false })).toEqual({ eligible: false, legacyEligible: false });
  });
  it("não libera a interface sem confirmação do servidor", () => {
    expect(isQuoteAiBetaEnabled(undefined)).toBe(false);
    expect(isQuoteAiBetaEnabled(false)).toBe(false);
  });
});