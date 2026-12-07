import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** true quando o teste grátis da conta (ou da conta principal) acabou sem assinatura. */
export function useTrialAccessBlocked() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["trial-access-blocked", user?.id],
    enabled: !!user,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("trial_access_blocked");
      if (error) throw error;
      return data === true;
    },
  });
  return { blocked: query.data === true, loading: !!user && query.isLoading };
}
