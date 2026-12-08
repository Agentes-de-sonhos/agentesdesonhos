import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { toast } from "sonner";
import { followupCivilDate, followupEventTime } from "@/lib/followupTime";
import { reminderDates, formatBrDate } from "@/lib/documentExpiry";
import { useDocumentExpiryRadar } from "@/hooks/useTravelerVisas";

// Debounced fire-and-forget Google Calendar sync trigger.
// Avoids spamming the edge function when the user makes several edits in a row.
let __gcalSyncTimer: ReturnType<typeof setTimeout> | null = null;
function triggerGoogleCalendarSync(options: { force?: boolean } = {}) {
  if (typeof window === "undefined") return;
  if (__gcalSyncTimer) clearTimeout(__gcalSyncTimer);
  __gcalSyncTimer = setTimeout(() => {
    __gcalSyncTimer = null;
    // Only attempts a sync; the edge function silently skips if the user has
    // not connected Google Calendar or if the rate limit / lock is active.
    supabase.functions
      .invoke("google-calendar-sync", { body: { action: "sync", force: options.force === true } })
      .then((res) => {
        if ((res as any)?.error) {
          console.debug("[calendar-sync] auto-trigger ignored:", (res as any).error?.message || (res as any).error);
        } else {
          console.debug("[calendar-sync] auto-trigger ok", (res as any)?.data?.skipped || "");
        }
      })
      .catch(() => { /* network issue: cron will catch up */ });
  }, 1500);
}
import { 
  AgencyEvent, 
  PresetEvent, 
  HiddenPresetEvent, 
  CalendarEvent, 
  CustomEventType,
  AgendaFilterPreferences,
  eventTypeColors,
  eventTypeLabels,
  defaultAgencyEventTypes,
  presetEventTypes,
} from "@/types/agenda";

export interface EventTypeOption {
  id: string;
  name: string;
  color: string;
  isCustom?: boolean;
}

const sharedWalletHosts = new Set(["destinoscomaju.com.br", "www.destinoscomaju.com.br"]);

export function useAgenda(year?: number, portalHostname?: string) {
  const normalizedHost = portalHostname?.toLowerCase().trim();
  const teamTripsHost = normalizedHost && sharedWalletHosts.has(normalizedHost) ? normalizedHost : null;
  const { user } = useAuth();
  const { agencyOwnerId } = useAgencyOwnerId();
  const queryClient = useQueryClient();
  const currentYear = year || new Date().getFullYear();

  // Fetch agency events for the user
  const { data: agencyEvents = [], isLoading: agencyLoading } = useQuery({
    queryKey: ["agency-events", user?.id, agencyOwnerId, currentYear],
    queryFn: async () => {
      if (!user?.id) return [];
      const startDate = `${currentYear}-01-01`;
      const endDate = `${currentYear}-12-31`;
      
      const { data, error } = await supabase
        .from("agency_events")
        .select("*")
        // Agenda individual: cada pessoa (titular ou colaborador) vê a própria.
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .neq("event_type", "followup")
        // Viagens espelhadas (trip_id) existem só para envio ao Google;
        // a Agenda já mostra a viagem a partir da carteira.
        .is("trip_id", null)
        // Eventos importados do Google pela versão antiga ficam preservados,
        // mas não aparecem mais na gestão (sincronização agora é só de envio).
        .or("source.is.null,source.neq.google")
        .gte("event_date", startDate)
        .lte("event_date", endDate)
        .order("event_date", { ascending: true });

      if (error) throw error;
      return data as AgencyEvent[];
    },
    enabled: !!user?.id,
  });

  // Fetch preset events (holidays, trade events)
  const { data: presetEvents = [], isLoading: presetLoading } = useQuery({
    queryKey: ["preset-events", currentYear],
    queryFn: async () => {
      const startDate = `${currentYear}-01-01`;
      const endDate = `${currentYear}-12-31`;
      
      const { data, error } = await supabase
        .from("preset_events")
        .select("*")
        .eq("is_active", true)
        .gte("event_date", startDate)
        .lte("event_date", endDate)
        .order("event_date", { ascending: true });

      if (error) throw error;
      return data as PresetEvent[];
    },
  });

  // Fetch hidden preset events for the user
  const { data: hiddenPresetEvents = [], isLoading: hiddenLoading } = useQuery({
    queryKey: ["hidden-preset-events", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from("hidden_preset_events")
        .select("*")
        .eq("user_id", user.id);

      if (error) throw error;
      return data as HiddenPresetEvent[];
    },
    enabled: !!user?.id,
  });

  // Fetch highlighted events for the user
  const { data: highlightedEvents = [], isLoading: highlightedLoading } = useQuery({
    queryKey: ["highlighted-events", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("highlighted_events" as any)
        .select("*")
        .eq("user_id", user.id);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user?.id,
  });

  // Fetch custom event types for the user
  const { data: customEventTypes = [], isLoading: customTypesLoading } = useQuery({
    queryKey: ["custom-event-types", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from("custom_event_types")
        .select("*")
        .eq("user_id", user.id)
        .order("name", { ascending: true });

      if (error) throw error;
      return data as CustomEventType[];
    },
    enabled: !!user?.id,
  });

  // Fetch filter preferences for the user
  const { data: filterPreferences, isLoading: filterLoading } = useQuery({
    queryKey: ["agenda-filter-preferences", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from("agenda_filter_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as AgendaFilterPreferences | null;
    },
    enabled: !!user?.id,
  });

  // Fetch user trips to show in calendar
  const { data: userTrips = [], isError: teamTripsError } = useQuery({
    queryKey: ["agenda-trips", user?.id, currentYear, teamTripsHost],
    queryFn: async () => {
      if (!user?.id) return [];
      if (teamTripsHost) {
        const { data, error } = await supabase.rpc("destinos_ju_agenda_trips", {
          p_hostname: teamTripsHost,
          p_year: currentYear,
        });
        if (error) throw error;
        return data ?? [];
      }
      const startDate = `${currentYear}-01-01`;
      const endDate = `${currentYear}-12-31`;
      
      const { data, error } = await supabase
        .from("trips")
        .select("id, client_name, destination, start_date, end_date")
        .gte("start_date", startDate)
        .lte("start_date", endDate)
        .order("start_date", { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
    refetchInterval: teamTripsHost ? 30_000 : false,
  });

  // Fetch CRM opportunity follow-ups for the current user (personal Agenda).
  // The Agenda is individual: each user only sees follow-ups they created (created_by = auth.uid()).
  // The shared opportunity history is handled separately by useOpportunityFollowups.
  const { data: opportunityFollowups = [] } = useQuery({
    queryKey: ["agenda-followups", user?.id, currentYear],
    queryFn: async () => {
      if (!user?.id) return [];
      const startDate = `${currentYear}-01-01`;
      const endDate = `${currentYear}-12-31`;
      const { data, error } = await supabase
        .from("opportunity_followups" as any)
        .select("id, follow_up_date, follow_up_at, time_zone, note, opportunity_id, created_by, opportunity:opportunities(destination, client:clients(name))")
        .eq("created_by", user.id)
        .gte("follow_up_date", startDate)
        .lte("follow_up_date", endDate)
        .order("follow_up_date", { ascending: true });
      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });

  // Documentos com validade (passaportes e vistos) para projetar avisos na agenda
  const { data: expiringDocuments = [] } = useDocumentExpiryRadar();

  // Build complete list of event types for filter (deduplicated)
  const seenTypeIds = new Set<string>();
  const allEventTypes: EventTypeOption[] = [];
  
  // Default agency event types
  defaultAgencyEventTypes.forEach(type => {
    if (!seenTypeIds.has(type)) {
      seenTypeIds.add(type);
      allEventTypes.push({
        id: type,
        name: eventTypeLabels[type],
        color: eventTypeColors[type],
        isCustom: false,
      });
    }
  });

  // Follow-up type (from CRM)
  if (!seenTypeIds.has('followup')) {
    seenTypeIds.add('followup');
    allEventTypes.push({
      id: 'followup',
      name: eventTypeLabels['followup'],
      color: eventTypeColors['followup'],
      isCustom: false,
    });
  }
  
  // Vencimento de documentos (passaportes e vistos) — pode ser desligado no filtro
  if (!seenTypeIds.has('vencimento_documento')) {
    seenTypeIds.add('vencimento_documento');
    allEventTypes.push({
      id: 'vencimento_documento',
      name: eventTypeLabels['vencimento_documento'],
      color: eventTypeColors['vencimento_documento'],
      isCustom: false,
    });
  }

  // Preset event types (skip duplicates like 'trade')
  presetEventTypes.forEach(type => {
    if (!seenTypeIds.has(type)) {
      seenTypeIds.add(type);
      allEventTypes.push({
        id: type,
        name: eventTypeLabels[type],
        color: eventTypeColors[type],
        isCustom: false,
      });
    }
  });
  
  // Custom user types
  customEventTypes.forEach(type => {
    const customId = `custom_${type.id}`;
    if (!seenTypeIds.has(customId)) {
      seenTypeIds.add(customId);
      allEventTypes.push({
        id: customId,
        name: type.name,
        color: type.color,
        isCustom: true,
      });
    }
  });

  // Get hidden types from preferences
  const hiddenTypes = filterPreferences?.hidden_types || [];

  // Create agency event
  const createEventMutation = useMutation({
    mutationFn: async (event: {
      title: string;
      description: string | null;
      event_type: string;
      event_date: string;
      event_time: string | null;
      end_time?: string | null;
      color: string | null;
      client_id?: string | null;
      opportunity_id?: string | null;
      location_city?: string | null;
      location_address?: string | null;
      event_url?: string | null;
      sync_to_google?: boolean;
    }) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      
      const { data, error } = await supabase
        .from("agency_events")
        .insert({ 
          title: event.title,
          description: event.description,
          event_type: event.event_type,
          event_date: event.event_date,
          event_time: event.event_time,
          end_time: event.event_time ? event.end_time || null : null,
          color: event.color,
          // Agenda individual: grava sempre no próprio usuário.
          user_id: user.id,
          client_id: event.client_id || null,
          opportunity_id: event.opportunity_id || null,
          location_city: event.location_city || null,
          location_address: event.location_address || null,
          event_url: event.event_url || null,
          sync_to_google: event.sync_to_google === true,
        } as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency-events"] });
      toast.success("Evento criado com sucesso!");
      triggerGoogleCalendarSync();
    },
    onError: (error: any) => {
      console.error("Error creating event:", error);
      const msg = String(error?.message || "");
      const hint = /JWT|auth|sess/i.test(msg)
        ? "Sua sessão expirou. Atualize a página e entre novamente."
        : /row-level security|permission/i.test(msg)
        ? "Sem permissão para criar eventos nesta agenda."
        : /fetch|network/i.test(msg)
        ? "Falha de conexão. Verifique a internet e tente de novo."
        : msg || "Tente novamente.";
      toast.error("Erro ao criar evento", { description: hint });
    },
  });

  // Update agency event
  const updateEventMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<{
      title: string;
      description: string | null;
      event_type: string;
      event_date: string;
      event_time: string | null;
      end_time: string | null;
      color: string | null;
      sync_to_google: boolean;
    }>) => {
      const { data, error } = await supabase
        .from("agency_events")
        .update(updates as any)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency-events"] });
      toast.success("Evento atualizado com sucesso!");
      triggerGoogleCalendarSync();
    },
    onError: (error) => {
      console.error("Error updating event:", error);
      toast.error("Erro ao atualizar evento");
    },
  });

  // Delete agency event
  const deleteEventMutation = useMutation({
    mutationFn: async (id: string) => {
      // Soft-delete: keeps the row so the next Google Calendar sync can propagate
      // the deletion. The sync function removes the event from Google and then
      // marks the mapping as deleted (tombstone) to prevent re-creation.
      const { error } = await supabase
        .from("agency_events")
        .update({ deleted_at: new Date().toISOString(), deleted_by_sync: false } as any)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency-events"] });
      toast.success("Evento excluído com sucesso!");
      triggerGoogleCalendarSync({ force: true });
    },
    onError: (error) => {
      console.error("Error deleting event:", error);
      toast.error("Erro ao excluir evento");
    },
  });

  // Hide preset event
  const hidePresetEventMutation = useMutation({
    mutationFn: async (presetEventId: string) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      
      const { error } = await supabase
        .from("hidden_preset_events")
        .insert({ user_id: user.id, preset_event_id: presetEventId });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hidden-preset-events"] });
      toast.success("Evento oculto com sucesso!");
    },
    onError: (error) => {
      console.error("Error hiding event:", error);
      toast.error("Erro ao ocultar evento");
    },
  });

  // Unhide preset event
  const unhidePresetEventMutation = useMutation({
    mutationFn: async (presetEventId: string) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      
      const { error } = await supabase
        .from("hidden_preset_events")
        .delete()
        .eq("user_id", user.id)
        .eq("preset_event_id", presetEventId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hidden-preset-events"] });
      toast.success("Evento restaurado com sucesso!");
    },
    onError: (error) => {
      console.error("Error unhiding event:", error);
      toast.error("Erro ao restaurar evento");
    },
  });

  // Create custom event type
  const createCustomTypeMutation = useMutation({
    mutationFn: async (typeData: { name: string; color: string }) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      
      const { data, error } = await supabase
        .from("custom_event_types")
        .insert({ 
          user_id: user.id,
          name: typeData.name,
          color: typeData.color,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-event-types"] });
      toast.success("Tipo de evento criado com sucesso!");
    },
    onError: (error: any) => {
      console.error("Error creating custom type:", error);
      if (error.code === '23505') {
        toast.error("Já existe um tipo com esse nome");
      } else {
        toast.error("Erro ao criar tipo de evento");
      }
    },
  });

  // Update filter preferences
  const updateFilterPreferencesMutation = useMutation({
    mutationFn: async (hiddenTypes: string[]) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      
      const { data, error } = await supabase
        .from("agenda_filter_preferences")
        .upsert({ 
          user_id: user.id,
          hidden_types: hiddenTypes,
        }, {
          onConflict: 'user_id',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agenda-filter-preferences"] });
    },
    onError: (error) => {
      console.error("Error updating filter preferences:", error);
      toast.error("Erro ao salvar preferências de filtro");
    },
  });

  // Toggle event type visibility
  const toggleEventTypeVisibility = (typeId: string, currentlyVisible: boolean) => {
    const newHiddenTypes = currentlyVisible
      ? [...hiddenTypes, typeId]
      : hiddenTypes.filter(t => t !== typeId);
    updateFilterPreferencesMutation.mutate(newHiddenTypes);
  };

  // Highlight event
  const highlightEventMutation = useMutation({
    mutationFn: async ({ eventId, source }: { eventId: string; source: string }) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      const { error } = await supabase
        .from("highlighted_events" as any)
        .insert({ user_id: user.id, event_id: eventId, event_source: source });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["highlighted-events"] });
      toast.success("Evento destacado no Dashboard!");
    },
    onError: () => toast.error("Erro ao destacar evento"),
  });

  // Unhighlight event
  const unhighlightEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      const { error } = await supabase
        .from("highlighted_events" as any)
        .delete()
        .eq("user_id", user.id)
        .eq("event_id", eventId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["highlighted-events"] });
      toast.success("Destaque removido!");
    },
    onError: () => toast.error("Erro ao remover destaque"),
  });

  const highlightedEventIds = new Set(highlightedEvents.map((h: any) => h.event_id));


  // Combine all events into a unified format
  const hiddenIds = new Set(hiddenPresetEvents.map(h => h.preset_event_id));
  
  const allEvents: CalendarEvent[] = [
    // Agency events
    ...agencyEvents.map((event): CalendarEvent => ({
      id: event.id,
      title: event.title,
      description: event.description,
      event_type: event.event_type,
      event_date: event.event_date,
      event_time: event.event_time,
      end_time: (event as any).end_time ?? null,
      color: event.color || eventTypeColors[event.event_type] || '#6b7280',
      isPreset: false,
      client_id: event.client_id,
      opportunity_id: event.opportunity_id,
      location_city: (event as any).location_city,
      location_address: (event as any).location_address,
      event_url: (event as any).event_url,
    })),
    // Preset events (not hidden by user)
    ...presetEvents
      .filter(event => !hiddenIds.has(event.id))
      .map((event): CalendarEvent => ({
        id: event.id,
        title: event.title,
        description: event.description,
        event_type: event.event_type,
        event_date: event.event_date,
        event_time: null,
        color: event.color || eventTypeColors[event.event_type] || '#6b7280',
        isPreset: true,
      })),
    // Trips as virtual calendar events
    ...userTrips.map((trip): CalendarEvent => ({
      id: `trip_${trip.id}`,
      title: `✈️ ${trip.client_name} — ${trip.destination}`,
      description: `Viagem: ${trip.destination}${trip.end_date ? ` (até ${trip.end_date})` : ''}`,
      event_type: 'viagem',
      event_date: trip.start_date,
      event_time: null,
      color: eventTypeColors['viagem'] || '#14b8a6',
      isPreset: false,
    })),
    // Follow-ups as virtual calendar events
    ...opportunityFollowups.map((fu: any): CalendarEvent => {
      const clientName = fu.opportunity?.client?.name || "Cliente";
      const destination = fu.opportunity?.destination || "";
      const title = `📞 Follow-up: ${clientName}${destination ? ` — ${destination}` : ""}`;
      return {
        id: `followup_${fu.id}`,
        title,
        description: fu.note || null,
        event_type: 'followup',
        event_date: followupCivilDate(fu.follow_up_at, fu.time_zone, fu.follow_up_date),
        // Legado (só data) segue all-day; com follow_up_at exibimos o horário.
        event_time: followupEventTime(fu.follow_up_at, fu.time_zone),
        color: eventTypeColors['followup'],
        isPreset: false,
        opportunity_id: fu.opportunity_id,
      };
    }),
    // Vencimentos de documentos: avisos projetados 6 e 3 meses antes
    ...expiringDocuments.flatMap((doc): CalendarEvent[] =>
      reminderDates(doc.data_vencimento, doc.kind)
        .filter((r) => r.date.startsWith(String(currentYear)))
        .map((r) => ({
          id: `docexp_${doc.id}_${r.label}`,
          title: `🛂 ${doc.documentLabel} de ${doc.travelerName} vence em ${formatBrDate(doc.data_vencimento)}`,
          description: `Avisar ${doc.clientName} com ${r.label} de antecedência sobre a renovação.`,
          event_type: 'vencimento_documento',
          event_date: r.date,
          event_time: null,
          color: eventTypeColors['vencimento_documento'],
          isPreset: false,
          client_id: doc.clientId,
        }))
    ),
  ];

  // Filter events by hidden types (but always keep highlighted events)
  const filteredEvents = allEvents.filter(event => {
    // Highlighted events always pass through
    if (highlightedEventIds.has(event.id)) return true;
    
    // Check if this event type is hidden in filters
    const isTypeHidden = hiddenTypes.includes(event.event_type);
    
    // For custom types, check with custom_ prefix
    const customType = customEventTypes.find(t => 
      event.color === t.color && !defaultAgencyEventTypes.includes(event.event_type as any)
    );
    const isCustomTypeHidden = customType && hiddenTypes.includes(`custom_${customType.id}`);
    
    return !isTypeHidden && !isCustomTypeHidden;
  });

  // Get events for a specific date
  const getEventsForDate = (date: string): CalendarEvent[] => {
    return filteredEvents.filter(event => event.event_date === date);
  };

  // Get upcoming events (next 10)
  const getUpcomingEvents = (limit: number = 10): CalendarEvent[] => {
    const today = new Date().toISOString().split('T')[0];
    return filteredEvents
      .filter(event => event.event_date >= today)
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
      .slice(0, limit);
  };

  // Build follow-up virtual events from the raw list (NOT affected by hidden type filters).
  // Used by the Dashboard so that hiding follow-ups in the Agenda page does not remove
  // them from "Minha Agenda" on the home dashboard.
  const getFollowupEvents = (): CalendarEvent[] => {
    return opportunityFollowups.map((fu: any): CalendarEvent => {
      const clientName = fu.opportunity?.client?.name || "Cliente";
      const destination = fu.opportunity?.destination || "";
      const title = `📞 Follow-up: ${clientName}${destination ? ` — ${destination}` : ""}`;
      return {
        id: `followup_${fu.id}`,
        title,
        description: fu.note || null,
        event_type: 'followup',
        event_date: followupCivilDate(fu.follow_up_at, fu.time_zone, fu.follow_up_date),
        event_time: followupEventTime(fu.follow_up_at, fu.time_zone),
        color: eventTypeColors['followup'],
        isPreset: false,
        opportunity_id: fu.opportunity_id,
      };
    });
  };

  // Lookup any event by id, bypassing the hidden-type filter (useful when opening
  // an event from a deep link / dashboard click even if its type is currently hidden).
  const findEventById = (eventId: string): CalendarEvent | null => {
    return allEvents.find(e => e.id === eventId) || null;
  };

  // Mark a follow-up as completed (deletes the row).
  const completeFollowupMutation = useMutation({
    mutationFn: async (followupId: string) => {
      const { error } = await supabase
        .from("opportunity_followups" as any)
        .delete()
        .eq("id", followupId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agenda-followups"] });
      queryClient.invalidateQueries({ queryKey: ["all-followups"] });
      queryClient.invalidateQueries({ queryKey: ["opportunity-followups"] });
      toast.success("Follow-up concluído!");
    },
    onError: (err) => {
      console.error("Erro ao concluir follow-up:", err);
      toast.error("Erro ao concluir follow-up");
    },
  });

  return {
    allEvents: filteredEvents,
    agencyEvents,
    teamTripsEnabled: !!teamTripsHost,
    teamTripsError: !!teamTripsHost && teamTripsError,
    presetEvents,
    hiddenPresetEvents,
    customEventTypes,
    allEventTypes,
    hiddenTypes,
    isLoading: agencyLoading || presetLoading || hiddenLoading || customTypesLoading || filterLoading || highlightedLoading,
    getEventsForDate,
    getUpcomingEvents,
    getFollowupEvents,
    findEventById,
    createEvent: createEventMutation.mutate,
    updateEvent: updateEventMutation.mutate,
    deleteEvent: deleteEventMutation.mutate,
    hidePresetEvent: hidePresetEventMutation.mutate,
    unhidePresetEvent: unhidePresetEventMutation.mutate,
    createCustomType: createCustomTypeMutation.mutate,
    toggleEventTypeVisibility,
    highlightEvent: (eventId: string, source: string) => highlightEventMutation.mutate({ eventId, source }),
    unhighlightEvent: (eventId: string) => unhighlightEventMutation.mutate(eventId),
    highlightedEventIds,
    completeFollowup: completeFollowupMutation.mutate,
    isCompletingFollowup: completeFollowupMutation.isPending,
    isCreating: createEventMutation.isPending,
    isUpdating: updateEventMutation.isPending,
    isDeleting: deleteEventMutation.isPending,
    isCreatingCustomType: createCustomTypeMutation.isPending,
  };
}
