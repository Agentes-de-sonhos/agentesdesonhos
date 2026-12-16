import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type AppRole = "admin" | "agente" | "promotor" | "fornecedor";

export function useUserRole() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [recovering, setRecovering] = useState(false);

  const { data: role = null, isLoading: loading, refetch } = useQuery({
    queryKey: ["user-role", user?.id],
    queryFn: async ({ signal }) => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .abortSignal(signal);

      if (error) {
        console.error("Error fetching user role:", error);
        return null;
      }
      if (data && data.length > 0) {
        const hasAdmin = data.some((r) => r.role === "admin");
        return (hasAdmin ? "admin" : data[0].role) as AppRole;
      }
      return "agente" as AppRole;
    },
    enabled: !!user,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const isAdmin = role === "admin";
  const isAgente = role === "agente";
  const isFornecedor = role === "fornecedor";

  const retryInitialLoad = async () => {
    setRecovering(true);
    try {
      await queryClient.cancelQueries({ queryKey: ["user-role", user?.id], exact: true });
      return await refetch();
    } finally {
      setRecovering(false);
    }
  };

  return { role, loading: loading || recovering, isAdmin, isAgente, isFornecedor, refetch, retryInitialLoad };
}
