import { afterEach, describe, expect, it } from "vitest";
import { PLAN_LABELS } from "@/types/subscription";
import { getWorkspaceFlag, isWorkspaceEligible, setWorkspaceEligibleCache, setWorkspacePref } from "@/workspace/featureFlag";

afterEach(() => window.localStorage.clear());

describe("Dez abas para todas as contas", () => {
  for (const plan of Object.keys(PLAN_LABELS)) {
    it(`libera as abas para agente no plano ${plan}`, () => {
      expect(isWorkspaceEligible("agente", plan)).toBe(true);
    });
  }
  it.each(["admin", "fornecedor", "agente", null])("não restringe pelo papel %s", (role) => {
    expect(isWorkspaceEligible(role, "start")).toBe(true);
  });
  it("ativa por padrão mas respeita quem desligou as abas", () => {
    setWorkspaceEligibleCache(true);
    expect(getWorkspaceFlag()).toBe(true);
    setWorkspacePref("off");
    expect(getWorkspaceFlag()).toBe(false);
    setWorkspacePref("on");
    expect(getWorkspaceFlag()).toBe(true);
  });
  it("não monta abas sem a decisão autenticada do gate", () => {
    setWorkspaceEligibleCache(false);
    expect(getWorkspaceFlag()).toBe(false);
  });
});