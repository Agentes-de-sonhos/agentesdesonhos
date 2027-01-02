import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { parseLocalDateSafe } from "@/lib/dateParsing";
import { CalendarIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useClients, useOpportunities } from "@/hooks/useCRM";
import { usePermissions } from "@/hooks/usePermissions";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOpportunityFollowups, type FollowupDraft } from "@/hooks/useOpportunityFollowups";
import type { Opportunity } from "@/types/crm";
import { ClientSelector } from "@/components/shared/ClientSelector";
import { OpportunityDestinations } from "./OpportunityDestinations";
import { OpportunityRequestedServices } from "./OpportunityRequestedServices";
import { TripDatePicker, parseYMD, toYMD } from "@/components/whitelabel/TripDatePicker";

export const opportunitySchema = z
  .object({
    client_id: z.string().min(1, "Selecione um cliente"),
    destination: z.string().min(2, "Destino é obrigatório"),
    start_date: z.date().optional(),
    end_date: z.date().optional(),
    adults_count: z.number().min(1, "Mínimo 1 adulto"),
    children_count: z.number().min(0, "Não pode ser negativo"),
    children_ages: z.array(z.number().min(0).max(17).optional()).optional(),
    estimated_value: z.number().min(0),
    notes: z.string().optional(),
    assigned_team_member_id: z.string().optional(),
  })
  // Período opcional, mas a volta nunca pode anteceder a ida.
  .refine(
    (v) => !v.start_date || !v.end_date || v.end_date.getTime() >= v.start_date.getTime(),
    { path: ["start_date"], message: "A data de volta não pode ser anterior à data de ida." },
  );

type FormData = z.infer<typeof opportunitySchema>;

interface OpportunityFormProps {
  opportunity?: Opportunity;
  onSuccess: () => void;
  onCancel: () => void;
  /** "booking-request" rola e destaca o bloco de serviços solicitados. */
  focusSection?: "booking-request";
  /** Dados ditados por voz para uma nova oportunidade (somente sugestão). */
  prefill?: VoiceOpportunityPrefill | null;
  /** Etapa onde a nova oportunidade deve nascer (rodapé da coluna). */
  targetStage?: { id: string; name: string; legacy_key?: string | null } | null;
}

export interface VoiceOpportunityPrefill {
  client_name?: string | null;
  destination?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  adults_count?: number | null;
  children_count?: number | null;
  estimated_value?: number | null;
  notes?: string | null;
}

export function OpportunityForm({ opportunity, onSuccess, onCancel, focusSection, prefill, targetStage }: OpportunityFormProps) {
  const { clients } = useClients();
  const { isMaster } = usePermissions();
  const { data: teamMembers = [] } = useTeamMembers();
  const { createOpportunity, updateOpportunity, updateStage, isCreating } = useOpportunities();
  const { followups: existingFollowups, syncFollowups, isSyncing, isLoading: remindersLoading, loadError: remindersError } =
    useOpportunityFollowups(opportunity?.id);
  const bookingSectionRef = useRef<HTMLDivElement | null>(null);

  // Ação "Visualizar serviços solicitados": mesmo modal, rolado até o bloco.
  useEffect(() => {
    if (focusSection !== "booking-request") return;
    const t = window.setTimeout(() => {
      bookingSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
    return () => window.clearTimeout(t);
  }, [focusSection, opportunity?.id]);

  const [pendingDestination, setPendingDestination] = useState(!!prefill?.destination && !opportunity);
  const [periodMode, setPeriodMode] = useState<"range" | "outbound" | "return">(opportunity?.end_date && !opportunity?.start_date ? "return" : "range");
  const [followupDrafts, setFollowupDrafts] = useState<FollowupDraft[]>([]);
  const hydratedForIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!opportunity?.id || remindersLoading || remindersError) return;
    // Hydrate drafts only once per opportunity id. Otherwise, after the user
    // deletes a follow-up locally, a refetch that returns fewer rows would
    // re-run this effect and — via the legacy fallback below — reinsert a
    // draft from the stale `opportunity.follow_up_date` column.
    if (hydratedForIdRef.current === opportunity.id) return;
    if (existingFollowups.length > 0) {
      setFollowupDrafts(
        existingFollowups.map((f) => ({
          id: f.id,
          follow_up_date: f.follow_up_date,
          note: f.note || "",
        }))
      );
      hydratedForIdRef.current = opportunity.id;
    } else if (opportunity.follow_up_date) {
      // Legacy single follow-up date — preload as first draft (no id, will be created)
      setFollowupDrafts([{ follow_up_date: opportunity.follow_up_date, note: "" }]);
      hydratedForIdRef.current = opportunity.id;
    } else {
      hydratedForIdRef.current = opportunity.id;
    }
  }, [opportunity?.id, existingFollowups, remindersLoading, remindersError]);

  const form = useForm<FormData>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      client_id: opportunity?.client_id || "",
      destination: opportunity?.destination || "",
      start_date: parseLocalDateSafe(opportunity?.start_date ?? prefill?.start_date ?? undefined) || undefined,
      end_date: parseLocalDateSafe(opportunity?.end_date ?? prefill?.end_date ?? undefined) || undefined,
      adults_count: opportunity?.adults_count ?? opportunity?.passengers_count ?? prefill?.adults_count ?? 1,
      children_count: opportunity?.children_count ?? prefill?.children_count ?? 0,
      children_ages: opportunity?.children_ages ?? [],
      estimated_value: opportunity?.manual_estimated_value ?? opportunity?.estimated_value ?? prefill?.estimated_value ?? 0,
      notes: opportunity?.notes || prefill?.notes || "",
      assigned_team_member_id: opportunity?.assigned_team_member_id || "__owner__",
    },
  });

  // Ditado: associa o cliente citado somente quando o nome bate com um único cadastro.
  const prefillDoneRef = useRef(false);
  useEffect(() => {
    if (opportunity || prefillDoneRef.current || !prefill?.client_name || !clients.length) return;
    prefillDoneRef.current = true;
    const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const wanted = norm(prefill.client_name);
    const matches = clients.filter((c: any) => norm(c.name || "").includes(wanted) || wanted.includes(norm(c.name || "x")));
    if (matches.length === 1) form.setValue("client_id", (matches[0] as any).id, { shouldValidate: true });
  }, [clients, prefill, opportunity]);

  const handleSubmit = async (data: FormData) => {
    if (pendingDestination) {
      form.setError("destination", { message: "Selecione a cidade digitada na lista ou limpe a busca." });
      return;
    }
    const totalPassengers = (data.adults_count || 0) + (data.children_count || 0);
    const validDrafts = followupDrafts.filter((d) => d.follow_up_date);
    const firstDate = validDrafts.map((d) => d.follow_up_date).sort()[0];
    const payload = {
      client_id: data.client_id,
      destination: data.destination,
      start_date: data.start_date ? format(data.start_date, "yyyy-MM-dd") : null,
      end_date: data.end_date ? format(data.end_date, "yyyy-MM-dd") : null,
      adults_count: data.adults_count,
      children_count: data.children_count,
      children_ages: (data.children_ages || [])
        .slice(0, data.children_count)
        .filter((n): n is number => typeof n === "number" && Number.isFinite(n)),
      passengers_count: totalPassengers,
      estimated_value: data.estimated_value,
      notes: data.notes,
      // Keep the legacy single-date column in sync with the earliest follow-up,
      // so existing card badges and queries keep working. Send null (not
      // undefined) when all drafts were removed, otherwise the key is stripped
      // from the JSON payload and the column keeps its stale value — causing
      // the deleted follow-up to reappear on reopen.
      ...(opportunity && !remindersLoading && hydratedForIdRef.current === opportunity.id ? { follow_up_date: firstDate ?? null } : {}),
    };

    // Somente a conta proprietária pode definir/alterar o responsável.
    if (isMaster) {
      (payload as Record<string, unknown>).assigned_team_member_id =
        data.assigned_team_member_id && data.assigned_team_member_id !== "__owner__"
          ? data.assigned_team_member_id
          : null;
    }

    let opportunityId = opportunity?.id;
    if (opportunity) {
      const { estimated_value, ...rest } = payload;
      await updateOpportunity({ id: opportunity.id, ...rest, ...(opportunity.linked_quote_id ? {} : { estimated_value }) });
    } else {
      const created: any = await new Promise((resolve, reject) => {
        createOpportunity(payload, {
          onSuccess: (res: any) => resolve(res),
          onError: (err: any) => reject(err),
        } as any);
      });
      opportunityId = created?.id;
      if (created?.id && targetStage && created.stage_id !== targetStage.id) {
        try {
          await updateStage({
            id: created.id,
            fromStage: created.stage,
            toStage: targetStage.legacy_key || created.stage,
            toStageId: targetStage.id,
            fromStageId: created.stage_id ?? undefined,
            toStageLabel: targetStage.name,
          });
        } catch { /* permanece na primeira etapa */ }
      }
    }

    if (opportunity && opportunityId && !remindersLoading && hydratedForIdRef.current === opportunity.id) {
      await syncFollowups({ opportunity_id: opportunityId, drafts: validDrafts });
    }
    onSuccess();
  };

  const addFollowup = () => {
    setFollowupDrafts((prev) => [...prev, { follow_up_date: "", note: "" }]);
  };

  const updateDraft = (index: number, patch: Partial<FollowupDraft>) => {
    setFollowupDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  };

  const removeDraft = (index: number) => {
    setFollowupDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-col flex-1 min-h-0"
      >
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1 -mr-1">

        {opportunity?.id && (
          <div ref={bookingSectionRef}>
            <OpportunityRequestedServices
              opportunityId={opportunity.id}
              autoFocus={focusSection === "booking-request"}
            />
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="client_id"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Cliente *</FormLabel>
                <FormControl>
                  <ClientSelector
                    value={
                      field.value
                        ? {
                            id: field.value,
                            name:
                              clients.find((c) => c.id === field.value)?.name || "",
                          }
                        : null
                    }
                    onChange={(client) => field.onChange(client?.id || "")}
                    required
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="destination"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Destino *</FormLabel>
                <FormControl>
                  <OpportunityDestinations value={field.value} onChange={field.onChange} onPendingChange={setPendingDestination} initialSearch={!opportunity ? prefill?.destination || "" : ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {isMaster && (
            <FormField
              control={form.control}
              name="assigned_team_member_id"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Responsável</FormLabel>
                  <Select value={field.value || "__owner__"} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o responsável" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="__owner__">Eu (proprietária da conta)</SelectItem>
                      {teamMembers
                        .filter((m) => m.status === "active")
                        .map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.full_name}
                            {m.role_title ? ` — ${m.role_title}` : ""}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="start_date"
            render={({ field }) => (
              <FormItem className="flex flex-col md:col-span-2">
                <FormControl>
                  <div className="space-y-3">
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de período">
                    {([['range', 'Ida e volta'], ['outbound', 'Só ida'], ['return', 'Só volta']] as const).map(([mode, label]) =>
                      <Button key={mode} type="button" size="sm" variant={periodMode === mode ? "default" : "outline"} aria-pressed={periodMode === mode}
                        onClick={() => {
                          setPeriodMode(mode);
                          if (mode === "outbound") form.setValue("end_date", undefined, { shouldDirty: true });
                          if (mode === "return") form.setValue("start_date", undefined, { shouldDirty: true });
                        }}>{label}</Button>)}
                  </div>
                  <TripDatePicker
                    id="opportunity-trip-period"
                    label="Período da viagem"
                    mode={periodMode === "range" ? "range" : "single"}
                    labelVariant="form"
                    dateFormat="short"
                    allowClear
                    placeholder={periodMode === "range" ? "Selecione ida e volta" : periodMode === "return" ? "Selecione a volta" : "Selecione a ida"}
                    start={toYMD(periodMode === "return" ? form.watch("end_date") : field.value)}
                    end={toYMD(form.watch("end_date"))}
                    onChange={({ start, end }) => {
                      field.onChange(periodMode === "return" ? undefined : parseYMD(start));
                      form.setValue("end_date", parseYMD(periodMode === "return" ? start : periodMode === "range" ? end : ""), { shouldDirty: true });
                    }}
                  />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="adults_count"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adultos</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="children_count"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Crianças</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {form.watch("children_count") > 0 && (
            <div className="md:col-span-2 space-y-2">
              <p className="text-sm font-medium">Idade das crianças</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Array.from({ length: Math.min(form.watch("children_count"), 20) }).map((_, i) => {
                  const ages = form.watch("children_ages") || [];
                  return (
                    <label key={i} className="space-y-1 text-xs text-muted-foreground">
                      <span>Criança {i + 1}</span>
                      <Input
                        type="number"
                        min={0}
                        max={17}
                        placeholder="Idade"
                        aria-label={`Idade da criança ${i + 1}`}
                        value={ages[i] ?? ""}
                        onChange={(e) => {
                          const next = [...ages];
                          const v = e.target.value;
                          next[i] = v === "" ? (undefined as unknown as number) : Math.min(17, Math.max(0, parseInt(v) || 0));
                          form.setValue("children_ages", next, { shouldDirty: true });
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <FormField
            control={form.control}
            name="estimated_value"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Valor do orçamento ({opportunity?.site_offer_currency || "R$"})</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0"
                    readOnly={!!opportunity?.linked_quote_id || opportunity?.quote_value_unavailable}
                    value={opportunity?.linked_quote_id ? opportunity.estimated_value : field.value === 0 || field.value === undefined ? "" : field.value}
                    onChange={(e) => {
                      const v = e.target.value;
                      field.onChange(v === "" ? 0 : parseFloat(v) || 0);
                    }}
                    onFocus={(e) => e.target.select()}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">{opportunity?.linked_quote_id ? "Valor do orçamento vinculado mais recente. Altere o valor no próprio orçamento." : opportunity?.quote_value_unavailable ? "Não foi possível consultar o orçamento vinculado. Feche e abra novamente para tentar." : "Opcional. Preencha quando houver um valor disponível."}</p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {opportunity && <div className="space-y-3 rounded-lg border border-border/50 bg-muted/20 p-3">
          <div className="flex items-center justify-between">
            <FormLabel className="text-sm">Lembretes</FormLabel>
            <Button type="button" variant="outline" size="sm" onClick={addFollowup}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
            </Button>
          </div>

          {remindersError ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar os lembretes. Feche e abra a oportunidade para tentar novamente.</p> : followupDrafts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhum lembrete. Clique em "Adicionar" para programar lembretes para este cliente.
            </p>
          ) : (
            followupDrafts.map((draft, index) => {
              const parsedDate = draft.follow_up_date
                ? (() => {
                    const [y, m, d] = draft.follow_up_date.split("-").map(Number);
                    return new Date(y, (m || 1) - 1, d || 1);
                  })()
                : undefined;
              return (
                <div key={index} className="space-y-2 rounded-md border bg-background p-3">
                  <div className="flex items-start gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className={cn(
                            "flex-1 pl-3 text-left font-normal",
                            !parsedDate && "text-muted-foreground"
                          )}
                        >
                          {parsedDate
                            ? format(parsedDate, "dd/MM/yyyy", { locale: ptBR })
                            : "Selecione a data"}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={parsedDate}
                          onSelect={(d) =>
                            updateDraft(index, {
                              follow_up_date: d ? format(d, "yyyy-MM-dd") : "",
                            })
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeDraft(index)}
                      aria-label="Remover lembrete"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <Textarea
                    placeholder="O que deseja lembrar?"
                    value={draft.note}
                    onChange={(e) => updateDraft(index, { note: e.target.value })}
                    rows={2}
                  />
                </div>
              );
            })
          )}
        </div>}

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Observações</FormLabel>
              <FormControl>
                <Textarea placeholder="Notas sobre a oportunidade..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        </div>

        <div className="flex justify-end gap-2 pt-3 mt-2 border-t bg-background">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isCreating || isSyncing || (!!opportunity && (!!remindersError || remindersLoading || opportunity.quote_value_unavailable))}>
            {opportunity ? "Salvar" : "Criar"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

