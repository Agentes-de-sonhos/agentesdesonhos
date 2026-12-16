import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoadingScreen } from "@/components/auth/LoadingScreen";
import { WorkspaceGate } from "@/workspace/WorkspaceGate";

const state = vi.hoisted(() => ({
  auth: { user: { id: "test-user" }, loading: false },
  role: { role: "agente", loading: true, retryInitialLoad: vi.fn() },
  sub: { plan: "start", loading: true, hasFeature: vi.fn(() => false), refetch: vi.fn() },
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/hooks/useUserRole", () => ({ useUserRole: () => state.role }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => state.sub }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => false, loading: false }) }));
vi.mock("@/components/public/PublicAgencyStartup", () => ({ useManagedAgencyStartup: () => null }));

beforeEach(() => {
  vi.useFakeTimers();
  window.history.replaceState(null, "", "/dashboard");
  state.auth.loading = false;
  state.role.loading = true;
  state.sub.loading = true;
  state.role.retryInitialLoad.mockReset().mockResolvedValue({});
  state.sub.refetch.mockReset().mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("safe loading recovery", () => {
  it("waits twelve seconds before offering the generic reload", () => {
    render(<LoadingScreen />);
    act(() => vi.advanceTimersByTime(11999));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("button", { name: "Atualizar a página" })).toBeInTheDocument();
  });

  it("never opens the area from unresolved role or plan, even after a long wait", async () => {
    const view = render(<WorkspaceGate><div>Área protegida</div></WorkspaceGate>);
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.queryByText("Área protegida")).not.toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" })));
    expect(state.role.retryInitialLoad).toHaveBeenCalledTimes(1);
    expect(state.sub.refetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Área protegida")).not.toBeInTheDocument();
    state.role.loading = false;
    view.rerender(<WorkspaceGate><div>Área protegida</div></WorkspaceGate>);
    expect(screen.queryByText("Área protegida")).not.toBeInTheDocument();
    state.sub.loading = false;
    view.rerender(<WorkspaceGate><div>Área protegida</div></WorkspaceGate>);
    expect(screen.getByText("Área protegida")).toBeInTheDocument();
  });

  it("keeps authentication required during recovery", () => {
    state.auth.loading = true;
    state.role.loading = false;
    state.sub.loading = false;
    render(<WorkspaceGate><div>Área protegida</div></WorkspaceGate>);
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).not.toBeInTheDocument();
    expect(screen.queryByText("Área protegida")).not.toBeInTheDocument();
  });

  it("disables another retry while the checks are pending, and recovers from a failed retry", async () => {
    let release: () => void;
    state.sub.refetch.mockReturnValue(new Promise<void>((resolve) => { release = resolve; }));
    state.role.retryInitialLoad.mockRejectedValue(new Error("network"));
    render(<WorkspaceGate><div>Área protegida</div></WorkspaceGate>);
    act(() => vi.advanceTimersByTime(12000));
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(screen.getByRole("button", { name: "Tentando novamente..." })).toBeDisabled();
    await act(async () => release!());
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeEnabled();
    expect(screen.queryByText("Área protegida")).not.toBeInTheDocument();
  });
});