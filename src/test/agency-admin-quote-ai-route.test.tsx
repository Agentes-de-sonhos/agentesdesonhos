import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { AgencyAdminNavProvider, useAdminNav } from "@/lib/agencyAdminNav";
import { titleForPath } from "@/workspace/routeTitle";
import { permissionsForRoute } from "@/lib/routePermissions";

const area = readFileSync("src/components/whitelabel/admin/AgencyAdminArea.tsx", "utf8");

describe("Criar orçamento com IA no painel de gestão da agência", () => {
  it("abre dentro do painel da agência e volta para o orçamento da agência", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <AgencyAdminNavProvider>{children}</AgencyAdminNavProvider>;
    const { result } = renderHook(() => useAdminNav(), { wrapper });
    expect(result.current.quoteAi()).toBe("/gestao/criar/orcamento-ia");
    expect(result.current.quote()).toBe("/gestao/criar/orcamento");
  });

  it("mantém o endereço atual no sistema principal", () => {
    const { result } = renderHook(() => useAdminNav());
    expect(result.current.quoteAi()).toBe("/ferramentas-ia/criar-orcamento-ia");
  });

  it("está registrada no painel com as quatro telas de IA, título e permissão", () => {
    for (const path of ["criar/orcamento-ia", "criar/carteira-ia", "criar/roteiro-ia", "criar/cliente-ia", "/ferramentas-ia/criar-orcamento-ia"]) {
      expect(area).toContain(`["${path}", `);
    }
    expect(titleForPath("/gestao/criar/orcamento-ia")).toBe(titleForPath("/ferramentas-ia/criar-orcamento-ia"));
    expect(titleForPath("/gestao/criar/orcamento-ia")).not.toBe(titleForPath("/gestao/criar/orcamento"));
    expect(permissionsForRoute("/gestao/criar/orcamento-ia")).toEqual(["quotes.view"]);
  });
});
