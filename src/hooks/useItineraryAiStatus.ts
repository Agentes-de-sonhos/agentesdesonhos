import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** Whether this account may open the itinerary conversation (plan, access and team permission). */
export function useItineraryAiStatus() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["itinerary-ai-status", user?.id], enabled: !!user, staleTime: 5 * 60_000, refetchOnWindowFocus: false, retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("itinerary-ai-compose", { body: { mode: "status" } });
      if (error) throw error;
      return data as { eligible: boolean };
    },
  });
}
