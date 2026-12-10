import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ensurePermission, PermissionDeniedError } from '@/hooks/usePermissions';
import { toast } from 'sonner';
export function useIncomeActions() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ id, values }: { id: string; values: Record<string, any> }) => {
    if (!ensurePermission('financial.commissions.manage')) throw new PermissionDeniedError();
    const { error } = await supabase.from('sale_products').update(values).eq('id', id).select('id').single();
    if (error) throw error;
  }, onSuccess: async () => {
    // Keep the form pending until active financial lists have refreshed.
    await Promise.all(['income_entries', 'sale_products', 'commissions-receivable', 'sales']
      .map(key => qc.invalidateQueries({ queryKey: [key] })));
    toast.success('Dados da entrada atualizados');
  }, onError: () => toast.error('Não foi possível salvar. Seus dados foram mantidos; tente novamente.') });
}
