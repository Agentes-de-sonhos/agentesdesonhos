import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { useSubscription } from "@/hooks/useSubscription";
import { usePermissions } from "@/hooks/usePermissions";
import {
  setWorkspaceEligibleCache,
  isWorkspaceEligible,
  getWorkspacePref,
} from "./featureFlag";
import { WorkspaceProvider } from "./WorkspaceProvider";
import { WorkspaceShell } from "./WorkspaceShell";
import { buildPlatformPinnedGuard } from "./pinnedRestoreGuard";
import { LoadingScreen } from "@/components/auth/LoadingScreen";
import { titleForPath } from "./routeTitle";

interface Props {
  children: ReactNode;
}

/**
 * Chooses the app's router surface from the real authenticated role/plan, not
 * from the stale localStorage eligibility cache. All authenticated accounts use the same WorkspaceShell when enabled;
 * role, plan and permissions still govern the screens each account may access.
 */
export function WorkspaceGate({ children }: Props) {
  const { user, loading: authLoading } = useAuth();
  const { role, loading: roleLoading, retryInitialLoad: refetchRole } = useUserRole();
  const { plan, loading: subLoading, hasFeature, refetch: refetchSubscription } = useSubscription();
  const [retrying, setRetrying] = useState(false);
  const retryChecks = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await Promise.allSettled([refetchRole(), refetchSubscription()]);
    } finally {
      setRetrying(false);
    }
  };
  const { can, loading: permLoading } = usePermissions();
  const pinnedGuard = useMemo(
    () => buildPlatformPinnedGuard({ can, hasFeature }),
    [can, hasFeature],
  );
  const decisionUserRef = useRef<string | null | undefined>(undefined);
  const [decision, setDecision] = useState<{
    workspace: boolean;
    initialPath: string;
    initialTitle: string;
  } | null>(null);

  useEffect(() => {
    const currentUserId = user?.id ?? null;
    if (decisionUserRef.current !== currentUserId) {
      decisionUserRef.current = currentUserId;
      setDecision(null);
    }
  }, [user?.id]);

  useEffect(() => {
    if (decision || authLoading) return;

    const initialPath = resolveInitialPath({
      pathname: window.location.pathname,
      search: window.location.search,
      role,
      plan,
      hasUser: Boolean(user),
    });
    const initialTitle = deriveInitialTitle(window.location.pathname);

    if (!user) {
      setWorkspaceEligibleCache(false);
      setDecision({ workspace: false, initialPath, initialTitle });
      return;
    }

    if (roleLoading || subLoading) return;

    const eligible = isWorkspaceEligible(role, plan);
    setWorkspaceEligibleCache(eligible);
    setDecision({
      workspace: eligible && getWorkspacePref() !== "off",
      initialPath,
      initialTitle,
    });
  }, [authLoading, decision, plan, role, roleLoading, subLoading, user]);

  if (!decision) {
    // Never choose a router from an unresolved role/plan. Recovery retries the
    // same checks instead of bypassing them or resetting the entire page.
    return <LoadingScreen
      escalatedMessage="A conexão está demorando mais que o esperado. Você pode aguardar ou tentar novamente sem sair desta página."
      onRetry={authLoading ? undefined : retryChecks}
      retrying={retrying}
    />;
  }

  if (!decision.workspace) {
    return (
      <BrowserRouter>
        {children}
      </BrowserRouter>
    );
  }

  return (
    <WorkspaceProvider
      initialPath={decision.initialPath}
      initialTitle={decision.initialTitle}
      homePath={resolveHomePath({ role, plan })}
      pinnedScope={{ product: "agentes", userId: user?.id ?? null }}
      pinnedRestoreReady={!permLoading && !subLoading}
      canRestorePinnedPath={pinnedGuard}
    >
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceProvider>
  );
}

/** Home ("Inicial") route for the pinned first tab, per role/plan. */
export function resolveHomePath({
  role,
  plan,
}: {
  role: string | null | undefined;
  plan: string | null | undefined;
}): string {
  if (role === "admin") return "/admin";
  if (role === "fornecedor") return "/dashboard-fornecedor";
  if (plan === "educa_pass") return "/educa-academy";
  if (plan === "cartao_digital") return "/meu-cartao";
  if (plan === "start") return "/dashboard-start";
  return "/dashboard";
}

function deriveInitialTitle(pathname: string): string {
  const normalized = pathname.replace(/\/$/, "");
  if (normalized === "/reservas") return titleForPath(normalized);
  if (normalized === "" || normalized === "/dashboard") return "Inicial";
  const last = normalized.split("/").filter(Boolean).pop();
  if (!last) return "Inicial";
  return last.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
}

function resolveInitialPath({
  pathname,
  search,
  role,
  plan,
  hasUser,
}: {
  pathname: string;
  search: string;
  role: string | null | undefined;
  plan: string | null | undefined;
  hasUser: boolean;
}): string {
  const rawPath = `${pathname}${search}`;
  if (!hasUser || pathname !== "/auth") return rawPath;

  const next = new URLSearchParams(search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/auth")) {
    return next;
  }

  if (role === "admin") return "/admin";
  if (role === "fornecedor") return "/dashboard-fornecedor";
  if (plan === "educa_pass") return "/educa-academy";
  if (plan === "cartao_digital") return "/meu-cartao";
  if (plan === "start") return "/dashboard-start";
  return "/dashboard";
}