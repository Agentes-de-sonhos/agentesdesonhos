import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type PackageAction = "check" | "conditions" | "unavailable" | "accept" | "book" | "receipt";

export const packageNextAction: Record<string, string> = {
  checking: "Conferir preço e disponibilidade",
  waiting_client: "Aguardando cliente",
  book_supplier: "Cliente aceitou · confirmar com fornecedor",
  unavailable: "Indisponível · buscar alternativa",
  waiting_receipt: "Reservado · aguardando sinal",
  in_operation: "Em Operações",
};

export function useSitePackageOperations(fileId: string | undefined, enabled: boolean) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const status = useQuery({
    queryKey: ["site-package-operations", user?.id, fileId],
    enabled: !!fileId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("site_package_operations_status" as never, { _file_id: fileId } as never);
      if (error) throw error;
      return data as unknown as { enabled: boolean; next_action: string | null };
    },
    retry: false,
  });
  const apply = useMutation({
    mutationFn: async ({ action, amount, supplier, reason, expectedReceived }: {
      action: PackageAction; amount?: number; supplier?: string; reason?: string; expectedReceived?: number;
    }) => {
      if (!fileId) throw new Error("Reserva não encontrada.");
      const { data, error } = await supabase.rpc("site_package_operations_apply" as never, {
        _file_id: fileId, _action: action, _amount: amount ?? null,
        _supplier: supplier ?? null, _reason: reason ?? null, _expected_received: expectedReceived ?? null,
      } as never);
      if (error) throw error;
      return data as string | null;
    },
    onSuccess: async () => {
      await Promise.all(["travel-file", "travel-files-page", "travel-files-summary", "opportunities", "operations",
        "operation-services", "sales", "sale_products", "income_entries", "client-sales"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
    },
  });
  return { status, apply, owner: user?.id };
}

export function parsePackageAmount(input: string): number | undefined {
  const clean = input.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(clean) &&
      !/^\d+\.\d{1,2}$/.test(clean)) return undefined;
  const amount = Number(clean.includes(",") || /^\d{1,3}(?:\.\d{3})+$/.test(clean)
    ? clean.replace(/\./g, "").replace(",", ".") : clean);
  return Number.isFinite(amount) ? amount : undefined;
}

export const formatPackageAmount = (amount: number, currency: string) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(amount);
