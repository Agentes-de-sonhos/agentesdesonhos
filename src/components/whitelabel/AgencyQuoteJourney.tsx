import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Plane, BedDouble, Car, Bus, Ticket, ShieldCheck, Ship, Compass,
  ArrowLeft, ArrowRight, CheckCircle2, Loader2, Send, AlertCircle, Plus, Trash2, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { isEditorialTheme } from "@/lib/agencySiteTheme";
import { portalThemeClass } from "@/lib/agencySitePortalTheme";
import { RouteLegsEditor } from "@/components/whitelabel/RouteLegsEditor";
import { TripDatePicker } from "@/components/whitelabel/TripDatePicker";
import { LocationSearchInput } from "@/components/whitelabel/LocationSearchInput";
import { DestinationTagsInput } from "@/components/whitelabel/DestinationTagsInput";
import {
  EMPTY_CONTACT, REQUEST_SERVICES,
  mergeServiceValues, isMultiRoute, serviceByKey, validateContactStep,
  type ContactValues, type RequestField, type RequestService, type ServiceValues,
  buildRequestSummary, resolveDestination,
} from "@/lib/agencySiteRequests";
import {
  applyRouteToContext, buildJourneyPayload, contextFromService, describeContext,
  emptyRouteLegs, emptyTripContext, formatChildAges, serializeRoute, syncChildAges,
  type JourneyEntry, type RouteLeg, type TripContext,
} from "@/lib/agencyQuoteJourney";
import { isTravelerField } from "@/lib/agencyJourneyFlow";
import {
  extraOccurrence, inheritedOccurrence, newOccurrenceId, occurrenceLabel, occurrencePlan,
  validateOccurrence,
  type Occurrence, type ServiceGroup,
} from "@/lib/agencyJourneyOccurrences";
import { WhatsappGroupInvite } from "@/components/whitelabel/WhatsappGroupInvite";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { isImmHostname } from "@/lib/agencyDomains";
import { focusNextField, useKeyboardInset, useRevealFocusedField } from "@/hooks/useKeyboardInsets";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { ClientAccountInvite, notifyTripCartAdded, useTripCart, useTripCartAccount } from "@/components/whitelabel/TripCart";
import { newTripItemId, tripItemFits } from "@/lib/tripCart";

export const SERVICE_ICONS: Record<string, typeof Plane> = {
  aereo: Plane,
  hospedagem: BedDouble,
  carro: Car,
  transfer: Bus,
  ingressos: Ticket,
  seguro: ShieldCheck,
  cruzeiros: Ship,
  pacotes: Compass,
};

/** Rótulos usados na escolha de serviços adicionais. */
const PICK_LABELS: Record<string, string> = { pacotes: "Outros serviços" };

const pickLabel = (service: RequestService) => PICK_LABELS[service.key] ?? service.label;

/** Título curto do complemento de cada serviço inicial. */
const PRIMARY_HEADINGS: Record<string, { title: string; text: string }> = {
  aereo: { title: "Preferências do seu voo", text: "Só o que falta para o consultor cotar com precisão." },
  hospedagem: { title: "Preferências da sua hospedagem", text: "Só o que falta para o consultor cotar com precisão." },
  carro: { title: "Preferências do seu aluguel de carro", text: "Só o que falta para o consultor cotar com precisão." },
  transfer: { title: "Preferências do seu transfer", text: "Só o que falta para o consultor cotar com precisão." },
  ingressos: { title: "Preferências dos seus ingressos", text: "Só o que falta para o consultor cotar com precisão." },
  seguro: { title: "Preferências do seu seguro viagem", text: "Só o que falta para o consultor cotar com precisão." },
  cruzeiros: { title: "Preferências do seu cruzeiro", text: "Só o que falta para o consultor cotar com precisão." },
  pacotes: { title: "Preferências da sua viagem", text: "Só o que falta para o consultor cotar com precisão." },
};

const PICK_TEXT =
  "Selecione os demais serviços que você gostaria de incluir na sua solicitação. Você poderá informar os detalhes na próxima etapa.";

type Stage = "primary" | "pick" | "additional" | "contact";

const INPUT_CLASS =
  "mt-1.5 rounded-xl border-border/60 bg-background shadow-none focus-visible:ring-2 focus-visible:ring-primary/30";

function FieldControl({
  field, value, error, onChange, editorial,
}: {
  field: RequestField;
  value: string | boolean;
  error?: string;
  onChange: (value: string | boolean) => void;
  editorial?: boolean;
}) {
  const id = `wlq-${field.name}`;
  const describedBy = error ? `${id}-error` : field.help ? `${id}-help` : undefined;

  if (field.type === "checkbox") {
    return (
      <div className={field.span === 2 ? "md:col-span-2" : ""}>
        <div className="flex items-center gap-2">
          <Checkbox id={id} checked={value === true} onCheckedChange={(v) => onChange(v === true)} />
          <Label htmlFor={id} className="text-sm font-normal">{field.label}</Label>
        </div>
      </div>
    );
  }

  if (field.search) {
    return (
      <LocationSearchInput
        id={id}
        label={field.label}
        kind={field.search}
        value={String(value ?? "")}
        onChange={onChange}
        placeholder={field.placeholder}
        error={error}
        help={field.help}
        required={field.required}
        editorial={editorial}
        className={field.span === 2 ? "md:col-span-2" : ""}
      />
    );
  }

  if (field.type === "tags") {
    return (
      <DestinationTagsInput
        id={id}
        label={field.label}
        value={String(value ?? "")}
        onChange={onChange}
        placeholder={field.placeholder}
        error={error}
        help={field.help}
        required={field.required}
        editorial={editorial}
        className={field.span === 2 ? "md:col-span-2" : ""}
      />
    );
  }

  if (field.type === "date") {
    return (
      <TripDatePicker
        id={id}
        label={field.label}
        mode="single"
        start={String(value ?? "")}
        onChange={({ start }) => onChange(start)}
        editorial={editorial}
        error={error}
        help={field.help}
        required={field.required}
        className={field.span === 2 ? "md:col-span-2" : ""}
      />
    );
  }

  return (
    <div className={`min-w-0 ${field.span === 2 || field.type === "textarea" ? "md:col-span-2" : ""}`}>
      <Label htmlFor={id} className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        {field.label}
        {field.required ? (
          <span aria-hidden="true" className="wl-required ml-0.5 text-destructive">*</span>
        ) : (
          <span className="ml-1 font-normal normal-case tracking-normal text-muted-foreground/80">(opcional)</span>
        )}
      </Label>

      {field.type === "select" ? (
        <Select value={String(value ?? "")} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={id} aria-invalid={!!error} aria-describedby={describedBy} className={`${INPUT_CLASS} ${error ? "border-destructive" : ""}`}>
            <SelectValue placeholder="Selecione" />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((option) => (
              <SelectItem key={option} value={option}>{option}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.type === "textarea" ? (
        <Textarea
          id={id}
          className={`${INPUT_CLASS} min-h-20`}
          value={String(value ?? "")}
          placeholder={field.placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          className={`${INPUT_CLASS} ${error ? "border-destructive" : ""}`}
          type={field.type === "number" ? "number" : field.type}
          inputMode={field.type === "number" ? "numeric" : undefined}
          min={field.min}
          max={field.max}
          value={String(value ?? "")}
          placeholder={field.placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">{error}</p>
      ) : field.help ? (
        <p id={`${id}-help`} className="mt-1 text-xs text-muted-foreground">{field.help}</p>
      ) : null}
    </div>
  );
}

/** Opção de serviço adicional — seleção múltipla, sem abrir formulário. */
function ServiceChoiceRow({
  service, selected, onToggle, hostname,
}: {
  service: RequestService;
  selected: boolean;
  onToggle: () => void;
  hostname: string;
}) {
  const Icon = SERVICE_ICONS[service.key] ?? Compass;
  const imm = isImmHostname(hostname);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      data-testid={`wlq-choice-${service.key}`}
      onClick={onToggle}
      className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        selected
          ? imm ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90" : "border-primary bg-primary/5"
          : "border-border/60 hover:border-primary/50 hover:bg-primary/[0.03]"
      }`}
    >
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${selected ? (imm ? "bg-white/20 text-white" : "bg-primary text-primary-foreground") : "bg-primary/10 text-primary"}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className={`min-w-0 flex-1 text-sm font-medium ${selected && imm ? "text-primary-foreground" : "text-foreground"}`}>{pickLabel(service)}</span>
      <span
        aria-hidden="true"
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${
          selected ? (imm ? "border-white bg-white text-primary" : "border-primary bg-primary text-primary-foreground") : "border-border"
        }`}
      >
        {selected ? <Check className="h-3.5 w-3.5" /> : null}
      </span>
    </button>
  );
}

export interface AgencyQuoteJourneyProps {
  hostname: string;
  agencyName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Serviço escolhido na primeira dobra — vira o serviço principal. */
  primaryService: string;
  /** Valores já digitados na cotação rápida. */
  quickValues: ServiceValues;
  /** Em vitrines de resorts, restringe hospedagem à seleção indicada. */
  resortChoices?: string[];
  /** Rota estruturada de multidestinos vinda da cotação rápida (aéreo). */
  quickRoute?: RouteLeg[];
  /** @deprecated a jornada nunca fecha o modal para editar. */
  onEditQuickValues?: () => void;
  privacyUrl?: string;
  termsUrl?: string;
  /**
   * Chamado ao fechar a confirmação de envio, DEPOIS da limpeza total.
   * Padrão: volta para a página inicial do site da agência.
   */
  onCompleted?: () => void;
}

interface DraftShape {
  sig: string;
  stage: Stage;
  context: TripContext;
  groups: ServiceGroup[];
  selection: string[];
  stepIndex: number;
  contact: ContactValues;
}

/**
 * Assistente de preenchimento da solicitação White Label — uma única janela.
 *
 * Etapas: complemento do serviço inicial -> escolha de serviços adicionais ->
 * um formulário por serviço adicional (com ocorrências múltiplas) -> contato,
 * que já envia. Não existe tela de revisão.
 */
export function AgencyQuoteJourney({
  hostname,
  agencyName,
  open,
  onOpenChange,
  primaryService,
  quickValues,
  resortChoices,
  quickRoute,
  privacyUrl = "/politicasdeprivacidade",
  termsUrl = "/termosdeuso",
  onCompleted,
}: AgencyQuoteJourneyProps) {
  const accountCart = useTripCartAccount();
  const editorial = isEditorialTheme(hostname);
  const { state, error, submit, reset } = useAgencySiteRequest(hostname);

  const limitedResorts = primaryService === "hospedagem" && !!resortChoices?.length;
  const draftKey = `wl-journey:${hostname}:${primaryService}${limitedResorts ? ":resorts" : ""}`;
  const signature = useMemo(
    () => JSON.stringify({ quickValues, quickRoute: quickRoute ?? [] }),
    [quickValues, quickRoute],
  );

  const [stage, setStage] = useState<Stage>("primary");
  const [context, setContext] = useState<TripContext>(() => emptyTripContext());
  const [groups, setGroups] = useState<ServiceGroup[]>([]);
  const [stepIndex, setStepIndex] = useState(1);
  const [selection, setSelection] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});
  const [contact, setContact] = useState<ContactValues>(EMPTY_CONTACT);
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState("");
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const submittingRef = useRef(false);
  const completedRef = useRef(false);

  const keyboardInset = useKeyboardInset(open);
  useRevealFocusedField(bodyRef, open);

  const buildFreshGroups = useCallback((): { groups: ServiceGroup[]; context: TripContext } => {
    const service = serviceByKey(primaryService, hostname);
    const merged = mergeServiceValues(service, quickValues);
    const legs = quickRoute?.length ? quickRoute.map((l) => ({ ...l })) : emptyRouteLegs();
    let baseContext = contextFromService(service.key, merged, emptyTripContext());
    if (isMultiRoute(service, merged)) {
      baseContext = applyRouteToContext(baseContext, String(merged.origem ?? ""), legs);
    }
    return {
      context: baseContext,
      groups: [
        {
          key: service.key,
          items: [{ id: newOccurrenceId(service.key), values: merged, legs, baseline: { ...merged } }],
        },
      ],
    };
  }, [primaryService, quickValues, quickRoute, hostname]);

  /** Zera TODO o estado da jornada: nenhuma solicitação herda a anterior. */
  const resetJourney = useCallback(() => {
    // Depois de concluir, o rascunho não volta a ser gravado: nada da
    // solicitação anterior pode ressurgir para o próximo cliente.
    completedRef.current = true;
    try {
      sessionStorage.removeItem(draftKey);
    } catch { /* ignore */ }
    const fresh = buildFreshGroups();
    setContext(fresh.context);
    setGroups(fresh.groups);
    setSelection([]);
    setStepIndex(1);
    setStage("primary");
    setErrors({});
    setContact(EMPTY_CONTACT);
    setContactErrors({});
    setHoneypot("");
    submittingRef.current = false;
    reset();
  }, [buildFreshGroups, draftKey, reset]);

  /** Ao abrir: retoma o rascunho da sessão ou monta a etapa inicial. */
  useEffect(() => {
    if (!open) return;
    let restored = false;
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as DraftShape;
        if (draft?.sig === signature && draft.groups?.length) {
          setStage(draft.stage ?? "primary");
          setContext(draft.context);
          setGroups(draft.groups);
          setSelection(draft.selection ?? []);
          setStepIndex(draft.stepIndex ?? 1);
          setContact(draft.contact ?? EMPTY_CONTACT);
          restored = true;
        }
      }
    } catch { /* rascunho inválido: começa limpo */ }

    if (!restored) {
      const fresh = buildFreshGroups();
      setContext(fresh.context);
      setGroups(fresh.groups);
      setSelection([]);
      setStepIndex(1);
      setStage("primary");
      // Sem rascunho compatível NADA é reaproveitado: contato e observações
      // da solicitação anterior também são descartados.
      setContact(EMPTY_CONTACT);
      setHoneypot("");
    }
    setErrors({});
    setContactErrors({});
    submittingRef.current = false;
    completedRef.current = false;
    if (state !== "idle") reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, primaryService, signature]);

  /** Rascunho de sessão: fechar e reabrir não perde nada. */
  useEffect(() => {
    if (!open || !groups.length || state === "success" || completedRef.current) return;
    try {
      const draft: DraftShape = { sig: signature, stage, context, groups, selection, stepIndex, contact };
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
    } catch { /* quota */ }
  }, [open, draftKey, signature, stage, context, groups, selection, stepIndex, contact, state]);

  const groupIndex = stage === "primary" ? 0 : stepIndex;
  const group = groups[groupIndex];
  const groupService = useMemo(
    (): RequestService => {
      const original = serviceByKey(group?.key ?? primaryService, hostname);
      if (!limitedResorts || groupIndex !== 0) return original;
      return {
        ...original,
        fields: original.fields
          .filter((field) => !["tipo_hospedagem", "categoria", "regime"].includes(field.name))
          .map((field) => field.name === "destino" ? {
            ...field, label: "Resort Vila Galé", type: "select", options: resortChoices,
            search: undefined, span: 2,
          } : field),
      };
    },
    [group?.key, primaryService, limitedResorts, groupIndex, resortChoices],
  );
  const isPrimaryStep = stage === "primary";

  const complements = useMemo(
    () => REQUEST_SERVICES.filter((s) => s.key !== (groups[0]?.key ?? primaryService)),
    [groups, primaryService],
  );

  const totalSteps = limitedResorts ? 2 : 3 + Math.max(0, groups.length - 1);
  const currentStep =
    stage === "primary" ? 1 : stage === "pick" ? 2 : stage === "additional" ? stepIndex + 2 : totalSteps;
  const isLastStep = stage === "contact";

  const childCount = context.criancas;

  const updateOccurrence = useCallback(
    (occId: string, patch: (values: ServiceValues) => ServiceValues, legs?: RouteLeg[]) => {
      setGroups((prev) =>
        prev.map((g, gi) =>
          gi !== groupIndex
            ? g
            : {
                ...g,
                items: g.items.map((item) =>
                  item.id !== occId ? item : { ...item, values: patch(item.values), legs: legs ?? item.legs },
                ),
              },
        ),
      );
    },
    [groupIndex],
  );

  const setValue = useCallback(
    (occId: string, name: string, value: string | boolean) => {
      updateOccurrence(occId, (values) => ({ ...values, [name]: value }));
      setErrors((prev) => {
        if (!prev[occId]?.[name]) return prev;
        const next = { ...prev, [occId]: { ...prev[occId] } };
        delete next[occId][name];
        return next;
      });
    },
    [updateOccurrence],
  );

  const setLegs = useCallback(
    (occId: string, legs: RouteLeg[]) => {
      updateOccurrence(
        occId,
        (values) => ({ ...values, rota_multidestinos: serializeRoute(String(values.origem ?? ""), legs) }),
        legs,
      );
      setErrors((prev) => ({ ...prev, [occId]: {} }));
    },
    [updateOccurrence],
  );

  const addOccurrence = () => {
    setGroups((prev) =>
      prev.map((g, gi) => (gi !== groupIndex ? g : { ...g, items: [...g.items, extraOccurrence(groupService, context)] })),
    );
  };

  const removeOccurrence = (occId: string) => {
    setGroups((prev) =>
      prev.map((g, gi) => (gi !== groupIndex ? g : { ...g, items: g.items.filter((i) => i.id !== occId) })),
    );
  };

  /** Valida o passo atual e atualiza o contexto compartilhado. */
  const commitStep = (): boolean => {
    if (!group) return false;
    const found: Record<string, Record<string, string>> = {};
    let hasError = false;

    group.items.forEach((item, index) => {
      const role = isPrimaryStep && index === 0 ? "primary" : "additional";
      const itemErrors = validateOccurrence(groupService, item, {
        role,
        childAges: context.idades_criancas,
        childCount,
      });
      if (limitedResorts && role === "primary" && !resortChoices?.includes(String(item.values.destino ?? ""))) {
        itemErrors.destino = "Escolha um dos seis resorts Vila Galé.";
      }
      if (Object.keys(itemErrors).length) hasError = true;
      found[item.id] = itemErrors;
    });

    setErrors(found);
    if (hasError) {
      window.requestAnimationFrame(() => {
        const first = bodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]');
        first?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (first?.tabIndex !== undefined) first.focus?.();
      });
      return false;
    }

    if (isPrimaryStep) {
      const first = group.items[0];
      let next = contextFromService(groupService.key, first.values, {
        ...context,
        idades_criancas: syncChildAges(context.idades_criancas, childCount),
      });
      if (groupService.key === "aereo" && isMultiRoute(groupService, first.values)) {
        next = applyRouteToContext(next, String(first.values.origem ?? ""), first.legs);
      }
      setContext(next);
    }
    return true;
  };

  const goToStage = (next: Stage) => {
    setStage(next);
    setErrors({});
    window.requestAnimationFrame(() => bodyRef.current?.scrollTo?.({ top: 0 }));
  };

  const handlePrimaryContinue = () => {
    if (!commitStep()) return;
    goToStage(limitedResorts ? "contact" : "pick");
  };

  const startSelected = (keys: string[]) => {
    const base = groups.slice(0, 1);
    const added = keys.map((key) => ({
      key,
      items: [inheritedOccurrence(serviceByKey(key, hostname), context)],
    }));
    setGroups([...base, ...added]);
    setSelection([]);
    if (!added.length) {
      goToStage("contact");
      return;
    }
    setStepIndex(1);
    goToStage("additional");
  };

  const handlePickContinue = () => startSelected(selection);

  const handleAdditionalContinue = () => {
    if (!commitStep()) return;
    if (stepIndex + 1 < groups.length) {
      setStepIndex(stepIndex + 1);
      goToStage("additional");
      return;
    }
    goToStage("contact");
  };

  const handleAdditionalBack = () => {
    if (stepIndex > 1) {
      setStepIndex(stepIndex - 1);
      goToStage("additional");
      return;
    }
    goToStage("pick");
  };

  const handleContactBack = () => {
    if (limitedResorts) {
      goToStage("primary");
      return;
    }
    if (groups.length > 1) {
      setStepIndex(groups.length - 1);
      goToStage("additional");
      return;
    }
    goToStage("pick");
  };

  const entriesForPayload = (): JourneyEntry[] =>
    groups.flatMap((g) => {
      const service = serviceByKey(g.key, hostname);
      const hasAgesField = service.fields.some((f) => f.name === "idades_criancas");
      return g.items.map((item) => ({
        key: g.key,
        values: {
          ...item.values,
          idades_criancas: hasAgesField
            ? formatChildAges(context.idades_criancas)
            : (item.values.idades_criancas as string) ?? "",
        },
      }));
    });

  const handleSubmit = async () => {
    // Trava síncrona: dois toques rápidos geram UM único envio.
    if (submittingRef.current || state === "submitting") return;
    const found = validateContactStep(contact);
    setContactErrors(found);
    if (Object.keys(found).length) return;
    const entries = entriesForPayload();
    if (!entries.length) return;
    submittingRef.current = true;
    const parts = buildJourneyPayload(entries, context);
    try {
      await submit({
        ...parts,
        lead_name: contact.lead_name,
        lead_phone: contact.lead_phone,
        lead_email: contact.lead_email,
        preferred_channel: contact.lead_phone.trim() ? "WhatsApp" : "E-mail",
        best_time: "Qualquer horário",
        notes: contact.notes,
        consent: contact.consent,
        consent_version: "v1",
        honeypot,
      });
    } finally {
      submittingRef.current = false;
    }
    try {
      sessionStorage.removeItem(draftKey);
    } catch { /* ignore */ }
  };

  /**
   * Cesta "Minha Viagem": guarda os serviços desta janela para enviar tudo
   * junto depois, em vez de mandar agora. Só existe nos sites com a cesta ligada.
   */
  const tripCart = useTripCart();
  const handleAddToTrip = () => {
    if (!tripCart) return;
    const now = new Date().toISOString();
    const pending = entriesForPayload().map((entry) => {
      const service = serviceByKey(entry.key, hostname);
      const summary = buildRequestSummary(service, entry.values).replace(/^Serviço: [^|]*\|?\s*/, "");
      return {
        id: newTripItemId(), service_key: service.key, title: service.label,
        summary: accountCart && contact.notes.trim() ? `${summary} | Observações: ${contact.notes.trim()}` : summary,
        destination: resolveDestination(entry.values), added_at: now,
      };
    });
    // Nenhum detalhe é cortado em silêncio: o item que não cabe é devolvido ao cliente.
    if (pending.some((item) => !tripItemFits(item))) {
      toast.error("Este serviço tem muitos detalhes para um único item. Reduza as observações ou divida a seleção em mais itens, sem perder informações.");
      return;
    }
    const added = tripCart.add(pending);
    notifyTripCartAdded(added, tripCart.openCart);
    if (added > 0) {
      resetJourney();
      onOpenChange(false);
    }
  };

  /** Fechar a confirmação: limpa tudo, fecha a janela e volta para a home. */
  const handleSuccessClose = () => {
    resetJourney();
    onOpenChange(false);
    if (onCompleted) {
      onCompleted();
      return;
    }
    try {
      window.location.assign(agencySiteHref("/"));
    } catch { /* ambiente sem navegação */ }
  };

  const heading = limitedResorts ? {
    title: "Cote sua hospedagem na Vila Galé",
    text: "Escolha o resort e informe os dados da estadia. A Karibu prepara a cotação para você.",
  } : PRIMARY_HEADINGS[groupService.key] ?? {
    title: "Confirme os últimos detalhes",
    text: groupService.intro,
  };
  const HeaderIcon =
    SERVICE_ICONS[stage === "pick" || stage === "contact" ? (groups[0]?.key ?? primaryService) : groupService.key] ??
    Compass;

  const contextLines = describeContext(context);
  const totalServices = groups.reduce((sum, g) => sum + g.items.length, 0);

  const submitError = state === "error" && error ? (
    <div
      role="alert"
      className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{error}</span>
    </div>
  ) : null;

  const renderOccurrence = (item: Occurrence, index: number, total: number) => {
    const role = isPrimaryStep && index === 0 ? "primary" : "additional";
    const plan = occurrencePlan(groupService, item.values, role, item.baseline);
    const occErrors = errors[item.id] ?? {};

    return (
      <div key={item.id} className={index > 0 ? "border-t border-border/50 pt-5" : ""}>
        {total > 1 && (
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foreground">
              {occurrenceLabel(groupService.label, index, total)}
            </p>
            {index > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => removeOccurrence(item.id)}
                aria-label={`Remover ${occurrenceLabel(groupService.label, index, total)}`}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remover
              </Button>
            )}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {/* Viajantes (adultos, crianças e idades) vêm da primeira etapa:
              ficam herdados no estado e no payload, sem reaparecer aqui. */}
          {plan.fields
            .filter((f) => !isTravelerField(f.name))
            .map((field) => (
              <FieldControl
                key={field.name}
                field={field}
                value={item.values[field.name] ?? ""}
                error={occErrors[field.name] || undefined}
                onChange={(v) => setValue(item.id, field.name, v)}
                editorial={editorial}
              />
            ))}

          {plan.period && (
            <TripDatePicker
              id={`wlq-periodo-${item.id}`}
              label={plan.period.label}
              mode={plan.period.mode}
              start={String(item.values[plan.period.start] ?? "")}
              end={String(item.values[plan.period.end] ?? "")}
              onChange={({ start, end }) =>
                updateOccurrence(item.id, (values) => ({
                  ...values,
                  [plan.period!.start]: start,
                  [plan.period!.end]: end,
                }))
              }
              editorial={editorial}
              required
              error={occErrors.periodo || undefined}
              className="md:col-span-2"
            />
          )}

          {plan.multiRoute && (
            <RouteLegsEditor
              legs={item.legs.length ? item.legs : emptyRouteLegs()}
              onChange={(next) => setLegs(item.id, next)}
              errors={occErrors}
              editorial={editorial}
              idPrefix={`wlq-rota-${item.id}`}
              className="md:col-span-2"
            />
          )}
        </div>
      </div>
    );
  };

  const serviceStep = group ? (
    <div>
      {contextLines.length > 0 && (
        <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
          {contextLines.map((line) => `${line.label}: ${line.value}`).join(" · ")}
        </p>
      )}

      <div className="space-y-5">
        {group.items.map((item, index) => renderOccurrence(item, index, group.items.length))}
      </div>

      {!limitedResorts && <button
        type="button"
        onClick={addOccurrence}
        data-testid="wlq-add-occurrence"
        className="wl-add-action mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> Adicionar outro {groupService.label.toLowerCase()}
      </button>}
    </div>
  ) : null;

  const pickStep = (
    <div>
      <p className="text-sm leading-relaxed text-muted-foreground">{PICK_TEXT}</p>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {complements.map((service) => (
          <ServiceChoiceRow
            key={service.key}
            hostname={hostname}
            service={service}
            selected={selection.includes(service.key)}
            onToggle={() =>
              setSelection((prev) =>
                prev.includes(service.key) ? prev.filter((k) => k !== service.key) : [...prev, service.key],
              )
            }
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => startSelected([])}
        className="mt-5 text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
      >
        Enviar somente {serviceByKey(groups[0]?.key ?? primaryService, hostname).label.toLowerCase()}
      </button>
    </div>
  );

  const contactStep = (
    <div>
      <ClientAccountInvite className="mb-5" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 md:col-span-2">
          <Label htmlFor="wlq_lead_name" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            Nome <span aria-hidden="true" className="wl-required text-destructive">*</span>
          </Label>
          <Input
            id="wlq_lead_name"
            className={INPUT_CLASS}
            autoComplete="name"
            value={contact.lead_name}
            aria-invalid={!!contactErrors.lead_name}
            aria-describedby={contactErrors.lead_name ? "wlq_lead_name-error" : undefined}
            onChange={(e) => setContact((c) => ({ ...c, lead_name: e.target.value }))}
          />
          {contactErrors.lead_name && (
            <p id="wlq_lead_name-error" role="alert" className="mt-1 text-xs text-destructive">
              {contactErrors.lead_name}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <Label htmlFor="wlq_lead_phone" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            WhatsApp
          </Label>
          <Input
            id="wlq_lead_phone"
            className={INPUT_CLASS}
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 90000-0000"
            value={contact.lead_phone}
            aria-invalid={!!contactErrors.lead_phone}
            aria-describedby={contactErrors.lead_phone ? "wlq_lead_phone-error" : undefined}
            onChange={(e) => setContact((c) => ({ ...c, lead_phone: e.target.value }))}
          />
          {contactErrors.lead_phone && (
            <p id="wlq_lead_phone-error" role="alert" className="mt-1 text-xs text-destructive">
              {contactErrors.lead_phone}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <Label htmlFor="wlq_lead_email" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            E-mail
          </Label>
          <Input
            id="wlq_lead_email"
            className={INPUT_CLASS}
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            value={contact.lead_email}
            aria-invalid={!!contactErrors.lead_email}
            aria-describedby={contactErrors.lead_email ? "wlq_lead_email-error" : undefined}
            onChange={(e) => setContact((c) => ({ ...c, lead_email: e.target.value }))}
          />
          {contactErrors.lead_email && (
            <p id="wlq_lead_email-error" role="alert" className="mt-1 text-xs text-destructive">
              {contactErrors.lead_email}
            </p>
          )}
        </div>

        <div className="min-w-0 md:col-span-2">
          <Label htmlFor="wlq_notes" className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            Observações <span className="font-normal normal-case tracking-normal text-muted-foreground/80">(opcional)</span>
          </Label>
          <Textarea
            id="wlq_notes"
            className={`${INPUT_CLASS} min-h-20`}
            value={contact.notes}
            placeholder="Algo mais que devemos saber?"
            onChange={(e) => setContact((c) => ({ ...c, notes: e.target.value }))}
          />
        </div>
      </div>

      {/* Honeypot: escondido de usuários e de leitores de tela. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="wlq-company-website">Website</label>
        <input
          id="wlq-company-website"
          name="company-website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="mt-5 flex items-start gap-2">
        <Checkbox
          id="wlq_consent"
          checked={contact.consent}
          aria-invalid={!!contactErrors.consent}
          aria-describedby={contactErrors.consent ? "wlq_consent-error" : undefined}
          onCheckedChange={(v) => setContact((c) => ({ ...c, consent: v === true }))}
        />
        <div>
          <Label htmlFor="wlq_consent" className="text-sm font-normal leading-snug">
            Autorizo o uso dos meus dados para contato sobre esta solicitação, conforme a{" "}
            <a className="underline hover:text-primary" href={privacyUrl}>Política de Privacidade</a> e os{" "}
            <a className="underline hover:text-primary" href={termsUrl}>Termos de Uso</a>.
          </Label>
          {contactErrors.consent && (
            <p id="wlq_consent-error" role="alert" className="mt-1 text-xs text-destructive">
              {contactErrors.consent}
            </p>
          )}
        </div>
      </div>
      {submitError}
    </div>
  );

  const title =
    state === "success"
      ? "Solicitação enviada"
      : stage === "primary"
      ? heading.title
      : stage === "pick"
      ? "Quais outros serviços você deseja incluir?"
      : stage === "additional"
      ? groupService.label
      : accountCart ? "Adicionar à sua viagem" : "Como podemos falar com você?";

  const description =
    state === "success"
      ? "Recebemos a sua solicitação."
      : stage === "primary"
      ? heading.text
      : stage === "pick"
      ? null
      : stage === "additional"
      ? `Informe os dados de ${groupService.label.toLowerCase()}.`
      : accountCart
      ? "Confira os serviços abaixo. Depois de adicioná-los, envie o pedido pelo botão Minha Viagem."
      : "É só um contato para o consultor retornar. Não é uma compra.";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Fechar a confirmação por X/overlay segue o mesmo caminho do botão.
        if (!next && state === "success") {
          handleSuccessClose();
          return;
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        // Com o teclado aberto a janela encolhe: o rodapé com o CTA fica
        // sempre visível acima do teclado e o corpo continua rolável.
        style={keyboardInset > 0 ? { maxHeight: `calc(100vh - ${keyboardInset}px)` } : undefined}
        className={`flex max-h-[92vh] w-[calc(100vw-1rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-3xl border-0 bg-card p-0 shadow-2xl sm:w-[calc(100vw-3rem)] ${editorial ? portalThemeClass(hostname) : ""}`}
      >
        <div className="flex items-start gap-3 px-5 pb-3 pt-6 md:px-8">
          <span className="wl-icon-badge grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <HeaderIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 pr-8">
            {state !== "success" && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Etapa {currentStep} de {totalSteps}
              </p>
            )}
            <DialogTitle className="mt-0.5 text-lg font-semibold leading-snug md:text-xl">{title}</DialogTitle>
            {description && (
              <DialogDescription className="mt-1 text-sm text-muted-foreground">{description}</DialogDescription>
            )}
          </div>
        </div>

        <div
          ref={bodyRef}
          data-testid="wlq-body"
          // "Próximo"/Enter avança para o campo seguinte e o revela,
          // em vez de fechar o teclado ou enviar o formulário.
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            const target = event.target as HTMLElement | null;
            if (!target || target.tagName === "TEXTAREA") return;
            if (target.tagName !== "INPUT") return;
            if (focusNextField(bodyRef.current, target)) event.preventDefault();
          }}
          className="flex-1 overflow-y-auto overflow-x-hidden px-5 pb-6 pt-2 md:px-8"
        >
          {state === "success" ? (
            <div className="mx-auto max-w-md py-6 text-center" role="status">
              <span className="wl-icon-badge mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h3 className="text-lg font-semibold text-foreground">Solicitação enviada</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Recebemos a sua solicitação com{" "}
                {totalServices === 1 ? "1 serviço" : `${totalServices} serviços`}. Um consultor da {agencyName} vai
                retornar para alinhar todos os detalhes.
              </p>
              <WhatsappGroupInvite hostname={hostname} />
              <Button className="mt-6" variant="outline" data-testid="wlq-success-close" onClick={handleSuccessClose}>
                Fechar
              </Button>
            </div>
          ) : stage === "pick" ? (
            pickStep
          ) : stage === "contact" ? (
            accountCart ? (
              <div className="space-y-4">
                <div className="space-y-3" data-testid="wlq-service-review">
                  {entriesForPayload().map((entry, index) => {
                    const service = serviceByKey(entry.key, hostname);
                    return (
                      <div key={index} className="rounded-2xl border border-border/60 p-4">
                        <h3 className="text-sm font-semibold text-foreground">{service.label}</h3>
                        <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
                          {buildRequestSummary(service, entry.values).replace(/^Serviço: [^|]*\|?\s*/, "")
                            .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "$3/$2/$1").split(" | ").join("\n")}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <div>
                  <Label htmlFor="wlq-trip-notes">Observações (opcional)</Label>
                  <Textarea id="wlq-trip-notes" className={`${INPUT_CLASS} min-h-20`} value={contact.notes}
                    onChange={(event) => setContact((previous) => ({ ...previous, notes: event.target.value }))} />
                </div>
              </div>
            ) : contactStep
          ) : (
            serviceStep
          )}
        </div>

        {state !== "success" && tripCart && isLastStep && !accountCart && (
          <div className="border-t border-border/50 bg-card px-5 pt-3 md:px-8">
            <Button
              type="button" variant="outline" className="min-h-11 w-full rounded-xl"
              data-testid="wlq-add-to-trip" disabled={state === "submitting"} onClick={handleAddToTrip}
            >
              <Plus className="mr-2 h-4 w-4 shrink-0" /> Adicionar à minha viagem
            </Button>
          </div>
        )}

        {state !== "success" && (
          <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
            {stage === "primary" ? (
              <span />
            ) : (
              <Button
                variant="ghost"
                className="text-muted-foreground"
                disabled={state === "submitting"}
                onClick={
                  stage === "pick"
                    ? () => goToStage("primary")
                    : stage === "additional"
                    ? handleAdditionalBack
                    : handleContactBack
                }
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
              </Button>
            )}

            <Button
              size="lg"
              className="wl-journey-cta min-w-[9rem] rounded-xl"
              disabled={state === "submitting"}
              onClick={
                stage === "primary"
                  ? handlePrimaryContinue
                  : stage === "pick"
                  ? handlePickContinue
                  : stage === "additional"
                  ? handleAdditionalContinue
                  : accountCart ? handleAddToTrip : handleSubmit
              }
            >
              {isLastStep ? (
                state === "submitting" ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                ) : (
                  accountCart ? <><Plus className="mr-2 h-4 w-4" /> Adicionar à minha viagem</> : <><Send className="mr-2 h-4 w-4" /> Enviar solicitação</>
                )
              ) : (
                <>Continuar <ArrowRight className="ml-2 h-4 w-4" /></>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
