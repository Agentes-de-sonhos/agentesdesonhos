import { useCallback, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type RequestState = "idle" | "submitting" | "success" | "error";

function sessionHash(hostname: string): string {
  const key = `agency-site-session:${hostname}`;
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const fresh = crypto.randomUUID().replace(/-/g, "");
    localStorage.setItem(key, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID().replace(/-/g, "");
  }
}

function readUtm(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const params = new URLSearchParams(window.location.search);
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
      const value = params.get(key);
      if (value) out[key] = value.slice(0, 120);
    }
  } catch {
    /* ignore */
  }
  return out;
}

/**
 * Secure submission of a white-label site request.
 * The tenant is derived from the hostname ON THE SERVER — the browser never
 * chooses an agency_id/user_id, and never writes to clients/opportunities.
 */
export function useAgencySiteRequest(hostname: string) {
  const [state, setState] = useState<RequestState>("idle");
  const [error, setError] = useState<string | null>(null);
  const cartAttempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const openedAt = useRef<number>(Date.now());
  const session = useMemo(() => sessionHash(hostname), [hostname]);

  const submit = useCallback(
    async (payload: Record<string, unknown>, options?: { confirmBagagemGroup?: boolean; confirmInnovatiGroup?: boolean; signedInCart?: { hostname: string; token: string; items: unknown[] } }) => {
      if (hostname.endsWith(".preview.local") || (
        options?.confirmInnovatiGroup &&
        (typeof window === "undefined" || !["innovati.tur.br", "www.innovati.tur.br"].includes(window.location.hostname)
          || hostname !== window.location.hostname)
      )) {
        setError("Prévia para revisão: nenhum dado será enviado.");
        setState("error");
        return { error: true as const };
      }
      setState("submitting");
      setError(null);
      try {
        const cart = options?.signedInCart;
        const fingerprint = cart ? JSON.stringify([cart.hostname, cart.items, payload.notes]) : null;
        if (fingerprint !== null && cartAttempt.current?.fingerprint !== fingerprint) {
          cartAttempt.current = { fingerprint, key: `${crypto.randomUUID()}:${Date.now().toString(36)}` };
        }
        const idempotencyKey = cart ? cartAttempt.current!.key : `${session}:${Date.now().toString(36)}`;
        const { data, error: fnError } = await supabase.functions.invoke(cart ? "client-area-auth" : "submit-agency-site-request", {
          body: cart ? {
            action: "cart_submit", hostname: cart.hostname, token: cart.token, items: cart.items,
            notes: payload.notes, consent: payload.consent,
            idempotency_key: idempotencyKey,
          } : {
            ...payload,
            hostname,
            session_id: session,
            idempotency_key: idempotencyKey,
            source_url: typeof window !== "undefined" ? window.location.href.slice(0, 500) : null,
            elapsed_ms: Date.now() - openedAt.current,
            utm: readUtm(),
          },
        });
  
        const result = (data ?? {}) as {
          error?: string;
          success?: boolean;
          duplicate?: boolean;
          request_id?: string;
          trace?: string;
        };
  
        if (fnError) {
          setState("error");
          // Em respostas non-2xx o corpo vem em fnError.context (FunctionsHttpError):
          // é ali que está a mensagem específica de campo inválido e o código de rastreio.
          let body: { error?: string; trace?: string } = {};
          try {
            const ctx = (fnError as unknown as { context?: Response }).context;
            if (ctx && typeof ctx.clone === "function") body = await ctx.clone().json();
          } catch {
            /* corpo não-JSON: mantém a mensagem amigável */
          }
          setError(
            body.error ??
              result.error ??
              "Não foi possível enviar sua solicitação agora. Tente novamente em instantes.",
          );
          console.error("[agency-site-request] falha no envio", {
            trace: body.trace ?? result.trace ?? null,
            detail: fnError.message,
          });
          return { error: true as const };
        }
  
        if (result.error || result.success !== true) {
          setState("error");
          setError(result.error ?? "Não foi possível confirmar o envio da sua solicitação. Tente novamente em instantes.");
          return { error: true as const };
        }
  
        let groupAccessUrl: string | undefined;
        if (options?.confirmBagagemGroup || options?.confirmInnovatiGroup) {
          if (!result.request_id) throw new Error("Missing request receipt");
          // This RPC returns only the invite after validating receipt, session,
          // tenant, consent and both CRM links. No CRM details reach the browser.
          const confirm = await supabase.rpc(options.confirmInnovatiGroup ? "confirm_innovati_opportunity_group" : "confirm_bagagem_opportunity_group", {
            p_request_id: result.request_id,
            p_session_id: session,
          });
          if (confirm.error || typeof confirm.data !== "string" || !confirm.data) {
            setState("error");
            setError("Não foi possível confirmar o acesso ao grupo agora. Tente novamente em instantes.");
            return { error: true as const };
          }
          groupAccessUrl = confirm.data;
        }
        setState("success");
        return { success: true as const, duplicate: result.duplicate === true, group_access_url: groupAccessUrl };
      } catch {
        setState("error");
        setError("Não foi possível enviar sua solicitação agora. Verifique sua conexão e tente novamente.");
        return { error: true as const };
      }
    },
    [hostname, session],
  );

  const reset = useCallback(() => {
    setState("idle");
    setError(null);
    openedAt.current = Date.now();
  }, []);

  return { state, error, submit, reset };
}
