import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ from: vi.fn(), invoke: vi.fn(async () => ({})) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mock.from, functions: { invoke: mock.invoke } } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "staff" } }) }));
vi.mock("@/hooks/useAgencyOwnerId", () => ({ useAgencyOwnerId: () => ({ agencyOwnerId: "agency" }) }));
import { useOpportunityFollowups } from "@/hooks/useOpportunityFollowups";

function setup(current: string | null, earliest: string | null, error?: Error) {
  const calls: any[] = [];
  const results = [{ data: { follow_up_date: current }, error }, { data: [{ id: "reminder-1" }] }, { data: earliest ? { follow_up_date: earliest } : null }, { data: null }];
  mock.from.mockImplementation((table) => {
    const result = results[calls.length];
    const call: any = { table, filters: [] }; calls.push(call);
    const chain: any = { then: (resolve: any) => Promise.resolve(result).then(resolve) };
    for (const key of ["select", "order", "limit", "single", "maybeSingle"]) chain[key] = () => chain;
    chain.eq = (key: string, value: string) => { call.filters.push([key, value]); return chain; };
    chain.update = (data: any) => { call.update = data; return chain; };
    chain.delete = () => { call.remove = true; return chain; };
    return chain;
  });
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(qc, "invalidateQueries");
  const hook = renderHook(() => useOpportunityFollowups(), { wrapper: ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
  return { ...hook, calls, invalidate };
}
const base = { id: "reminder-1", opportunity_id: "opp-1", original_date: "2027-01-10" };
beforeEach(() => vi.clearAllMocks());
describe("Alterar apenas um lembrete", () => {
  it("corrige data e descrição e recalcula a data do cartão", async () => {
    const { result, calls, invalidate } = setup("2027-01-10", "2027-01-12");
    await act(async () => { await result.current.changeFollowup({ ...base, follow_up_date: "2027-01-15", note: "Hotel corrigido" }); });
    expect(calls[1].update).toEqual({ follow_up_date: "2027-01-15", note: "Hotel corrigido" });
    expect(calls[1].filters).toEqual([["id", "reminder-1"], ["opportunity_id", "opp-1"], ["user_id", "agency"]]);
    expect(calls[3].update).toEqual({ follow_up_date: "2027-01-12" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["opportunities"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["agency-events"] });
  });
  it("exclui somente o escolhido e mantém a próxima data restante", async () => {
    const { result, calls } = setup("2027-01-10", "2027-01-12");
    await act(async () => { await result.current.changeFollowup({ ...base, remove: true }); });
    expect(calls[1].remove).toBe(true);
    expect(calls[1].filters).toContainEqual(["id", "reminder-1"]);
    expect(calls[1].filters).toContainEqual(["opportunity_id", "opp-1"]);
    expect(calls[3].update).toEqual({ follow_up_date: "2027-01-12" });
  });
  it("limpa o aviso do cartão quando exclui o último lembrete", async () => {
    const { result, calls } = setup("2027-01-10", null);
    await act(async () => { await result.current.changeFollowup({ ...base, remove: true }); });
    expect(calls[3].update).toEqual({ follow_up_date: null });
  });
  it("preserva uma data antiga independente do lembrete alterado", async () => {
    const { result, calls } = setup("2027-01-05", "2027-01-12");
    await act(async () => { await result.current.changeFollowup({ ...base, remove: true }); });
    expect(calls[3].update).toEqual({ follow_up_date: "2027-01-05" });
  });
  it("não altera um lembrete sem acesso à oportunidade", async () => {
    const { result, calls } = setup(null, null, new Error("Acesso negado"));
    await expect(result.current.changeFollowup({ ...base, remove: true })).rejects.toThrow("Acesso negado");
    expect(calls).toHaveLength(1);
  });
});