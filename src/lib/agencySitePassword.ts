/**
 * Proteção por senha dos sites institucionais white label.
 *
 * - Lista DECLARATIVA e central dos tenants protegidos (por owner user_id,
 *   o que cobre todos os hostnames www/não-www, slug compartilhado e o
 *   preview técnico com `?__agency_host=`).
 * - A senha nunca está no bundle: a validação é feita pela Edge Function
 *   `agency-site-unlock`, que emite um token assinado (7 dias). O navegador
 *   guarda somente esse token.
 */
import { supabase } from "@/integrations/supabase/client";
import { isAgencyPublicToolPath } from "@/lib/agencyPublicToolRoutes";
import { isAgencyAdminPath } from "@/lib/agencyAdmin";

/** Ativar/desativar aqui. owner user_id → rótulo interno. */
const JE_TENANT = "a6b00d51-2df0-487e-b4af-b03f51b831cb";
export const PASSWORD_PROTECTED_TENANTS: Record<string, string> = { [JE_TENANT]: "JE Viagens" };

export const SITE_UNLOCK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PRISTUR_TENANT = "0c61893e-0e8c-4d98-a1f5-4d2fd3c357ab";

export function isTenantPasswordProtected(userId?: string | null): boolean {
  return !!userId && Object.prototype.hasOwnProperty.call(PASSWORD_PROTECTED_TENANTS, userId);
}

/** Rotas próprias que nunca são bloqueadas (área do cliente, gestão, links individuais). */
export function isPasswordExemptPath(pathname: string): boolean {
  const clean = (pathname.split("?")[0].split("#")[0] || "/").replace(/\/+$/, "") || "/";
  if (clean === "/area-do-cliente" || clean.startsWith("/area-do-cliente/")) return true;
  if (clean === "/gestao" || clean.startsWith("/gestao/") || isAgencyAdminPath(clean)) return true;
  if (clean === "/preview") return true;
  return isAgencyPublicToolPath(clean);
}

export function unlockStorageKey(userId: string): string {
  // A new key forces a fresh unlock after re-enabling JE's visitor gate.
  return userId === JE_TENANT ? `ads.site-unlock.${userId}.v2` : `ads.site-unlock.${userId}`;
}

interface StoredUnlock {
  token: string;
  exp: number;
}

function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Token local ainda dentro da validade (a assinatura é conferida no servidor). */
export function readStoredUnlock(userId: string, now = Date.now()): StoredUnlock | null {
  const s = store();
  if (!s) return null;
  const key = unlockStorageKey(userId);
  try {
    const parsed = JSON.parse(s.getItem(key) || "null") as StoredUnlock | null;
    if (
      parsed &&
      typeof parsed.token === "string" &&
      typeof parsed.exp === "number" &&
      parsed.exp > now &&
      parsed.exp - now <= SITE_UNLOCK_TTL_MS + 60_000
    ) {
      return parsed;
    }
  } catch {
    /* ignora */
  }
  s.removeItem(key);
  return null;
}

export function saveUnlock(userId: string, token: string, exp: number): void {
  store()?.setItem(unlockStorageKey(userId), JSON.stringify({ token, exp } satisfies StoredUnlock));
}

export function clearUnlock(userId: string): void {
  store()?.removeItem(unlockStorageKey(userId));
}

export type UnlockResult =
  | { status: "ok"; token: string; exp: number }
  | { status: "invalid" }
  | { status: "unavailable" };

async function call(body: Record<string, unknown>): Promise<UnlockResult> {
  try {
    const { data, error } = await supabase.functions.invoke("agency-site-unlock", { body });
    const d = (data ?? null) as { ok?: boolean; token?: string; exp?: number } | null;
    if (d?.ok === true && typeof d.token === "string" && typeof d.exp === "number") {
      return { status: "ok", token: d.token, exp: d.exp };
    }
    if (error) {
      const status = (error as { context?: { status?: number } })?.context?.status;
      return status === 401 ? { status: "invalid" } : { status: "unavailable" };
    }
    return { status: "invalid" };
  } catch {
    return { status: "unavailable" };
  }
}

/** These agencies use separate database verifiers; all others keep their Edge Function. */
async function callTenantRpc(functionName: "pristur_site_unlock" | "je_site_unlock", action: "unlock" | "verify", value: string): Promise<UnlockResult> {
  try {
    const { data, error } = await supabase.rpc(functionName as any, {
      p_action: action,
      p_password: action === "unlock" ? value : null,
      p_token: action === "verify" ? value : null,
    });
    if (error) return { status: "unavailable" };
    const d = (data ?? null) as { ok?: boolean; token?: string; exp?: number } | null;
    if (d?.ok === true && typeof d.token === "string" && typeof d.exp === "number") {
      return { status: "ok", token: d.token, exp: d.exp };
    }
    return { status: "invalid" };
  } catch {
    return { status: "unavailable" };
  }
}

export function unlockWithPassword(userId: string, password: string): Promise<UnlockResult> {
  if (userId === JE_TENANT) return callTenantRpc("je_site_unlock", "unlock", password);
  if (userId === PRISTUR_TENANT) return callTenantRpc("pristur_site_unlock", "unlock", password);
  return call({ action: "unlock", tenant: userId, password });
}

export function verifyUnlockToken(userId: string, token: string): Promise<UnlockResult> {
  if (userId === JE_TENANT) return callTenantRpc("je_site_unlock", "verify", token);
  if (userId === PRISTUR_TENANT) return callTenantRpc("pristur_site_unlock", "verify", token);
  return call({ action: "verify", tenant: userId, token });
}
