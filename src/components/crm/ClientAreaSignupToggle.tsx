import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { effectiveSelfSignup } from "@/lib/tripCart";

/**
 * Chave da agência: permitir que visitantes criem a própria conta na Área do
 * Cliente do site. Só o titular vê e altera (a regra de acesso é do banco).
 */
export function ClientAreaSignupToggle({ agencyOwnerId }: { agencyOwnerId: string | null }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isOwner = !!user?.id && user.id === agencyOwnerId;
  const key = ["client-area-settings", agencyOwnerId];

  const { data: enabled = false, isLoading } = useQuery({
    queryKey: key,
    enabled: isOwner,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agency_client_area_settings")
        .select("self_signup_enabled")
        .eq("agency_id", agencyOwnerId as string)
        .maybeSingle();
      if (error) throw error;
      // Sem escolha gravada vale o padrão da agência (o mesmo do servidor).
      return effectiveSelfSignup(agencyOwnerId, data ? data.self_signup_enabled : null);
    },
  });

  const save = useMutation({
    mutationFn: async (next: boolean) => {
      const { error } = await supabase.from("agency_client_area_settings").upsert(
        { agency_id: agencyOwnerId as string, self_signup_enabled: next, updated_at: new Date().toISOString() },
        { onConflict: "agency_id" },
      );
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => {
      queryClient.setQueryData(key, next);
      toast.success(next ? "Clientes já podem criar conta no seu site." : "Criação de conta pelo site desligada.");
    },
    onError: () => toast.error("Não foi possível salvar. Tente novamente."),
  });

  if (!isOwner) return null;

  return (
    <div className="mt-4 flex items-start justify-between gap-4 border-t border-border/60 pt-4" data-testid="client-area-signup-toggle">
      <div>
        <Label htmlFor="ca-self-signup" className="text-sm font-medium text-foreground">
          Permitir que clientes criem conta no site
        </Label>
        <p className="mt-1 text-xs text-muted-foreground">
          Vale para toda a agência. O visitante confirma o e-mail por código e aparece aqui como “Cadastro pelo site”.
        </p>
      </div>
      <Switch
        id="ca-self-signup"
        checked={enabled}
        disabled={isLoading || save.isPending}
        onCheckedChange={(v) => save.mutate(v)}
      />
    </div>
  );
}
