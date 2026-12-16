import { supabase } from "@/integrations/supabase/client";
import { mapQuoteServiceToTripService } from "@/utils/quoteToTrip";
import type { QuoteService } from "@/types/quote";
import { validateWalletDraft, type WalletDraft } from "../../supabase/functions/wallet-ai-compose/draft";
export { validateWalletDraft, walletMissing } from "../../supabase/functions/wallet-ai-compose/draft";
export type { WalletDraft, WalletItem } from "../../supabase/functions/wallet-ai-compose/draft";

/** Convert a selected quote without creating a wallet or importing commercial totals. */
export function quoteToWalletDraft(quote: { destination: string; start_date: string; end_date: string }, services: QuoteService[]): WalletDraft {
  return validateWalletDraft({ ...quote, questions: [], services: [...services].sort((a,b)=>(a.order_index || 0)-(b.order_index || 0)).map(s => {
    const mapped = mapQuoteServiceToTripService(s);
    if (!mapped) throw new Error("Um serviço do orçamento não pôde ser convertido. Revise no orçamento antes de importar.");
    const data = JSON.parse(JSON.stringify(mapped.data)) as Record<string, unknown>;
    if (mapped.type === "car_rental") data.reservation_status = "";
    return { id:`quote-${s.id}`,type:mapped.type,data,label:s.option_label || "Serviço do orçamento",summary:"Importado do orçamento; confirme os dados operacionais com o voucher.",source_ids:[] };
  }) });
}
export type WalletSavePlan = { tripId: string | null; serviceIds: Record<string,string>; filePaths: Record<string,string>; uploaded: Set<string> };
export function newWalletSavePlan(): WalletSavePlan { return {tripId:null,serviceIds:{},filePaths:{},uploaded:new Set()}; }
/** Stable IDs and upload paths let an explicit retry resume this same wallet. */
export async function saveWalletServices(plan: WalletSavePlan, draft: WalletDraft, files: Map<string,File>, userId: string) {
  if (!plan.tripId) throw new Error("Carteira não criada.");
  for (const service of draft.services) for (const source of service.source_ids) {
    const file=files.get(source); if(!file) throw new Error("Um arquivo da prévia não está mais disponível. Revise os anexos.");
    if(plan.uploaded.has(source)) continue;
    const extension=file.name.split(".").pop()?.toLowerCase();
    if(!extension || !["pdf","txt","jpg","jpeg","png","webp"].includes(extension)) throw new Error("Formato de anexo inválido.");
    plan.filePaths[source] ||= `${userId}/${plan.tripId}/${crypto.randomUUID()}.${extension}`;
    const {error}=await supabase.storage.from("vouchers").upload(plan.filePaths[source],file,{upsert:true});
    if(error) throw error;
    plan.uploaded.add(source);
  }
  const rows=draft.services.map((s,i)=>{
    plan.serviceIds[s.id] ||= crypto.randomUUID();
    const attachments=s.source_ids.map(id=>({url:plan.filePaths[id],name:files.get(id)!.name}));
    return {id:plan.serviceIds[s.id],trip_id:plan.tripId!,service_type:s.type,service_data:s.data,order_index:i,
      voucher_url:attachments[0]?.url || null,voucher_name:attachments[0]?.name || null,attachments};
  });
  const {error}=await supabase.from("trip_services").upsert(rows,{onConflict:"id",ignoreDuplicates:true});
  if(error) throw error;
  return rows.length;
}
