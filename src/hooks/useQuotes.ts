import { useState } from "react";
import { retryAbortedWrite, writeErrorMessage } from "@/lib/requestAbort";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { syncLinkImagesToLibrary } from "@/lib/agencyImageLibrarySync";
import { supabase } from "@/integrations/supabase/client";
import { parseQuoteDeleteError } from "@/lib/travelFiles";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { awardGamificationPoints, POINTS_CONFIG } from "@/lib/gamification";
import type { Quote, QuoteSection, QuoteSectionMetaInput, QuoteService, QuoteFormData, ServiceType, ServiceData } from "@/types/quote";
import {
  computeQuoteTotalForPersistence,
  getQuotePricingMode,
  isValidPricingDecision,
  PACKAGE_TOTAL_REQUIRED_MESSAGE,
  sumServiceAmounts,
  type QuotePricingMode,
  type QuotePriceBasis,
} from "@/lib/quotePricing";

/** Token público opaco (128 bits) usado nos links do orçamento web. */
export function generateShareToken(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function useQuotes() {

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: quotes = [], isLoading } = useQuery({
    queryKey: ["quotes", user?.id],
    queryFn: async () => {
      if (!user) return [];
      // O filtro fica no RLS: masters recebem toda a agência; colaboradores
      // continuam restritos pelas políticas de equipe.
      const { data, error } = await supabase
        .from("quotes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as Quote[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
  });

  const createQuoteMutation = useMutation({
    mutationFn: async (formData: QuoteFormData) => {
      if (!user) throw new Error("User not authenticated");
      const { data, error } = await supabase
        .from("quotes")
        .insert({
          user_id: user.id,
          client_name: formData.client_name,
          client_id: formData.client_id || null,
          adults_count: formData.adults_count,
          children_count: formData.children_count,
          destination: formData.destination,
          start_date: formData.start_date,
          end_date: formData.end_date,
          // O orçamento web nasce acessível: link público seguro gerado junto
          // com o registro, sem etapa manual de "Publicar".
          status: "published",
          share_token: generateShareToken(),
          currency: formData.currency || "BRL",
          currency_mode: formData.currency_mode || "fixed",
          exchange_rate: formData.exchange_rate ?? null,
          opportunity_id: formData.opportunity_id || null,
          investment_summary_layout: "grouped",
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data as Quote;
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({ title: "Orçamento criado", description: "O orçamento foi criado com sucesso." });
      if (user) awardGamificationPoints(user.id, POINTS_CONFIG.create_quote, "create_quote", data.id);
    },
    onError: (error) => {
      toast({ title: "Erro ao criar orçamento", description: error.message, variant: "destructive" });
    },
  });

  const updateQuoteMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Quote> & { id: string }) => {
      const { error } = await supabase.from("quotes").update(data as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
  });

  const deleteQuoteMutation = useMutation({
    mutationFn: async (id: string) => {
      // Orçamento com processo de reserva (File) é preservado como origem da venda:
      // o banco bloqueia a exclusão e devolvemos mensagem de negócio.
      const { error } = await supabase.from("quotes").delete().eq("id", id);
      if (error) {
        const blocked = parseQuoteDeleteError(error.message);
        if (blocked) throw new Error(blocked);
        throw error;
      }
      await supabase.from("quote_services").delete().eq("quote_id", id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({ title: "Orçamento excluído", description: "O orçamento foi excluído com sucesso." });
    },
    onError: (error) => {
      toast({ title: "Erro ao excluir orçamento", description: error.message, variant: "destructive" });
    },
  });

  const duplicateQuoteMutation = useMutation({
    mutationFn: async (sourceId: string) => {
      if (!user) throw new Error("User not authenticated");
      // Fetch source quote
      const { data: source, error: srcErr } = await supabase
        .from("quotes").select("*").eq("id", sourceId).single();
      if (srcErr || !source) throw srcErr || new Error("Quote not found");

      // Create new quote
      const { data: newQuote, error: newErr } = await supabase
        .from("quotes")
        .insert({
          user_id: user.id,
          client_name: `${source.client_name} (cópia)`,
          // Mantém o vínculo com o cliente do CRM: a cópia continua nominal.
          client_id: (source as any).client_id ?? null,
          adults_count: source.adults_count,
          children_count: source.children_count,
          destination: source.destination,
          start_date: source.start_date,
          end_date: source.end_date,
          total_amount: source.total_amount,
          // A cópia também nasce com link público próprio (token novo).
          status: "published",
          share_token: generateShareToken(),

          show_detailed_prices: (source as any).show_detailed_prices,
          payment_terms: (source as any).payment_terms,
          valid_until: (source as any).valid_until,
          validity_disclaimer: (source as any).validity_disclaimer,
          use_service_payment: (source as any).use_service_payment ?? false,
          payment_display_mode: (source as any).payment_display_mode ?? "full_payment",
          installments_count: (source as any).installments_count ?? null,
          entry_percentage: (source as any).entry_percentage ?? null,
          full_payment_discount_percent: (source as any).full_payment_discount_percent ?? null,
          payment_method_label: (source as any).payment_method_label ?? null,
          currency: (source as any).currency ?? 'BRL',
          currency_mode: (source as any).currency_mode ?? 'fixed',
          exchange_rate: (source as any).exchange_rate ?? null,
          show_destination_intro: (source as any).show_destination_intro ?? true,
          destination_intro_text: (source as any).destination_intro_text ?? null,
          destination_intro_images: (source as any).destination_intro_images ?? [],
          investment_summary_layout: (source as any).investment_summary_layout ?? "grouped",
          price_basis: (source as any).price_basis ?? "total",
        } as any)
        .select()
        .single();
      if (newErr || !newQuote) throw newErr || new Error("Failed to create quote");

      // Copy sections first so services can keep their grouping
      const sectionIdMap = new Map<string, string>();
      const { data: srcSections } = await (supabase as any)
        .from("quote_sections")
        .select("*")
        .eq("quote_id", sourceId)
        .order("order_index", { ascending: true });
      if (srcSections && srcSections.length > 0) {
        const { data: newSections } = await (supabase as any)
          .from("quote_sections")
          .insert(
            srcSections.map((sec: any) => ({
              quote_id: newQuote.id,
              user_id: user?.id,
              title: sec.title,
              order_index: sec.order_index,
              // Metadados opcionais da seção estruturada seguem a duplicação.
              destination: sec.destination ?? null,
              start_date: sec.start_date ?? null,
              end_date: sec.end_date ?? null,
              service_type: sec.service_type ?? null,
            }))
          )
          .select();
        // Match by (order_index, title) instead of array position, since the
        // returned row order is not guaranteed.
        for (const src of srcSections) {
          const created = (newSections || []).find(
            (n: any) => n.order_index === src.order_index && n.title === src.title
          );
          if (created) sectionIdMap.set(src.id, created.id);
        }
      }

      // Copy services
      const { data: services } = await supabase
        .from("quote_services").select("*").eq("quote_id", sourceId).order("order_index");
      if (services && services.length > 0) {
        const deepClone = <T,>(v: T): T => {
          try { return typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v ?? null)); }
          catch { return JSON.parse(JSON.stringify(v ?? null)); }
        };
        const newServices = services.map((s: any) => ({
          quote_id: newQuote.id,
          service_type: s.service_type,
          service_data: deepClone(s.service_data),
          amount: s.amount,
          order_index: s.order_index,
          option_label: s.option_label,
          description: s.description,
          image_url: s.image_url,
          image_urls: Array.isArray(s.image_urls) ? [...s.image_urls] : [],
          is_custom_payment: s.is_custom_payment ?? false,
          payment_type: s.payment_type ?? null,
          installments: s.installments ?? null,
          entry_value: s.entry_value ?? null,
          discount_type: s.discount_type ?? null,
          discount_value: s.discount_value ?? null,
          payment_method: s.payment_method ?? null,
          section_id: s.section_id ? sectionIdMap.get(s.section_id) ?? null : null,
        }));
        await supabase.from("quote_services").insert(newServices as any);
      }

      return newQuote as Quote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({ title: "Orçamento duplicado", description: "Uma cópia do orçamento foi criada." });
    },
    onError: (error) => {
      toast({ title: "Erro ao duplicar", description: error.message, variant: "destructive" });
    },
  });

  const publishQuoteMutation = useMutation({
    mutationFn: async (id: string) => {
      const array = new Uint8Array(16);
      crypto.getRandomValues(array);
      const shareToken = Array.from(array).map(b => b.toString(16).padStart(2, '0')).join('');
      const { error } = await supabase.from("quotes").update({ status: "published", share_token: shareToken } as any).eq("id", id);
      if (error) throw error;
      return shareToken;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
      toast({ title: "Orçamento publicado", description: "O link de compartilhamento foi gerado." });
    },
    onError: (error) => {
      toast({ title: "Erro ao publicar orçamento", description: error.message, variant: "destructive" });
    },
  });

  /**
   * Garante link público para orçamentos antigos (criados antes do link
   * automático). Silencioso: nenhum toast, idempotente por registro.
   */
  const ensurePublicLinkMutation = useMutation({
    mutationFn: async (id: string) => {
      const shareToken = generateShareToken();
      const { data, error } = await supabase
        .from("quotes")
        .update({ status: "published", share_token: shareToken } as any)
        .eq("id", id)
        .is("share_token", null)
        .select("share_token")
        .maybeSingle();
      if (error) throw error;
      return (data as any)?.share_token ?? null;
    },
    onSuccess: (token, id) => {
      if (!token) return;
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
    },
  });

  return {
    quotes,
    isLoading,
    createQuote: createQuoteMutation.mutateAsync,
    updateQuote: updateQuoteMutation.mutateAsync,
    deleteQuote: deleteQuoteMutation.mutateAsync,
    duplicateQuote: duplicateQuoteMutation.mutateAsync,
    publishQuote: publishQuoteMutation.mutateAsync,
    ensureQuotePublicLink: ensurePublicLinkMutation.mutateAsync,
    isCreating: createQuoteMutation.isPending,
    isPublishing: publishQuoteMutation.isPending,
    isDuplicating: duplicateQuoteMutation.isPending,
  };

}

export function useQuote(id: string | undefined) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: quote, isLoading } = useQuery({
    queryKey: ["quote", id],
    queryFn: async () => {
      if (!id) return null;
      const { data: quoteData, error: quoteError } = await supabase
        .from("quotes").select("*").eq("id", id).single();
      if (quoteError) throw quoteError;

      const { data: servicesData, error: servicesError } = await supabase
        .from("quote_services").select("*").eq("quote_id", id).order("order_index", { ascending: true });
      if (servicesError) throw servicesError;

      const { data: extrasData } = await (supabase as any)
        .from("quote_entry_extras")
        .select("*")
        .eq("quote_id", id)
        .order("sort_order", { ascending: true });

      const { data: sectionsData } = await (supabase as any)
        .from("quote_sections")
        .select("*")
        .eq("quote_id", id)
        .order("order_index", { ascending: true });

      return {
        ...quoteData,
        services: servicesData.map((s) => ({
          ...s,
          service_type: s.service_type as ServiceType,
          service_data: s.service_data as unknown as ServiceData,
        })),
        sections: (sectionsData || []) as QuoteSection[],
        entry_extras: extrasData || [],
      } as Quote;
    },
    enabled: !!id,
  });

  async function recalcQuoteTotal(quoteId: string) {
    // Respeita o modo de cálculo: no modo pacote o total é o valor fechado e
    // NUNCA pode ser sobrescrito pela soma dos serviços.
    const { data: quoteRow } = await supabase
      .from("quotes")
      .select("pricing_mode, package_total_amount")
      .eq("id", quoteId)
      .maybeSingle();
    const { data: allServices } = await supabase
      .from("quote_services")
      .select("amount")
      .eq("quote_id", quoteId);
    const total = computeQuoteTotalForPersistence({
      pricingMode: getQuotePricingMode(quoteRow),
      packageTotal: (quoteRow as any)?.package_total_amount,
      servicesSum: sumServiceAmounts(allServices as any),
    });
    await supabase.from("quotes").update({ total_amount: total }).eq("id", quoteId);
  }

  const addServiceMutation = useMutation({
    mutationFn: async ({
      service_type, service_data, amount, option_label, description, image_url, image_urls, section_id,
    }: {
      service_type: ServiceType;
      service_data: ServiceData;
      amount: number;
      option_label?: string;
      description?: string;
      image_url?: string;
      image_urls?: string[];
      /** Optional section the new service should be created into. */
      section_id?: string | null;
    }) => {
      if (!id) throw new Error("Quote ID is required");
      // Read the latest order_index from the DB to avoid collisions when
      // several services are inserted back-to-back (e.g. Transfer "round trip"
      // creating both arrival + departure in the same submission).
      const { data: existing } = await supabase
        .from("quote_services")
        .select("order_index")
        .eq("quote_id", id)
        .order("order_index", { ascending: false })
        .limit(1)
        .maybeSingle();
      const nextOrderIndex = ((existing?.order_index as number | undefined) ?? -1) + 1;

      const { data, error } = await supabase
        .from("quote_services")
        .insert({
          quote_id: id,
          service_type,
          service_data: service_data as any,
          amount,
          order_index: nextOrderIndex,
          option_label: option_label || null,
          description: description || null,
          image_url: image_url || null,
          image_urls: image_urls && image_urls.length > 0 ? image_urls : [],
          section_id: section_id ?? null,
        } as any)
        .select()
        .single();
      if (error) throw error;

      await recalcQuoteTotal(id);
      return data;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({ title: "Serviço adicionado", description: "O serviço foi adicionado ao orçamento." });
      void syncLinkImagesToLibrary(vars.image_urls);
    },
    onError: (error) => {
      toast({ title: "Erro ao adicionar serviço", description: writeErrorMessage(error), variant: "destructive" });
    },
  });

  const updateServiceMutation = useMutation({
    mutationFn: async ({
      serviceId, service_type, service_data, amount, option_label, description, image_url, image_urls,
    }: {
      serviceId: string;
      service_type: ServiceType;
      service_data: ServiceData;
      amount: number;
      option_label?: string;
      description?: string;
      image_url?: string;
      image_urls?: string[];
    }) => {
      const { error } = await supabase
        .from("quote_services")
        .update({
          service_type,
          service_data: service_data as any,
          amount,
          option_label: option_label || null,
          description: description || null,
          image_url: image_url || null,
          image_urls: image_urls && image_urls.length > 0 ? image_urls : [],
        } as any)
        .eq("id", serviceId);
      if (error) throw error;
      await recalcQuoteTotal(id);
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({ title: "Serviço atualizado", description: "O serviço foi atualizado com sucesso." });
      void syncLinkImagesToLibrary(vars.image_urls);
    },
    onError: (error) => {
      toast({ title: "Erro ao atualizar serviço", description: writeErrorMessage(error), variant: "destructive" });
    },
    // Atualização por id é idempotente: repete quando a requisição nem chegou a sair.
    retry: retryAbortedWrite,
    retryDelay: 800,
  });

  const deleteServiceMutation = useMutation({
    mutationFn: async (serviceId: string) => {
      const { error } = await supabase.from("quote_services").delete().eq("id", serviceId);
      if (error) throw error;
      await recalcQuoteTotal(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({ title: "Serviço removido", description: "O serviço foi removido do orçamento." });
    },
    onError: (error) => {
      toast({ title: "Erro ao remover serviço", description: writeErrorMessage(error), variant: "destructive" });
    },
    retry: retryAbortedWrite,
    retryDelay: 800,
  });

  const reorderServicesMutation = useMutation({
    mutationFn: async (orderedIds: string[]) => {
      if (!id) throw new Error("Quote ID is required");
      await Promise.all(
        orderedIds.map((serviceId, index) =>
          supabase
            .from("quote_services")
            .update({ order_index: index } as any)
            .eq("id", serviceId)
            .eq("quote_id", id)
        )
      );
    },
    onMutate: async (orderedIds: string[]) => {
      await queryClient.cancelQueries({ queryKey: ["quote", id] });
      const previous = queryClient.getQueryData<any>(["quote", id]);
      if (previous?.services) {
        const byId = new Map<string, any>(previous.services.map((s: any) => [s.id, s]));
        const reordered = orderedIds
          .map((sid, idx) => {
            const s = byId.get(sid);
            return s ? { ...s, order_index: idx } : null;
          })
          .filter(Boolean);
        queryClient.setQueryData(["quote", id], { ...previous, services: reordered });
      }
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["quote", id], context.previous);
      toast({ title: "Erro ao reordenar serviços", description: (error as Error).message, variant: "destructive" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
    },
  });

  /** Define o modo de cálculo do total (soma dos serviços x valor fechado do pacote). */
  const setPricingModeMutation = useMutation({
    mutationFn: async (input: { pricingMode: QuotePricingMode; packageTotal?: number | null }) => {
      if (!id) throw new Error("Quote ID is required");
      // Validação defensiva: pacote sem valor fechado válido nunca é gravado.
      if (!isValidPricingDecision(input)) throw new Error(PACKAGE_TOTAL_REQUIRED_MESSAGE);
      const { data: services } = await supabase
        .from("quote_services")
        .select("amount")
        .eq("quote_id", id);
      const total = computeQuoteTotalForPersistence({
        pricingMode: input.pricingMode,
        packageTotal: input.packageTotal,
        servicesSum: sumServiceAmounts(services as any),
      });
      // No modo itemizado preservamos o último valor fechado informado, para
      // facilitar voltar ao modo pacote sem redigitar.
      const payload: Record<string, unknown> = {
        pricing_mode: input.pricingMode,
        total_amount: total,
      };
      if (input.pricingMode === "package") {
        payload.package_total_amount = Number(input.packageTotal);
      }
      const { error } = await supabase.from("quotes").update(payload as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
    onError: (error) => {
      toast({ title: "Erro ao salvar o valor", description: (error as Error).message, variant: "destructive" });
    },
  });

  /** Define se o valor apresentado ao cliente é o total da viagem ou por pessoa. */
  const setPriceBasisMutation = useMutation({
    mutationFn: async (basis: QuotePriceBasis) => {
      if (!id) throw new Error("Quote ID is required");
      const { error } = await supabase.from("quotes").update({ price_basis: basis } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quote", id] });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
    onError: (error) => {
      toast({ title: "Erro ao salvar a opção", description: (error as Error).message, variant: "destructive" });
    },
  });

  // ---------------------------------------------------------------------------
  // Seções do orçamento (organização visual)
  // ---------------------------------------------------------------------------

  const invalidateQuote = () => {
    queryClient.invalidateQueries({ queryKey: ["quote", id] });
  };

  /**
   * Metadados OPCIONAIS de seção estruturada. Ausentes/vazios = Grupo livre
   * (comportamento legado). Nunca inferimos regra comercial a partir deles.
   */
  const sectionMetaPayload = (input: QuoteSectionMetaInput | undefined) => ({
    destination: input?.destination?.trim() ? input.destination.trim() : null,
    start_date: input?.start_date || null,
    end_date: input?.end_date || null,
    service_type: input?.service_type || null,
  });

  const createSectionMutation = useMutation({
    mutationFn: async (input: string | ({ title: string } & QuoteSectionMetaInput)) => {
      if (!id) throw new Error("Quote ID is required");
      const payload = typeof input === "string" ? { title: input } : input;
      const clean = (payload.title || "").trim();
      if (!clean) throw new Error("Informe o nome da seção");
      const { data: last } = await (supabase as any)
        .from("quote_sections")
        .select("order_index")
        .eq("quote_id", id)
        .order("order_index", { ascending: false })
        .limit(1)
        .maybeSingle();
      const nextOrder = ((last?.order_index as number | undefined) ?? -1) + 1;
      const { data, error } = await (supabase as any)
        .from("quote_sections")
        .insert({
          quote_id: id,
          user_id: user?.id,
          title: clean,
          order_index: nextOrder,
          ...sectionMetaPayload(typeof input === "string" ? undefined : input),
        })
        .select()
        .single();
      if (error) throw error;
      return data as QuoteSection;
    },
    onSuccess: () => {
      invalidateQuote();
      toast({ title: "Seção criada", description: "Arraste serviços para dentro dela." });
    },
    onError: (error) => {
      toast({ title: "Erro ao criar seção", description: (error as Error).message, variant: "destructive" });
    },
  });

  const renameSectionMutation = useMutation({
    mutationFn: async ({
      sectionId,
      title,
      ...meta
    }: { sectionId: string; title: string } & QuoteSectionMetaInput) => {
      const clean = (title || "").trim();
      if (!clean) throw new Error("Informe o nome da seção");
      const hasMeta =
        "destination" in meta || "start_date" in meta || "end_date" in meta || "service_type" in meta;
      const { error } = await (supabase as any)
        .from("quote_sections")
        .update({ title: clean, ...(hasMeta ? sectionMetaPayload(meta) : {}) })
        .eq("id", sectionId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateQuote();
      toast({ title: "Seção atualizada" });
    },
    onError: (error) => {
      toast({ title: "Erro ao salvar seção", description: (error as Error).message, variant: "destructive" });
    },
  });

  /** Deleting a section never deletes services — the FK sets section_id to null. */
  const deleteSectionMutation = useMutation({
    mutationFn: async (sectionId: string) => {
      const { error } = await (supabase as any).from("quote_sections").delete().eq("id", sectionId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateQuote();
      toast({
        title: "Seção excluída",
        description: "Os serviços foram mantidos e movidos para “Sem seção”.",
      });
    },
    onError: (error) => {
      toast({ title: "Erro ao excluir seção", description: (error as Error).message, variant: "destructive" });
    },
  });

  const reorderSectionsMutation = useMutation({
    mutationFn: async (orderedIds: string[]) => {
      if (!id) throw new Error("Quote ID is required");
      await Promise.all(
        orderedIds.map((sectionId, index) =>
          (supabase as any)
            .from("quote_sections")
            .update({ order_index: index })
            .eq("id", sectionId)
            .eq("quote_id", id)
        )
      );
    },
    onSuccess: () => invalidateQuote(),
    onError: (error) => {
      toast({ title: "Erro ao reordenar seções", description: (error as Error).message, variant: "destructive" });
    },
  });

  /**
   * Persists the flattened service layout (section membership + global order).
   * Called after any drag between/inside sections.
   */
  const saveServiceLayoutMutation = useMutation({
    mutationFn: async (rows: { id: string; section_id: string | null; order_index: number }[]) => {
      if (!id) throw new Error("Quote ID is required");
      await Promise.all(
        rows.map((row) =>
          (supabase as any)
            .from("quote_services")
            .update({ section_id: row.section_id, order_index: row.order_index })
            .eq("id", row.id)
            .eq("quote_id", id)
        )
      );
    },
    onSuccess: () => invalidateQuote(),
    onError: (error) => {
      invalidateQuote();
      toast({
        title: "Erro ao salvar organização",
        description: (error as Error).message,
        variant: "destructive",
      });
    },
  });

  return {
    quote,
    isLoading,
    addService: addServiceMutation.mutateAsync,
    updateService: updateServiceMutation.mutateAsync,
    deleteService: deleteServiceMutation.mutateAsync,
    reorderServices: reorderServicesMutation.mutate,
    isAddingService: addServiceMutation.isPending,
    setPricingMode: setPricingModeMutation.mutateAsync,
    isSavingPricingMode: setPricingModeMutation.isPending,
    setPriceBasis: setPriceBasisMutation.mutateAsync,
    isSavingPriceBasis: setPriceBasisMutation.isPending,
    createSection: createSectionMutation.mutateAsync,
    renameSection: renameSectionMutation.mutateAsync,
    deleteSection: deleteSectionMutation.mutateAsync,
    reorderSections: reorderSectionsMutation.mutateAsync,
    saveServiceLayout: saveServiceLayoutMutation.mutateAsync,
    isSavingSections:
      createSectionMutation.isPending ||
      renameSectionMutation.isPending ||
      deleteSectionMutation.isPending ||
      reorderSectionsMutation.isPending ||
      saveServiceLayoutMutation.isPending,
  };
}

export function usePublicQuote(token: string | undefined) {
  const { data, isLoading } = useQuery({
    queryKey: ["public-quote", token],
    queryFn: async () => {
      if (!token) return null;
      // Segurança: nenhuma leitura direta das tabelas. A RPC SECURITY DEFINER
      // valida o token, o status e a expiração e devolve apenas a projeção pública.
      const { data: result, error } = await (supabase as any).rpc(
        "get_quote_by_share_token",
        { p_share_token: token },
      );
      if (error) throw error;
      if (!result || result.error) return null;

      const quote = {
        ...result.quote,
        services: (result.services || []).map((s: any) => ({
          ...s,
          service_type: s.service_type as ServiceType,
          service_data: s.service_data as unknown as ServiceData,
        })),
        sections: (result.sections || []) as QuoteSection[],
        choice_groups: result.choice_groups || [],
        entry_extras: result.entry_extras || [],
      } as Quote;

      return { quote, agentProfile: result.agent_profile ?? null };
    },
    enabled: !!token,
  });

  return { quote: data?.quote ?? null, agentProfile: data?.agentProfile ?? null, isLoading };
}

