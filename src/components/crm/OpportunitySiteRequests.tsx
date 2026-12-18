import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FileText, Globe, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { usePermissions } from "@/hooks/usePermissions";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { groupTripItemLines, tripItemsFromDetails } from "@/lib/tripCart";

/**
 * Pedidos recebidos pelo site ligados a este atendimento. A cesta "Minha
 * Viagem" chega como um único pedido; aqui os itens aparecem separados por
 * tipo e viram um orçamento em rascunho (um serviço a completar por item).
 * Leitura protegida pela regra de acesso da agência; a criação do orçamento
 * passa pela função do banco, que confere quem está pedindo.
 */
interface SiteRequestRow {
  id: string;
  created_at: string;
  service_label: string | null;
  destination: string | null;
  summary: string | null;
  notes: string | null;
  details: Record<string, unknown> | null;
  offer_id: string | null;
  converted_quote_id: string | null;
}

/** Resumo de um pedido avulso, sem o prefixo técnico do formulário. */
export function siteRequestSummary(summary: string | null): string {
  return (summary ?? "").replace(/^Serviços solicitados: [^|]*\|\s*/, "").trim();
}

export function OpportunitySiteRequests({ opportunityId, onNavigate }: {
  opportunityId: string;
  /** Fecha o painel do atendimento antes de abrir o editor de orçamento. */
  onNavigate?: () => void;
}) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const nav = useAdminNav();
  const { can } = usePermissions();
  const key = ["opportunity-site-requests", opportunityId];

  const { data: requests = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("agency_site_requests")
        .select("id, created_at, service_label, destination, summary, notes, details, offer_id, converted_quote_id")
        .eq("opportunity_id", opportunityId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(10);
      if (error) throw error;
      return (data ?? []) as SiteRequestRow[];
    },
  });

  const convert = useMutation({
    mutationFn: async (requestId: string) => {
      const { data, error } = await (supabase as any).rpc("create_quote_from_site_request", { p_request_id: requestId });
      if (error) throw new Error("Não foi possível gerar o orçamento agora. Tente novamente.");
      if (data?.error) throw new Error(String(data.error));
      return data as { quote_id: string; existing: boolean };
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: ["quotes"] });
      toast.success(r.existing ? "Abrindo o orçamento já criado." : "Orçamento criado como rascunho. Complete os valores de cada item.");
      onNavigate?.();
      navigate(nav.quote(r.quote_id));
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (!requests.length) return null;
  const canQuote = can("quotes.edit") && can("quotes.create");

  return (
    <>
    <section data-testid="opportunity-site-requests">
      <div className="mb-3 flex items-center gap-2">
        <Globe className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Pedido pelo site</h3>
      </div>
      <div className="space-y-3">
      {requests.map((r) => {
        const groups = groupTripItemLines(tripItemsFromDetails(r.details));
        const single = siteRequestSummary(r.summary);
        return (
          <div key={r.id} className="rounded-xl border border-border/60 bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-foreground">{r.service_label || "Solicitação pelo site"}</p>
                <p className="text-xs text-muted-foreground">
                  Recebido em {format(new Date(r.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  {r.destination ? ` · ${r.destination}` : ""}
                </p>
              </div>
              {canQuote && (
                <Button
                  size="sm" variant={r.converted_quote_id ? "outline" : "default"}
                  disabled={convert.isPending} onClick={() => convert.mutate(r.id)}
                >
                  {convert.isPending && convert.variables === r.id
                    ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    : <FileText className="mr-1.5 h-4 w-4" />}
                  {r.converted_quote_id ? "Abrir orçamento" : "Gerar orçamento"}
                </Button>
              )}
            </div>

            {groups.length > 0 ? (
              <div className="mt-3 space-y-3">
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {g.label}{g.items.length > 1 ? ` (${g.items.length})` : ""}
                    </p>
                    <ul className="mt-1 space-y-1">
                      {g.items.map((item, i) => (
                        <li key={i} className="break-words text-sm text-foreground">{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : single ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-foreground">{single}</p>
            ) : null}

            {r.notes && (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                Observações do cliente: {r.notes}
              </p>
            )}
          </div>
        );
      })}
      </div>
    </section>
    <Separator />
    </>
  );
}
