import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { useDocumentExpiryRadar } from "@/hooks/useTravelerVisas";
import {
  birthdayWindowMonths,
  documentsExpiringSoon,
  upcomingBirthdays,
  weekStartIso,
  type BirthdayClient,
} from "@/lib/weeklySummary";

/** Resumo do primeiro acesso da semana: aniversariantes e documentos a vencer. */
export function useWeeklySummary() {
  const { user } = useAuth();
  const { agencyOwnerId, isLoading: ownerLoading } = useAgencyOwnerId();
  const queryClient = useQueryClient();
  const weekStart = weekStartIso();
  const viewKey = ["weekly-summary-view", user?.id, weekStart];

  const { data: alreadyViewed } = useQuery({
    queryKey: viewKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("weekly_summary_views")
        .select("week_start")
        .eq("user_id", user!.id)
        .eq("week_start", weekStart)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user?.id,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const pending = !!user?.id && alreadyViewed === false;

  const { data: birthdayClients = [], isSuccess: birthdaysReady } = useQuery({
    queryKey: ["weekly-summary-birthdays", user?.id, agencyOwnerId, weekStart],
    queryFn: async (): Promise<BirthdayClient[]> => {
      const { data, error } = await supabase
        .from("clients")
        .select("id, name, phone, birthday_day, birthday_month, birthday_year")
        .eq("user_id", agencyOwnerId!)
        .in("birthday_month", birthdayWindowMonths())
        .not("birthday_day", "is", null)
        .limit(2000);
      if (error) throw error;
      return (data ?? []) as BirthdayClient[];
    },
    enabled: pending && !!agencyOwnerId && !ownerLoading,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { data: allDocuments = [], isSuccess: documentsReady } = useDocumentExpiryRadar({ enabled: pending });

  const birthdays = useMemo(() => upcomingBirthdays(birthdayClients), [birthdayClients]);
  const documents = useMemo(() => documentsExpiringSoon(allDocuments), [allDocuments]);

  const markViewed = useMutation({
    mutationFn: async () => {
      if (!user?.id) return;
      const { error } = await supabase
        .from("weekly_summary_views")
        .upsert({ user_id: user.id, week_start: weekStart }, { onConflict: "user_id,week_start", ignoreDuplicates: true });
      if (error) throw error;
    },
    // Mesmo se a gravação falhar, não reabre nesta sessão.
    onMutate: () => queryClient.setQueryData(viewKey, true),
  });

  const ready = birthdaysReady && documentsReady;
  return {
    shouldShow: pending && ready && (birthdays.length > 0 || documents.length > 0),
    birthdays,
    documents,
    markViewed: markViewed.mutate,
  };
}
