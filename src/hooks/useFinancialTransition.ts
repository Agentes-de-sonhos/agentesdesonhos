import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
export function useFinancialTransition() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ['financial-transition', user?.id];
  const state = useQuery({ queryKey: key, enabled: !!user, staleTime: 5 * 60_000, refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('financial_transition_state');
      if (error) throw error;
      return data as { legacy: boolean; dismissed: boolean };
    },
  });
  const dismiss = useMutation({ mutationFn: async () => {
    if (!user) throw new Error('Autenticação necessária');
    const { error } = await supabase.from('financial_transition_views').upsert({ user_id: user.id });
    if (error) throw error;
  }, onSuccess: () => qc.invalidateQueries({ queryKey: key }), onError: () => toast.error('Não foi possível salvar sua confirmação. Tente novamente.') });
  return { legacy: state.data?.legacy ?? false, showNotice: !!state.data?.legacy && !state.data.dismissed,
    dismiss: () => dismiss.mutate(), dismissing: dismiss.isPending, isLoading: state.isLoading };
}
