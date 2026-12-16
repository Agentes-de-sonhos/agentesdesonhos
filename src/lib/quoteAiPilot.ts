import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * Piloto "Montar orçamento com IA".
 * Os modais legados aparecem só na prévia e com legacyEligible=true; o chat usa eligible.
 * O servidor valida acesso e cota; o chat não depende de lista individual.
 */
export const QUOTE_AI_PILOT_KEY = "quote_ai_pilot";

export function isPilotPreviewHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || /^id-preview--[0-9a-f-]+\.lovable\.app$/i.test(host)
    || /\.lovableproject\.com$/i.test(host);
}

/** Visível só em host de preview + confirmação do servidor (allowlist). Flag local é opcional/ignorada. */
export function isQuoteAiPilotEnabled(opts: { host: string; eligible: boolean | undefined }): boolean {
  return isPilotPreviewHost(opts.host) && opts.eligible === true;
}

export function readQuoteAiPilotFlag(): string | null {
  try { return window.localStorage.getItem(QUOTE_AI_PILOT_KEY); } catch { return null; }
}

/** O novo chat é liberado pelo servidor, sem restrição de host ou lista individual. */
export function isQuoteAiBetaEnabled(eligible: boolean | undefined): boolean {
  return eligible === true;
}

function useQuoteAiStatus() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["quote-ai-pilot-status", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("quote-ai-compose", { body: { mode: "status" } });
      if (error) return null;
      return data as { eligible?: boolean; legacyEligible?: boolean } | null;
    },
  });
  return user ? data : null;
}

export function useQuoteAiBeta(): boolean {
  return isQuoteAiBetaEnabled(useQuoteAiStatus()?.eligible);
}

/** Os modais antigos continuam isolados na prévia e na lista original. */
export function useQuoteAiPilot(): boolean {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const data = useQuoteAiStatus();
  return isQuoteAiPilotEnabled({ host, eligible: data?.legacyEligible });
}
