import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type SupplierRow = {
  id: string;
  name: string;
  category: string | null;
  logo_url: string | null;
  owner_agency_id: string | null;
};

export function useFinancialSuppliers(agencyId: string | null | undefined, enabled = true) {
  // Suppliers visible to this agency: global (owner null) + their own + any referenced via operator_id
  return useQuery({
    queryKey: ["my_suppliers", agencyId],
    enabled: enabled && !!agencyId,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      // 1) suppliers the agency owns (any status — they see their own)
      const ownedQ = supabase
        .from("tour_operators")
        .select("id, name, category, logo_url, owner_agency_id")
        .eq("owner_agency_id", agencyId!);

      // 2) suppliers referenced by this agency's sale_products
      const referencedQ = supabase
        .from("sale_products")
        .select("operator_id")
        .eq("user_id", agencyId!)
        .not("operator_id", "is", null);

      // 3) suppliers with configured terms
      const termsQ = supabase
        .from("agency_supplier_terms")
        .select("operator_id")
        .eq("agency_id", agencyId!);

      const [owned, refs, terms] = await Promise.all([ownedQ, referencedQ, termsQ]);
      if (owned.error) throw owned.error;
      if (refs.error) throw refs.error;
      if (terms.error) throw terms.error;

      const refIds = new Set<string>();
      (refs.data || []).forEach((r: any) => r.operator_id && refIds.add(r.operator_id));
      (terms.data || []).forEach((r: any) => r.operator_id && refIds.add(r.operator_id));
      // Remove already-owned ids
      (owned.data || []).forEach((r: any) => refIds.delete(r.id));

      let referenced: SupplierRow[] = [];
      if (refIds.size > 0) {
        const { data, error } = await supabase
          .from("tour_operators")
          .select("id, name, category, logo_url, owner_agency_id")
          .in("id", Array.from(refIds))
          .or(`owner_agency_id.is.null,owner_agency_id.eq.${agencyId}`);
        if (error) throw error;
        referenced = (data || []) as SupplierRow[];
      }

      const combined: SupplierRow[] = [...(owned.data || []) as SupplierRow[], ...referenced];
      // Dedup
      const seen = new Set<string>();
      const dedup = combined.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
      dedup.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      return dedup;
    },
  });
}
