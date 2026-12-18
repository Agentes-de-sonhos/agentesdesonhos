import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { clientAreaAuthBody, readClientAreaToken } from "@/lib/clientAreaAccess";

export type ClientAreaRequestStage = "sent" | "reviewing" | "quoted";

export interface ClientAreaRequest {
  id: string;
  created_at: string;
  service_key: string;
  service_label: string | null;
  destination: string | null;
  stage: ClientAreaRequestStage;
  /** Caminho do orçamento publicado pela agência, no próprio site. */
  quote_path?: string | null;
  /** Linhas dos itens quando o pedido veio da cesta "Minha Viagem". */
  items: string[];
}

export const REQUEST_STAGE_LABEL: Record<ClientAreaRequestStage, string> = {
  sent: "Enviada",
  reviewing: "Em análise pela agência",
  quoted: "Orçamento disponível",
};

/** "Minhas solicitações": o servidor devolve só os pedidos do cliente da sessão. */
export function useClientAreaRequests({ hostname, enabled }: { hostname: string; enabled: boolean }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [requests, setRequests] = useState<ClientAreaRequest[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setStatus("loading");
    void (async () => {
      const token = readClientAreaToken(hostname);
      if (!token) return;
      try {
        const { data } = await supabase.functions.invoke("client-area-auth", {
          body: clientAreaAuthBody("requests", hostname, { token }),
        });
        if (cancelled) return;
        if (Array.isArray((data as any)?.requests)) {
          setRequests((data as any).requests as ClientAreaRequest[]);
          setStatus("ready");
        } else {
          setStatus("error");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, [hostname, enabled]);

  return { status, requests };
}
