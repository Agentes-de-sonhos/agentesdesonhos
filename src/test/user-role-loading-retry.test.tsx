import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUserRole } from "@/hooks/useUserRole";

const request = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "retry-user" } }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ abortSignal: request.run }) }) }) },
}));
afterEach(cleanup);

describe("initial role recovery", () => {
  it("aborts a stalled initial request and starts a replacement before releasing loading", async () => {
    const signals: AbortSignal[] = [];
    let finish: (value: unknown) => void;
    request.run.mockImplementation((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        if (signals.length === 2) finish = resolve;
      });
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(useUserRole, { wrapper });
    await waitFor(() => expect(signals).toHaveLength(1));
    expect(result.current.loading).toBe(true);
    let recovery: Promise<unknown>;
    act(() => { recovery = result.current.retryInitialLoad(); });
    await waitFor(() => expect(signals).toHaveLength(2));
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
    expect(result.current.loading).toBe(true);
    await act(async () => {
      finish!({ data: [{ role: "agente" }], error: null });
      await recovery!;
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.role).toBe("agente");
    client.clear();
  });
});