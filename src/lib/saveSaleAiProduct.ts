import { supabase } from "@/integrations/supabase/client";
import { finalizeProductCommission } from "@/lib/supplierCommissionRules";
import type { SaleProductFormData } from "@/types/financial";

/** Retry only the same user-reviewed product ID on the same sale; no new financial records on an ambiguous retry. */
export async function saveSaleAiProduct(
  create: (data: SaleProductFormData & { saleId: string; id: string }) => Promise<unknown>,
  saleId: string,
  id: string,
  data: SaleProductFormData,
) {
  try {
    await create({ ...finalizeProductCommission(data), saleId, id });
  } catch (error) {
    // If the response was lost after commit, the existing write is authoritative. RLS still applies.
    const result = await supabase.from("sale_products").select("id").eq("id", id).eq("sale_id", saleId).maybeSingle();
    if (result.error || !result.data) throw error;
  }
}
