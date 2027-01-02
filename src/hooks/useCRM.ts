import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { useToast } from "@/hooks/use-toast";
import { awardGamificationPoints, POINTS_CONFIG } from "@/lib/gamification";
import type { Client, Opportunity, OpportunityStage, SalesGoal, ClientStatus } from "@/types/crm";
import { ensurePermission, ensureStagePermission, denyAction } from "@/hooks/usePermissions";
import { withOpportunityQuoteValue, type OpportunityQuoteValue } from "@/lib/opportunityQuoteValue";
import { logTeamAction } from "@/lib/audit";

export function useClients() {
  const { user } = useAuth();
  const { agencyOwnerId } = useAgencyOwnerId();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["clients", agencyOwnerId, user?.id],
    queryFn: async () => {
      if (!user || !agencyOwnerId) return [];
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("user_id", agencyOwnerId)
        .order("name", { ascending: true })
        .limit(500);
      if (error) throw error;
      return data as Client[];
    },
    enabled: !!user && !!agencyOwnerId,
    staleTime: 2 * 60 * 1000,
  });

  const createClientMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      email?: string | null;
      phone?: string | null;
      city?: string | null;
      notes?: string | null;
      status?: ClientStatus;
      travel_preferences?: string | null;
      internal_notes?: string | null;
      birthday_day?: number | null;
      birthday_month?: number | null;
      birthday_year?: number | null;
    }) => {
      if (!ensurePermission('clients.create')) denyAction();
      if (!user) throw new Error("Not authenticated");
      const ownerId = agencyOwnerId || user.id;
      const normalizedEmail = data.email ? data.email.trim().toLowerCase() : null;
      if (normalizedEmail) {
        const { data: existing } = await supabase
          .from("clients")
          .select("id")
          .eq("user_id", ownerId)
          .eq("email", normalizedEmail)
          .maybeSingle();
        if (existing) {
          const err: any = new Error("Já existe um cliente cadastrado com este e-mail.");
          err.code = "DUPLICATE_EMAIL";
          throw err;
        }
      }
      const { data: result, error } = await supabase
        .from("clients")
        .insert({
          ...data,
          email: normalizedEmail,
          user_id: ownerId,
          status: data.status || "lead",
        })
        .select()
        .single();
      if (error) {
        if ((error as any).code === "23505") {
          const err: any = new Error("Já existe um cliente cadastrado com este e-mail.");
          err.code = "DUPLICATE_EMAIL";
          throw err;
        }
        throw error;
      }
      return result as Client;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-search"] });
      queryClient.invalidateQueries({ queryKey: ["clients-paged"] });
      queryClient.invalidateQueries({ queryKey: ["clients-total"] });
      queryClient.invalidateQueries({ queryKey: ["clients-phone-index"] });
      toast({ title: "Cliente criado com sucesso" });
      if (result?.id) awardGamificationPoints(result.user_id, POINTS_CONFIG.create_client, "create_client", result.id);
      if (result?.id) logTeamAction({ action: 'client.create', entity_type: 'client', entity_id: result.id, details: { name: result.name } });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      const aborted = error?.name === "AbortError" || /abort/i.test(String(error?.message || ""));
      toast({ title: "Erro ao criar cliente", description: aborted ? "A conexão foi interrompida antes de concluir. Tente novamente." : error.message, variant: "destructive" });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Client> & { id: string }) => {
      if (!ensurePermission('clients.edit')) denyAction();
      const payload: any = { ...data };
      if (Object.prototype.hasOwnProperty.call(payload, "email")) {
        payload.email = payload.email ? String(payload.email).trim().toLowerCase() : null;
      }
      if (payload.email) {
        const ownerId = agencyOwnerId || user?.id;
        const { data: existing } = await supabase
          .from("clients")
          .select("id")
          .eq("user_id", ownerId)
          .eq("email", payload.email)
          .neq("id", id)
          .maybeSingle();
        if (existing) {
          const err: any = new Error("Já existe um cliente cadastrado com este e-mail.");
          err.code = "DUPLICATE_EMAIL";
          throw err;
        }
      }
      const { error } = await supabase.from("clients").update(payload).eq("id", id);
      if (error) {
        if ((error as any).code === "23505") {
          const err: any = new Error("Já existe um cliente cadastrado com este e-mail.");
          err.code = "DUPLICATE_EMAIL";
          throw err;
        }
        throw error;
      }
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-search"] });
      queryClient.invalidateQueries({ queryKey: ["clients-paged"] });
      queryClient.invalidateQueries({ queryKey: ["clients-total"] });
      queryClient.invalidateQueries({ queryKey: ["clients-phone-index"] });
      toast({ title: "Cliente atualizado" });
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      queryClient.invalidateQueries({ queryKey: ["operations"] });
      logTeamAction({ action: 'client.update', entity_type: 'client', entity_id: id });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao atualizar cliente", description: error.message, variant: "destructive" });
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!ensurePermission('clients.delete')) denyAction();
      const { error } = await supabase.from("clients").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-search"] });
      queryClient.invalidateQueries({ queryKey: ["clients-paged"] });
      queryClient.invalidateQueries({ queryKey: ["clients-total"] });
      queryClient.invalidateQueries({ queryKey: ["clients-phone-index"] });
      toast({ title: "Cliente excluído" });
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      queryClient.invalidateQueries({ queryKey: ["operations"] });
      logTeamAction({ action: 'client.delete', entity_type: 'client', entity_id: id });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao excluir cliente", description: error.message, variant: "destructive" });
    },
  });

  return {
    clients,
    isLoading,
    createClient: createClientMutation.mutateAsync,
    updateClient: updateClientMutation.mutateAsync,
    deleteClient: deleteClientMutation.mutateAsync,
    isCreating: createClientMutation.isPending,
  };
}

export function useClientDetails(clientId: string) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sales = [], isLoading: salesLoading } = useQuery({
    queryKey: ["client-sales", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("*")
        .eq("client_id", clientId)
        .order("sale_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!clientId,
  });

  const { data: opportunities = [], isLoading: oppsLoading } = useQuery({
    queryKey: ["client-opportunities", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Opportunity[];
    },
    enabled: !!clientId,
  });

  const { data: clientQuotes = [] } = useQuery({
    queryKey: ["client-quotes", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quotes")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!clientId,
  });

  const { data: clientItineraries = [] } = useQuery({
    queryKey: ["client-itineraries", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("itineraries")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!clientId,
  });

  const { data: clientTrips = [] } = useQuery({
    queryKey: ["client-trips", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trips")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!clientId,
  });

  const createTripMutation = useMutation({
    mutationFn: async (data: {
      destination: string;
      sale_amount: number;
      sale_date: string;
      client_name: string;
      start_date?: string | null;
      end_date?: string | null;
      trip_type?: string;
      trip_status?: string;
      commission?: number;
      payment_method?: string;
      include_in_billing?: boolean;
      notes?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("sales").insert({
        user_id: user.id,
        client_id: clientId,
        client_name: data.client_name,
        destination: data.destination,
        sale_amount: data.sale_amount,
        sale_date: data.sale_date,
        start_date: data.start_date || null,
        end_date: data.end_date || null,
        trip_type: data.trip_type || "past",
        trip_status: data.trip_status || "confirmed",
        commission: data.commission || 0,
        payment_method: data.payment_method || null,
        include_in_billing: data.include_in_billing ?? true,
        notes: data.notes || null,
        origin: "manual",
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-sales", clientId] });
      queryClient.invalidateQueries({ queryKey: ["sales-stats"] });
      toast({ title: "Viagem adicionada com sucesso" });
    },
    onError: (error) => {
      toast({ title: "Erro ao adicionar viagem", description: error.message, variant: "destructive" });
    },
  });

  const updateTripMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; [key: string]: any }) => {
      const { error } = await supabase.from("sales").update(data as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-sales", clientId] });
      queryClient.invalidateQueries({ queryKey: ["sales-stats"] });
      toast({ title: "Viagem atualizada" });
    },
    onError: (error) => {
      toast({ title: "Erro ao atualizar viagem", description: error.message, variant: "destructive" });
    },
  });

  const deleteTripMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sales").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-sales", clientId] });
      queryClient.invalidateQueries({ queryKey: ["sales-stats"] });
      toast({ title: "Viagem excluída" });
    },
    onError: (error) => {
      toast({ title: "Erro ao excluir viagem", description: error.message, variant: "destructive" });
    },
  });

  return {
    sales,
    opportunities,
    clientQuotes,
    clientItineraries,
    clientTrips,
    isLoading: salesLoading || oppsLoading,
    createTrip: createTripMutation.mutateAsync,
    updateTrip: updateTripMutation.mutateAsync,
    deleteTrip: deleteTripMutation.mutateAsync,
    isCreatingTrip: createTripMutation.isPending,
  };
}

export function useOpportunities() {
  const { user } = useAuth();
  const { agencyOwnerId } = useAgencyOwnerId();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: opportunities = [], isLoading } = useQuery({
    queryKey: ["opportunities", agencyOwnerId, user?.id],
    queryFn: async () => {
      if (!user || !agencyOwnerId) return [];
      const { data, error } = await supabase
        .from("opportunities")
        .select("*, client:clients(*)")
        .eq("user_id", agencyOwnerId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.map((o) => ({
        ...o,
        stage: o.stage as OpportunityStage,
        client: o.client as Client,
      })) as Opportunity[];
    },
    enabled: !!user && !!agencyOwnerId,
  });

  const { data: linkedQuotes = [], isLoading: quotesLoading, error: quoteValuesError } = useQuery({
    queryKey: ["quotes", "opportunity-values", agencyOwnerId, user?.id],
    enabled: !!user && !!agencyOwnerId,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const rows: OpportunityQuoteValue[] = [];
      let offset = 0;
      while (true) {
        const { data, error } = await supabase.from("quotes")
          .select("id, opportunity_id, total_amount, currency, created_at")
          .eq("user_id", agencyOwnerId!).not("opportunity_id", "is", null)
          .order("created_at", { ascending: false }).order("id", { ascending: false })
          .range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) break;
        rows.push(...data as OpportunityQuoteValue[]);
        offset += data.length;
      }
      return rows;
    },
  });

  const createOpportunityMutation = useMutation({
    mutationFn: async (data: {
      client_id: string;
      destination: string;
      start_date?: string | null;
      end_date?: string | null;
      passengers_count: number;
      adults_count: number;
      children_count: number;
      children_ages?: number[];
      estimated_value: number;
      notes?: string;
      follow_up_date?: string;
      assigned_team_member_id?: string | null;
    }) => {
      if (!ensurePermission('opportunities.create')) denyAction();
      if (!user) throw new Error("Not authenticated");
      // Resolve first stage (lowest position) for this agency (stages live under the master user_id)
      const { data: firstStage } = await supabase
        .from("pipeline_stages")
        .select("id, legacy_key")
        .eq("user_id", agencyOwnerId || user.id)
        .order("position", { ascending: true })
        .limit(1)
        .maybeSingle();
      const { data: result, error } = await supabase
        .from("opportunities")
        .insert({
          ...data,
          user_id: agencyOwnerId || user.id,
          stage: firstStage?.legacy_key || "new_contact",
          stage_id: firstStage?.id || null,
        })
        .select("*, client:clients(*)")
        .single();
      if (error) throw error;

      await supabase.from("opportunity_history").insert({
        opportunity_id: result.id,
        from_stage: null,
        to_stage: firstStage?.legacy_key || "new_contact",
      });

      return result as Opportunity;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      toast({ title: "Oportunidade criada" });
      if (user) awardGamificationPoints(user.id, POINTS_CONFIG.create_opportunity, "create_opportunity");
      logTeamAction({ action: 'opportunity.create', entity_type: 'opportunity', details: { destination: variables.destination } });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao criar oportunidade", description: error.message, variant: "destructive" });
    },
  });

  const updateOpportunityMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Opportunity> & { id: string }) => {
      if (!ensurePermission('opportunities.edit')) denyAction();
      const { error } = await supabase.from("opportunities").update(data).eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["sale_products"] });
      queryClient.invalidateQueries({ queryKey: ["income_entries"] });
      toast({ title: "Oportunidade atualizada" });
      logTeamAction({ action: 'opportunity.update', entity_type: 'opportunity', entity_id: id });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
    },
  });

  const updateStageMutation = useMutation({
    mutationFn: async ({
      id,
      fromStage,
      toStage,
      toStageId,
      fromStageId,
      fromStageLabel,
      toStageLabel,
    }: {
      id: string;
      fromStage: string;
      toStage: string;
      toStageId?: string;
      fromStageId?: string;
      fromStageLabel?: string;
      toStageLabel?: string;
    }) => {
      // Guards de permissão de etapa (origem + destino).
      // Master sempre passa; team member sem can_move recebe deny.
      if (toStageId && !ensureStagePermission('opportunities', toStageId, 'move')) denyAction();
      if (fromStageId && !ensureStagePermission('opportunities', fromStageId, 'move')) denyAction();
      const { error: updateError } = await supabase
        .from("opportunities")
        .update(toStageId ? { stage_id: toStageId } : { stage: toStage })
        .eq("id", id);
      if (updateError) throw updateError;

      const { error: historyError } = await supabase.from("opportunity_history").insert({
        opportunity_id: id,
        from_stage: fromStageLabel || fromStage,
        to_stage: toStageLabel || toStage,
      });
      if (historyError) throw historyError;
      return { id, fromStageLabel, toStageLabel };
    },
    onSuccess: (res) => {
      // Só reconcilia com o servidor quando não há outra movimentação em curso,
      // evitando que um recarregamento intermediário faça o cartão "pular".
      if (queryClient.isMutating({ mutationKey: ["reorder-opportunities"] }) <= 1) {
        queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      }
      queryClient.invalidateQueries({ queryKey: ["operations"] });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-search"] });
      queryClient.invalidateQueries({ queryKey: ["clients-paged"] });
      queryClient.invalidateQueries({ queryKey: ["clients-total"] });
      queryClient.invalidateQueries({ queryKey: ["clients-phone-index"] });
      queryClient.invalidateQueries({ queryKey: ["sales-stats"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["sale_products"] });
      queryClient.invalidateQueries({ queryKey: ["income_entries"] });
      logTeamAction({ action: 'opportunity.stage_move', entity_type: 'opportunity', entity_id: res?.id, details: { from: res?.fromStageLabel, to: res?.toStageLabel } });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao mover", description: error.message, variant: "destructive" });
    },
  });

  const deleteOpportunityMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!ensurePermission('opportunities.delete')) denyAction();
      const { error } = await supabase.from("opportunities").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      toast({ title: "Oportunidade excluída" });
      logTeamAction({ action: 'opportunity.delete', entity_type: 'opportunity', entity_id: id });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    },
  });

  const reorderOpportunitiesMutation = useMutation({
    mutationKey: ["reorder-opportunities"],
    mutationFn: async ({
      movedId,
      fromStageId,
      toStageId,
      toStageLegacyKey,
      fromStageLegacyKey,
      fromStageLabel,
      toStageLabel,
      orderedTargetIds,
      orderedSourceIds,
    }: {
      movedId: string;
      fromStageId?: string | null;
      toStageId: string;
      toStageLegacyKey?: string | null;
      fromStageLegacyKey?: string | null;
      fromStageLabel?: string;
      toStageLabel?: string;
      orderedTargetIds: string[];
      orderedSourceIds?: string[];
    }) => {
      const stageChanged = !!fromStageId && fromStageId !== toStageId;
      // Permission guards: only require move permission on the stages actually involved
      if (!ensureStagePermission('opportunities', toStageId, 'move')) denyAction();
      if (stageChanged && fromStageId && !ensureStagePermission('opportunities', fromStageId, 'move')) denyAction();

      // Mudança de etapa: o card movido é atualizado PRIMEIRO e sozinho. Se o
      // servidor recusar (ex.: guard do fluxo unificado), nenhuma posição de
      // outro card é enviada. Não há RPC transacional para isto hoje, então a
      // ordem das escritas é a garantia possível — sem inventar atomicidade.
      if (stageChanged) {
        const movedPatch: Record<string, any> = {
          position: Math.max(0, orderedTargetIds.indexOf(movedId)),
          stage_id: toStageId,
        };
        if (toStageLegacyKey) movedPatch.stage = toStageLegacyKey;
        const movedRes: any = await supabase
          .from("opportunities")
          .update(movedPatch)
          .eq("id", movedId);
        if (movedRes?.error) throw movedRes.error;
      }

      // Só depois da etapa confirmada: posições dos demais cards.
      const tasks: Promise<any>[] = [];
      orderedTargetIds.forEach((id, idx) => {
        if (stageChanged && id === movedId) return;
        const patch: Record<string, any> = { position: idx };
        if (id === movedId && stageChanged) {
          patch.stage_id = toStageId;
          if (toStageLegacyKey) patch.stage = toStageLegacyKey;
        }
        tasks.push(Promise.resolve(supabase.from("opportunities").update(patch).eq("id", id)));
      });
      if (stageChanged && orderedSourceIds) {
        orderedSourceIds.forEach((id, idx) => {
          tasks.push(Promise.resolve(supabase.from("opportunities").update({ position: idx }).eq("id", id)));
        });
      }
      const results = await Promise.all(tasks);
      const firstError = results.find((r: any) => r?.error)?.error;
      if (firstError) throw firstError;

      if (stageChanged) {
        await supabase.from("opportunity_history").insert({
          opportunity_id: movedId,
          from_stage: fromStageLabel || fromStageLegacyKey || '',
          to_stage: toStageLabel || toStageLegacyKey || '',
        });
      }
      return { movedId, stageChanged, fromStageLabel, toStageLabel };
    },
    // Atualização otimista: o cartão muda de lugar na hora; o servidor grava
    // em segundo plano e qualquer falha devolve o quadro ao estado anterior.
    // A troca visual já foi aplicada de forma síncrona em reorderOpportunities
    // (no mesmo instante em que o cartão é solto); aqui só guardamos o rollback.
    onMutate: async (vars: any) => {
      const key = ["opportunities", agencyOwnerId, user?.id];
      await queryClient.cancelQueries({ queryKey: ["opportunities"] }, { revert: false } as any);
      return { previous: vars.__previous as Opportunity[] | undefined, key };
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      if (res?.stageChanged) {
        queryClient.invalidateQueries({ queryKey: ["operations"] });
        queryClient.invalidateQueries({ queryKey: ["sales-stats"] });
        queryClient.invalidateQueries({ queryKey: ["sales"] });
        queryClient.invalidateQueries({ queryKey: ["sale_products"] });
        queryClient.invalidateQueries({ queryKey: ["income_entries"] });
        logTeamAction({
          action: 'opportunity.stage_move',
          entity_type: 'opportunity',
          entity_id: res.movedId,
          details: { from: res.fromStageLabel, to: res.toStageLabel },
        });
      }
    },
    onError: (error: any, _vars, context: any) => {
      // Desfaz a movimentação otimista e volta a refletir o servidor.
      if (context?.previous) queryClient.setQueryData(context.key, context.previous);
      queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      if (error?.name === 'PermissionDeniedError') return;
      const message = String(error?.message || "");
      // Erros de fluxo têm aviso amigável único na camada de interface.
      if (message.includes("USE_CONFIRM_SALE") || message.includes("WORKFLOW_LINK_CONFLICT")) return;
      toast({ title: "Erro ao reordenar", description: error.message, variant: "destructive" });
    },
  });

  return {
    opportunities: opportunities.map((o) => ({ ...withOpportunityQuoteValue(o, linkedQuotes), quote_value_unavailable: !!quoteValuesError })),
    isLoading: isLoading || quotesLoading,
    quoteValuesError,
    createOpportunity: createOpportunityMutation.mutateAsync,
    updateOpportunity: updateOpportunityMutation.mutateAsync,
    updateStage: updateStageMutation.mutateAsync,
    reorderOpportunities: (vars: Parameters<typeof reorderOpportunitiesMutation.mutateAsync>[0]) => {
      // Atualização otimista SÍNCRONA: o cartão sai da coluna de origem e entra
      // na nova no mesmo render em que o arraste termina (sem piscar de volta).
      const key = ["opportunities", agencyOwnerId, user?.id];
      const previous = queryClient.getQueryData<Opportunity[]>(key);
      if (previous) {
        const targetPos = new Map(vars.orderedTargetIds.map((id, i) => [id, i]));
        const sourcePos = new Map((vars.orderedSourceIds ?? []).map((id, i) => [id, i]));
        const next = previous.map((o) => {
          if (targetPos.has(o.id)) {
            const patch: any = { position: targetPos.get(o.id) };
            if (o.id === vars.movedId) {
              patch.stage_id = vars.toStageId;
              if (vars.toStageLegacyKey) patch.stage = vars.toStageLegacyKey;
              if (vars.fromStageId && vars.fromStageId !== vars.toStageId) {
                patch.stage_entered_at = new Date().toISOString();
              }
            }
            return { ...o, ...patch };
          }
          if (sourcePos.has(o.id)) return { ...o, position: sourcePos.get(o.id) };
          return o;
        });
        next.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
        queryClient.setQueryData(key, next);
      }
      return reorderOpportunitiesMutation.mutateAsync({ ...vars, __previous: previous } as any);
    },
    deleteOpportunity: deleteOpportunityMutation.mutateAsync,
    isCreating: createOpportunityMutation.isPending,
  };
}

export function useSalesGoals(month: number, year: number) {
  const { user } = useAuth();
  const { agencyOwnerId } = useAgencyOwnerId();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: goal, isLoading } = useQuery({
    queryKey: ["sales-goal", agencyOwnerId, user?.id, month, year],
    queryFn: async () => {
      if (!user || !agencyOwnerId) return null;
      const { data, error } = await supabase
        .from("sales_goals")
        .select("*")
        .eq("user_id", agencyOwnerId)
        .eq("month", month)
        .eq("year", year)
        .maybeSingle();
      if (error) throw error;
      return data as SalesGoal | null;
    },
    enabled: !!user && !!agencyOwnerId,
  });

  const setGoalMutation = useMutation({
    mutationFn: async (targetAmount: number) => {
      if (!ensurePermission('goals.edit')) denyAction();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("sales_goals").upsert(
        {
          user_id: agencyOwnerId || user.id,
          month,
          year,
          target_amount: targetAmount,
        },
        { onConflict: "user_id,month,year" }
      );
      if (error) throw error;
      return targetAmount;
    },
    onSuccess: (targetAmount) => {
      queryClient.invalidateQueries({ queryKey: ["sales-goal"] });
      toast({ title: "Meta definida com sucesso" });
      logTeamAction({ action: 'goal.update', details: { month, year, target_amount: targetAmount } });
    },
    onError: (error) => {
      if (error?.name === 'PermissionDeniedError') return;
      toast({ title: "Erro ao definir meta", description: error.message, variant: "destructive" });
    },
  });

  return {
    goal,
    isLoading,
    setGoal: setGoalMutation.mutateAsync,
    isSettingGoal: setGoalMutation.isPending,
  };
}

export function useSalesStats(month: number, year: number) {
  const { user } = useAuth();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["sales-stats", user?.id, month, year],
    queryFn: async () => {
      if (!user) return null;

      // Get current month sales
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      const { data: sales, error } = await supabase
        .from("sales")
        .select("*")
        .eq("user_id", user.id)
        .gte("sale_date", startDate.toISOString().split("T")[0])
        .lte("sale_date", endDate.toISOString().split("T")[0]);

      if (error) throw error;

      // Get previous month sales
      const prevStartDate = new Date(year, month - 2, 1);
      const prevEndDate = new Date(year, month - 1, 0);

      const { data: prevSales } = await supabase
        .from("sales")
        .select("sale_amount")
        .eq("user_id", user.id)
        .gte("sale_date", prevStartDate.toISOString().split("T")[0])
        .lte("sale_date", prevEndDate.toISOString().split("T")[0]);

      const totalSold = sales?.reduce((sum, s) => sum + s.sale_amount, 0) || 0;
      const salesCount = sales?.length || 0;
      const biggestSale = sales?.reduce((max, s) => Math.max(max, s.sale_amount), 0) || 0;
      const previousMonthTotal = prevSales?.reduce((sum, s) => sum + s.sale_amount, 0) || 0;

      // Find top client
      const clientSales: Record<string, number> = {};
      sales?.forEach((s) => {
        clientSales[s.client_name] = (clientSales[s.client_name] || 0) + s.sale_amount;
      });
      const topClient = Object.entries(clientSales).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

      // Group by day
      const dailySalesMap: Record<string, { total: number; count: number }> = {};
      sales?.forEach((s) => {
        const date = s.sale_date;
        if (!dailySalesMap[date]) {
          dailySalesMap[date] = { total: 0, count: 0 };
        }
        dailySalesMap[date].total += s.sale_amount;
        dailySalesMap[date].count += 1;
      });

      const dailySales = Object.entries(dailySalesMap)
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return {
        totalSold,
        salesCount,
        biggestSale,
        previousMonthTotal,
        topClient,
        dailySales,
      };
    },
    enabled: !!user,
  });

  return { stats, isLoading };
}

export function useOpportunityHistory(opportunityId: string) {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ["opportunity-history", opportunityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("opportunity_history")
        .select("*")
        .eq("opportunity_id", opportunityId)
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!opportunityId,
  });

  return { history, isLoading };
}
