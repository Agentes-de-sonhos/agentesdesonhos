import { supabase } from "@/integrations/supabase/client";
import { getQuoteOptionLabel } from "@/lib/quoteOptionLabel";
import type { PendingService } from "@/lib/quoteAiPending";

/**
 * "Criar com IA": grava os serviços aprovados na prévia direto no orçamento recém-criado,
 * na ordem da prévia, com papéis (obrigatório/opcional/alternativa) e grupos de escolha.
 * Retorna quantos serviços foram gravados.
 */
export async function persistAiServices(quoteId: string, list: PendingService[]): Promise<number> {
  const groupIds = new Map<string, string>();
  let ok = 0;
  for (const [i, svc] of list.entries()) {
    let gid: string | null = null;
    if (svc.selection_mode === "alternative") {
      const k = svc.group_key || "alternativas";
      gid = groupIds.get(k) ?? null;
      if (!gid) {
        const { data: g, error } = await supabase.from("quote_service_choice_groups").insert({
          quote_id: quoteId, user_id: "00000000-0000-0000-0000-000000000000",
          title: (svc.group_title || "Escolha uma opção").slice(0, 120), group_type: "alternative",
          min_select: 1, max_select: 1, order_index: groupIds.size,
        } as any).select("id").single();
        if (error) throw error;
        gid = (g as any).id; groupIds.set(k, gid!);
      }
    }
    const { error } = await supabase.from("quote_services").insert({
      quote_id: quoteId, service_type: svc.service_type, service_data: svc.service_data as any,
      amount: Number(svc.amount) || 0, order_index: i,
      option_label: getQuoteOptionLabel(svc as any) || null, description: svc.description ?? null,
      image_urls: Array.isArray(svc.image_urls) ? svc.image_urls.slice(0, 10) : [],
      ...(svc.selection_mode ? { selection_mode: svc.selection_mode, choice_group_id: gid } : {}),
    } as any);
    if (error) throw error;
    ok++;
  }
  return ok;
}
