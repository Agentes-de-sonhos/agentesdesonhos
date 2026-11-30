import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppSidebarAccount } from "@/components/layout/AppSidebarAccount";

const state = vi.hoisted(() => ({ activeId: "home" }));
vi.mock("@/workspace/WorkspaceProvider", () => ({ useWorkspace: () => state }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/contexts/TeamSessionContext", () => ({ useTeamSession: () => ({ member: null, accessProfile: null }) }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: null }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
afterEach(() => { cleanup(); state.activeId = "home"; });

describe("Account menu workspace cleanup", () => {
  it("closes when navigation is intercepted before the link click", () => {
    const close = vi.fn();
    const navigate = vi.fn();
    render(<MemoryRouter><AppSidebarAccount onOpenChange={close} onNavigate={navigate} onSignOut={vi.fn()} /></MemoryRouter>);
    close.mockClear();
    document.dispatchEvent(new Event("workspace:navigate"));
    expect(close).toHaveBeenCalledWith(false);
    expect(navigate).toHaveBeenCalledTimes(1);
  });
  it("closes when switching active tabs", () => {
    const close = vi.fn();
    const ui = <MemoryRouter><AppSidebarAccount onOpenChange={close} onSignOut={vi.fn()} /></MemoryRouter>;
    const view = render(ui);
    close.mockClear();
    state.activeId = "support";
    view.rerender(<MemoryRouter><AppSidebarAccount onOpenChange={close} onSignOut={vi.fn()} /></MemoryRouter>);
    expect(close).toHaveBeenCalledWith(false);
  });
});