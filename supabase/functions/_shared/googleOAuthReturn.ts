// Safe return target for the Google Calendar OAuth flow. The callback never
// renders HTML (the functions host serves it as plain text); it redirects
// back to an allowlisted app origin instead.

export const DEFAULT_RETURN_ORIGIN = "https://app.agentesdesonhos.com.br";
export const RETURN_PATH = "/google-calendar/retorno";

const STATIC_HOST_RULES: Array<(h: string) => boolean> = [
  (h) => h === "app.agentesdesonhos.com.br" || h === "agentesdesonhos.com.br" || h === "www.agentesdesonhos.com.br",
  (h) => h.endsWith(".lovable.app") || h.endsWith(".lovableproject.com"),
];

export function normalizeOrigin(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 200) return null;
  try {
    const u = new URL(raw);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol !== "https:" && !(local && u.protocol === "http:")) return null;
    return u.origin;
  } catch {
    return null;
  }
}

/** True for platform hosts; agency hosts must be active with the admin portal enabled. */
export async function isAllowedReturnOrigin(admin: any, origin: string): Promise<boolean> {
  const host = new URL(origin).hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (STATIC_HOST_RULES.some((rule) => rule(host))) return true;
  const { data } = await admin
    .from("agency_public_domains")
    .select("id")
    .eq("hostname", host)
    .eq("is_active", true)
    .eq("admin_portal_enabled", true)
    .limit(1);
  return Array.isArray(data) && data.length > 0;
}

export function buildReturnUrl(origin: string | null, status: "success" | "error" | "denied", reason?: string): string {
  const u = new URL(RETURN_PATH, origin || DEFAULT_RETURN_ORIGIN);
  u.searchParams.set("status", status);
  if (reason) u.searchParams.set("reason", reason.slice(0, 60));
  return u.toString();
}
