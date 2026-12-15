import { supabase } from "@/integrations/supabase/client";

export const DEFAULT_DEACTIVATION_NOTICE = "Sua conta foi desativada. Entre em contato com o suporte.";
export const DEACTIVATION_NOTICE_MAX = 500;

export class AccountDisabledError extends Error {
  constructor(notice: string) {
    super(notice);
    this.name = "AccountDisabledError";
  }
}

/** Call only after authentication; custom notice is fetched for auth.uid(), never an input user ID. */
export async function getInactiveAccountNotice(userId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("my_account_access_status" as never);
    if (!error && data && typeof data === "object" && "active" in data) {
      const info = data as { active: unknown; notice?: unknown };
      if (info.active === false) {
        return typeof info.notice === "string" && info.notice.trim() ? info.notice : DEFAULT_DEACTIVATION_NOTICE;
      }
      if (info.active === true) return null;
    }
  } catch { /* Keep the legacy status check if the new RPC is not available. */ }
  const { data: isActive } = await supabase.rpc("is_user_active", { _user_id: userId });
  return isActive === false ? DEFAULT_DEACTIVATION_NOTICE : null;
}
