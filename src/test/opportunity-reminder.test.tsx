import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
const { upsert, update, from, invoke } = vi.hoisted(() => ({ upsert: vi.fn(), update: vi.fn(), from: vi.fn(), invoke: vi.fn(async () => ({})) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (...a: any[]) => from(...a), functions: { invoke } } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "staff" } }) }));
vi.mock("@/hooks/useAgencyOwnerId", () => ({ useAgencyOwnerId: () => ({ agencyOwnerId: "agency" }) }));
import { useOpportunityFollowups } from "@/hooks/useOpportunityFollowups";
function chain(result: any) {
  const c: any = { then: (resolve: any) => Promise.resolve(result).then(resolve) };
  for (const key of ["select", "eq", "order", "limit", "single"]) c[key] = vi.fn(() => c);
  c.upsert = (...a: any[]) => { upsert(...a); return c; };
  c.update = (...a: any[]) => { update(...a); return c; };
  c.delete = vi.fn(() => { throw new Error("Must never delete existing reminders"); });
  return c;
}
describe("Criar lembrete na oportunidade", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("adiciona com id estável, não apaga lembretes e preserva a data antiga mais próxima", async () => {
    from.mockImplementation((table) => chain(table === "opportunities" ? { data: { follow_up_date: "2027-01-05" } } : { data: { follow_up_date: "2027-01-10" } }));
    const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidated = vi.spyOn(qc, "invalidateQueries");
    const wrapper = ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useOpportunityFollowups(), { wrapper });
    await act(async () => { await result.current.createFollowup({ id: "stable-id", opportunity_id: "opp", follow_up_date: "2027-01-10", note: "Ligar" }); });
    expect(upsert).toHaveBeenCalledWith({ id: "stable-id", opportunity_id: "opp", follow_up_date: "2027-01-10", note: "Ligar", user_id: "agency" }, { onConflict: "id" });
    expect(update).toHaveBeenCalledWith({ follow_up_date: "2027-01-05" });
    expect(invalidated).toHaveBeenCalledWith({ queryKey: ["opportunities"] });
    expect(invalidated).toHaveBeenCalledWith({ queryKey: ["agency-events"] });
  });
  it("não grava quando a oportunidade não pode ser lida", async () => {
    from.mockImplementation(() => chain({ error: new Error("Acesso negado") }));
    const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const { result } = renderHook(() => useOpportunityFollowups(), { wrapper: ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
    await expect(result.current.createFollowup({ id: "stable-id", opportunity_id: "other", follow_up_date: "2027-01-10", note: "" })).rejects.toThrow("Acesso negado");
    expect(upsert).not.toHaveBeenCalled();
  });
});
