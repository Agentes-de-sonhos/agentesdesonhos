import { packageNextAction } from "@/hooks/useSitePackageOperations";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  MapPin,
  Users,
  Calendar,
  MoreVertical,
  Edit2,
  Trash2,
  FileText,
  Wallet,
  History,
  Clock,
  AlertTriangle,
  MessageSquare,
  Tag,
  User,
  ClipboardList,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { InternationalPhoneInput } from "@/components/ui/international-phone-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Cake, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoveToStageMenu, type MoveStageTarget } from "@/components/crm/kanban/MoveToStageMenu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CreateOpportunityReminderDialog } from "./CreateOpportunityReminderDialog";
import { OpportunityForm } from "./OpportunityForm";
import { LinkQuoteToOpportunityDialog } from "./LinkQuoteToOpportunityDialog";
import { OpportunityHistoryDialog } from "./OpportunityHistoryDialog";
import { OpportunityDetailsDrawer } from "./OpportunityDetailsDrawer";
import { QuickLabelPicker } from "./QuickLabelPicker";
import { QuickOpportunityNoteDialog } from "./QuickOpportunityNoteDialog";
import { useOpportunities, useClients } from "@/hooks/useCRM";
import { usePipelineStages } from "@/hooks/usePipelineStages";
import { useHasBookingRequest } from "@/hooks/useHasBookingRequest";
import {
  useOpportunityNotesCounts,
  useOpportunityLabelAssignments,
} from "@/hooks/useOpportunityExtras";
import { FILE_STATUS_LABELS } from "@/lib/travelFiles";
import { STAGE_LABELS, STAGE_COLORS, STAGE_TEXT_COLORS, CLIENT_STATUS_LABELS, type Opportunity, type OpportunityStage } from "@/types/crm";
import { cn } from "@/lib/utils";
import { parseLocalDate } from "@/lib/dateParsing";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { getOpportunityCardShortcuts } from "@/lib/crmCardShortcuts";

interface OpportunityCardProps {
  opportunity: Opportunity;
  onDragStart: (e: React.DragEvent, id: string) => void;
  isOverdue?: boolean;
  stageColor?: OpportunityStage;
  moveTargets?: MoveStageTarget[];
  currentStageId?: string | null;
  onMoveToStage?: (stageId: string) => void | Promise<void>;
}


function formatCurrency(value: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "BRL",
  }).format(value);
}

const clientSchema = z.object({
  name: z.string().min(2, "Nome é obrigatório"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  city: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["lead", "em_negociacao", "cliente_ativo", "fidelizado"]).optional(),
  travel_preferences: z.string().optional(),
  internal_notes: z.string().optional(),
  referred_by: z.string().optional(),
  nationality: z.string().optional(),
  birthday_day: z.string().optional(),
  birthday_month: z.string().optional(),
  birthday_year: z.string().optional(),
});

type ClientFormData = z.infer<typeof clientSchema>;

export function OpportunityCard({
  opportunity,
  onDragStart,
  isOverdue,
  stageColor,
  moveTargets,
  currentStageId,
  onMoveToStage,
}: OpportunityCardProps) {
  const navigate = useNavigate();
  const nav = useAdminNav();
  const { deleteOpportunity } = useOpportunities();
  const { updateClient } = useClients();
  const { user } = useAuth();
  const { can } = usePermissions();
  const canEditOpp = can('opportunities.edit');
  const canDeleteOpp = can('opportunities.delete');
  const canEditClient = can('clients.edit');
  const notesCounts = useOpportunityNotesCounts();
  const { byOpportunity } = useOpportunityLabelAssignments();
  const { stages } = usePipelineStages();
  const currentStage = stages.find(
    (s) => s.id === opportunity.stage_id || s.legacy_key === opportunity.stage
  );
  /* Atalhos por POSIÇÃO configurada das colunas (nomes podem ser renomeados):
     orçamento nas 3 primeiras; carteira digital na etapa de fechamento. */
  const shortcuts = getOpportunityCardShortcuts(
    stages,
    currentStageId ?? currentStage?.id ?? null
  );
  const showGenerateQuote = shortcuts.quote && can("opportunities.generate_quote");
  const showGenerateWallet = shortcuts.wallet && can("opportunities.generate_wallet");

  const [isEditing, setIsEditing] = useState(false);
  // Reutiliza o MESMO modal de edição, apenas focado no bloco do pedido de reserva.
  const [editFocus, setEditFocus] = useState<"booking-request" | undefined>(undefined);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showQuickNote, setShowQuickNote] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showEditClient, setShowEditClient] = useState(false);

  // Auto-open details drawer when URL has ?opportunity=<this id> (e.g. coming from Dashboard follow-up click)
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const target = searchParams.get("opportunity");
    if (target && target === opportunity.id) {
      setShowDetails(true);
      const next = new URLSearchParams(searchParams);
      next.delete("opportunity");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, opportunity.id, setSearchParams]);
  const [linkedDialog, setLinkedDialog] = useState<null | {
    kind: "quote" | "trip";
    existingId: string;
  }>(null);
  const [isCheckingLink, setIsCheckingLink] = useState(false);
  const [showQuoteChoice, setShowQuoteChoice] = useState(false);

  const notesCount = notesCounts[opportunity.id] || 0;
  const appliedLabels = byOpportunity[opportunity.id] || [];
  // A ação só aparece quando existe pedido de reserva ativo nesta oportunidade.
  const { hasBookingRequest } = useHasBookingRequest(opportunity.id);

  const clientForm = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: opportunity.client?.name || "",
      email: opportunity.client?.email || "",
      phone: opportunity.client?.phone || "",
      city: opportunity.client?.city || "",
      notes: opportunity.client?.notes || "",
      status: (opportunity.client?.status as any) || "lead",
      travel_preferences: opportunity.client?.travel_preferences || "",
      internal_notes: opportunity.client?.internal_notes || "",
      referred_by: opportunity.client?.referred_by || "",
      nationality: opportunity.client?.nationality || "",
      birthday_day: opportunity.client?.birthday_day?.toString() || "",
      birthday_month: opportunity.client?.birthday_month?.toString() || "",
      birthday_year: opportunity.client?.birthday_year?.toString() || "",
    },
  });

  const handleDelete = async () => {
    await deleteOpportunity(opportunity.id);
    setShowDeleteAlert(false);
  };

  const buildOpportunityState = () => {
    const adults = opportunity.adults_count ?? opportunity.passengers_count ?? 1;
    const children = opportunity.children_count ?? 0;
    return {
      opportunity_id: opportunity.id,
      client_id: opportunity.client_id,
      client_name: opportunity.client?.name,
      client_email: opportunity.client?.email,
      client_phone: opportunity.client?.phone,
      client_city: opportunity.client?.city,
      destination: opportunity.destination,
      start_date: opportunity.start_date,
      end_date: opportunity.end_date,
      adults_count: adults,
      children_count: children,
      estimated_value: opportunity.estimated_value,
      notes: opportunity.notes,
    };
  };

  const logTimelineEvent = async (toStage: string, notes: string) => {
    try {
      await supabase.from("opportunity_history").insert({
        opportunity_id: opportunity.id,
        to_stage: toStage,
        notes,
      } as any);
    } catch { /* non-fatal */ }
  };

  const proceedCreateQuote = async () => {
    await logTimelineEvent("Orçamento criado", `Novo orçamento iniciado a partir da oportunidade.`);
    navigate(nav.quote(), { state: buildOpportunityState() });
  };

  const proceedCreateTripWallet = async () => {
    await logTimelineEvent("Carteira digital criada", `Nova carteira digital iniciada a partir da oportunidade.`);
    navigate(nav.wallet("nova"), { state: buildOpportunityState() });
  };

  const handleCreateQuote = async () => {
    if (isCheckingLink) return;
    setIsCheckingLink(true);
    try {
      const { data } = await supabase
        .from("quotes")
        .select("id")
        .eq("opportunity_id", opportunity.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      // Já existe orçamento desta oportunidade: abre o existente, sem duplicar.
      if (data?.id) {
        navigate(nav.quote(data.id));
        return;
      }
      await proceedCreateQuote();
    } finally {
      setIsCheckingLink(false);
    }
  };


  const handleCreateTripWallet = async () => {
    if (isCheckingLink) return;
    setIsCheckingLink(true);
    try {
      const { data } = await supabase
        .from("trips")
        .select("id")
        .eq("opportunity_id", opportunity.id)
        .limit(1)
        .maybeSingle();
      if (data?.id) {
        setLinkedDialog({ kind: "trip", existingId: data.id });
        return;
      }
      await proceedCreateTripWallet();
    } finally {
      setIsCheckingLink(false);
    }
  };

  const openExistingLinked = () => {
    if (!linkedDialog) return;
    if (linkedDialog.kind === "quote") {
      navigate(nav.quote(linkedDialog.existingId));
    } else {
      navigate(nav.wallet(linkedDialog.existingId));
    }
    setLinkedDialog(null);
  };

  const createAnotherLinked = async () => {
    if (!linkedDialog) return;
    const kind = linkedDialog.kind;
    setLinkedDialog(null);
    if (kind === "quote") await proceedCreateQuote();
    else await proceedCreateTripWallet();
  };

  const handleEditClientClick = () => {
    if (opportunity.client) {
      clientForm.reset({
        name: opportunity.client.name,
        email: opportunity.client.email || "",
        phone: opportunity.client.phone || "",
        city: opportunity.client.city || "",
        notes: opportunity.client.notes || "",
        status: (opportunity.client.status as any) || "lead",
        travel_preferences: opportunity.client.travel_preferences || "",
        internal_notes: opportunity.client.internal_notes || "",
        referred_by: opportunity.client.referred_by || "",
        nationality: opportunity.client.nationality || "",
        birthday_day: opportunity.client.birthday_day?.toString() || "",
        birthday_month: opportunity.client.birthday_month?.toString() || "",
        birthday_year: opportunity.client.birthday_year?.toString() || "",
      });
    }
    setShowEditClient(true);
  };

  const handleUpdateClient = async (data: ClientFormData) => {
    if (!opportunity.client) return;
    const bDay = data.birthday_day ? parseInt(data.birthday_day) : null;
    const bMonth = data.birthday_month ? parseInt(data.birthday_month) : null;
    const bYear = data.birthday_year ? parseInt(data.birthday_year) : null;
    await updateClient({
      id: opportunity.client.id,
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      city: data.city || null,
      notes: data.notes || null,
      status: data.status || "lead",
      travel_preferences: data.travel_preferences || null,
      internal_notes: data.internal_notes || null,
      referred_by: data.referred_by?.trim() || null,
      nationality: data.nationality?.trim() || null,
      birthday_day: bDay,
      birthday_month: bMonth,
      birthday_year: bYear,
    });

    // Sync birthday agency event
    if (user) {
      await supabase
        .from("agency_events")
        .delete()
        .eq("user_id", user.id)
        .eq("client_id", opportunity.client.id)
        .eq("event_type", "aniversario");
      if (bDay && bMonth) {
        const now = new Date();
        const currentYear = now.getFullYear();
        const birthdayThisYear = new Date(currentYear, bMonth - 1, bDay);
        const targetYear = birthdayThisYear < now ? currentYear + 1 : currentYear;
        const eventDate = `${targetYear}-${String(bMonth).padStart(2, "0")}-${String(bDay).padStart(2, "0")}`;
        await supabase.from("agency_events").insert({
          user_id: user.id,
          client_id: opportunity.client.id,
          title: `🎂 Aniversário: ${data.name}`,
          event_type: "aniversario",
          event_date: eventDate,
          color: "#ec4899",
        });
      }
    }

    setShowEditClient(false);
  };

  const timeInStage = formatDistanceToNow(new Date(opportunity.stage_entered_at), {
    locale: ptBR,
    addSuffix: false,
  });

  return (
    <>
      <Card
        draggable
        onDragStart={(e) => onDragStart(e, opportunity.id)}
        onClick={(e) => {
          // Avoid opening when interacting with menu/buttons
          if ((e.target as HTMLElement).closest("button, [role='menuitem'], [role='menu']"))
            return;
          setShowDetails(true);
        }}
        className={cn(
          "cursor-pointer active:cursor-grabbing transition-all hover:shadow-lg hover:-translate-y-0.5 bg-card border",
          isOverdue && "ring-2 ring-inset ring-destructive/60 shadow-destructive/10"
        )}
      >
        <CardContent className="p-3.5">
          {/* Labels strip (top) */}
          {appliedLabels.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {appliedLabels.slice(0, 3).map((label) => {
                // Calculate contrast color based on luminance
                const hex = label.color.replace("#", "");
                const r = parseInt(hex.substring(0, 2), 16);
                const g = parseInt(hex.substring(2, 4), 16);
                const b = parseInt(hex.substring(4, 6), 16);
                const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                const textColor = luminance > 0.6 ? "#1a1a1a" : "#ffffff";
                return (
                  <span
                    key={label.id}
                    className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: label.color,
                      color: textColor,
                    }}
                    title={label.name}
                  >
                    {label.name}
                  </span>
                );
              })}
              {appliedLabels.length > 3 && (
                <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground">
                  +{appliedLabels.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Header: client name + menu */}
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex-1 min-w-0">
              {opportunity.client?.referred_by && (
                <div className="mb-1">
                  <span
                    className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
                    title={`Indicado por ${opportunity.client.referred_by}`}
                  >
                    <UserPlus className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">Indicado por {opportunity.client.referred_by}</span>
                  </span>
                </div>
              )}
              <p className="font-bold text-sm text-foreground leading-tight truncate">
                {opportunity.client?.name}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <MapPin className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                <span className="text-xs font-medium text-foreground/80 truncate">
                  {opportunity.destination}
                </span>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Ações da oportunidade" className="h-11 w-11 flex-shrink-0 md:h-7 md:w-7">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canEditOpp && onMoveToStage && moveTargets && moveTargets.length > 0 && (
                  <MoveToStageMenu
                    targets={moveTargets}
                    currentStageId={currentStageId ?? currentStage?.id ?? null}
                    onMoveToStage={onMoveToStage}
                  />
                )}
                {canEditOpp && (
                  <DropdownMenuItem onClick={() => setIsEditing(true)}>
                    <Edit2 className="mr-2 h-4 w-4" /> Editar oportunidade
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setShowQuickNote(true)}>
                  <MessageSquare className="mr-2 h-4 w-4" /> Anotações
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowLabels(true)}>
                  <Tag className="mr-2 h-4 w-4" /> Etiquetas
                </DropdownMenuItem>
                {canEditOpp && <DropdownMenuItem onClick={() => setShowReminder(true)}>
                  <Calendar className="mr-2 h-4 w-4" /> Criar lembrete
                </DropdownMenuItem>}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setShowHistory(true)}>
                  <History className="mr-2 h-4 w-4" /> Histórico
                </DropdownMenuItem>
                {showGenerateQuote && (
                  <DropdownMenuItem onClick={() => setShowQuoteChoice(true)} disabled={isCheckingLink}>
                    <FileText className="mr-2 h-4 w-4" /> Inserir / vincular orçamento
                  </DropdownMenuItem>
                )}
                {showGenerateWallet && (
                  <DropdownMenuItem onClick={handleCreateTripWallet} disabled={isCheckingLink}>
                    <Wallet className="mr-2 h-4 w-4" /> Gerar carteira digital
                  </DropdownMenuItem>
                )}

                {opportunity.site_offer_booking_id && can("reservations.view") && (
                  <DropdownMenuItem onClick={() => setShowDetails(true)}>
                    <ClipboardList className="mr-2 h-4 w-4" /> Abrir solicitação de reserva
                  </DropdownMenuItem>
                )}
                {hasBookingRequest && (
                  <DropdownMenuItem
                    onClick={() => {
                      setEditFocus("booking-request");
                      setIsEditing(true);
                    }}
                  >
                    <ClipboardList className="mr-2 h-4 w-4" /> Visualizar serviços solicitados
                  </DropdownMenuItem>
                )}
                {canDeleteOpp && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setShowDeleteAlert(true)}
                      className="text-destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" /> Excluir
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>

            </DropdownMenu>
          </div>

          {/* Key info */}
          <div className="space-y-2">
            {(opportunity.start_date || opportunity.end_date) && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                <span>
                  {opportunity.start_date && !opportunity.end_date && "Ida: "}
                  {opportunity.end_date && !opportunity.start_date && "Volta: "}
                  {opportunity.start_date &&
                    format(parseLocalDate(opportunity.start_date), "dd/MM", { locale: ptBR })}
                  {opportunity.start_date && opportunity.end_date && " → "}
                  {opportunity.end_date &&
                    format(parseLocalDate(opportunity.end_date), "dd/MM", { locale: ptBR })}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {(() => {
                      const adults = opportunity.adults_count ?? opportunity.passengers_count ?? 0;
                      const children = opportunity.children_count ?? 0;
                      const adultsLabel = `${adults} adulto${adults === 1 ? "" : "s"}`;
                      if (children > 0) {
                        const ages = (opportunity.children_ages || []).slice(0, children);
                        const agesLabel = ages.length
                          ? ` (${ages.join(", ")} ano${ages.length === 1 && ages[0] === 1 ? "" : "s"})`
                          : "";
                        return `${adultsLabel} + ${children} criança${children === 1 ? "" : "s"}${agesLabel}`;
                      }
                      return adultsLabel;
                    })()}
                  </span>
                </div>
                {isOverdue && (
                  <Tooltip>
                    <TooltipTrigger>
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                    </TooltipTrigger>
                    <TooltipContent>Lembrete atrasado!</TooltipContent>
                  </Tooltip>
                )}
              </div>
              <span className="text-sm font-bold text-foreground">
                {opportunity.quote_value_unavailable ? "Valor indisponível" : opportunity.estimated_value > 0 || opportunity.linked_quote_id ? formatCurrency(opportunity.estimated_value, opportunity.site_offer_currency ?? "BRL") : "Valor não informado"}
              </span>
            </div>

            {opportunity.site_offer_booking_id && can("reservations.view") && (
              <button type="button" className="inline-flex max-w-full items-center gap-1 text-left text-xs font-medium text-primary hover:underline"
                aria-haspopup="dialog" onClick={() => setShowDetails(true)}>
                <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                Reserva: {packageNextAction[opportunity.site_package_next_action ?? ""] ?? (opportunity.site_offer_booking_status ? FILE_STATUS_LABELS[opportunity.site_offer_booking_status] : "Solicitação recebida")}
              </button>
            )}

            {/* Time in stage - subtle */}
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/50">
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground/70">
                <Clock className="h-3 w-3" />
                <span>Há {timeInStage} nesta etapa</span>
              </div>
              {notesCount > 0 && (
                <div
                  className="flex items-center gap-1 text-[11px] text-muted-foreground"
                  title={notesCount === 1 ? "1 anotação" : `${notesCount} anotações`}
                >
                  <MessageSquare className="h-3 w-3" />
                  <span>{notesCount}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {showReminder && <CreateOpportunityReminderDialog opportunityId={opportunity.id} onClose={() => setShowReminder(false)} />}

      <LinkQuoteToOpportunityDialog
        open={showQuoteChoice}
        onOpenChange={setShowQuoteChoice}
        opportunityId={opportunity.id}
        onGenerateNew={handleCreateQuote}
      />

      <Dialog
        open={isEditing}
        onOpenChange={(open) => {
          setIsEditing(open);
          if (!open) setEditFocus(undefined);
        }}
      >
        <DialogContent
          className="h-[100dvh] max-h-[100dvh] w-screen max-w-none flex flex-col rounded-none px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-4xl sm:rounded-lg sm:p-6"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Editar Oportunidade</DialogTitle>
            <DialogDescription>
              Atualize as informações desta oportunidade.
            </DialogDescription>
          </DialogHeader>
          <OpportunityForm
            opportunity={opportunity}
            focusSection={editFocus}
            onSuccess={() => setIsEditing(false)}
            onCancel={() => setIsEditing(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog open={showEditClient} onOpenChange={setShowEditClient}>
        <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-y-auto rounded-none px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-lg sm:rounded-lg sm:p-6">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
            <DialogDescription>
              Atualize os dados de contato do cliente vinculado.
            </DialogDescription>
          </DialogHeader>
          <Form {...clientForm}>
            <form onSubmit={clientForm.handleSubmit(handleUpdateClient)} className="space-y-4">
              <FormField
                control={clientForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Completo *</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome do cliente" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={clientForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="email@exemplo.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={clientForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone/WhatsApp</FormLabel>
                      <FormControl>
                        <InternationalPhoneInput
                          value={field.value}
                          onChange={(v) => field.onChange(v ?? "")}
                          placeholder="Número de telefone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={clientForm.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cidade</FormLabel>
                      <FormControl>
                        <Input placeholder="São Paulo, SP" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={clientForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(CLIENT_STATUS_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-2">
                <FormLabel className="flex items-center gap-1.5">
                  <Cake className="h-4 w-4" />
                  Data de Aniversário
                </FormLabel>
                <div className="grid grid-cols-3 gap-2">
                  <FormField
                    control={clientForm.control}
                    name="birthday_day"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value || ""}>
                            <SelectTrigger>
                              <SelectValue placeholder="Dia" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                                <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={clientForm.control}
                    name="birthday_month"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value || ""}>
                            <SelectTrigger>
                              <SelectValue placeholder="Mês" />
                            </SelectTrigger>
                            <SelectContent>
                              {["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"].map((m, i) => (
                                <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={clientForm.control}
                    name="birthday_year"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="number" placeholder="Ano (opcional)" min={1920} max={new Date().getFullYear()} {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={clientForm.control}
                name="travel_preferences"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferências de Viagem</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Ex: Prefere praias, viaja em família, classe executiva..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={clientForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações Gerais</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Anotações sobre o cliente..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={clientForm.control}
                name="internal_notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações Internas</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Notas internas (não visíveis ao cliente)..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={clientForm.control}
                name="referred_by"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Indicado por</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex.: Primo da Roberta" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={clientForm.control}
                name="nationality"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nacionalidade</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex.: Brasileira" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowEditClient(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={clientForm.formState.isSubmitting}>
                  Salvar
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <OpportunityHistoryDialog
        opportunityId={opportunity.id}
        open={showHistory}
        onOpenChange={setShowHistory}
      />

      <QuickOpportunityNoteDialog
        opportunityId={opportunity.id}
        contextLabel={opportunity.client?.name || opportunity.destination}
        open={showQuickNote}
        onOpenChange={setShowQuickNote}
      />

      <OpportunityDetailsDrawer
        opportunity={opportunity}
        open={showDetails}
        onOpenChange={setShowDetails}
        onEdit={canEditOpp ? () => setIsEditing(true) : undefined}
      />

      <QuickLabelPicker
        opportunityId={opportunity.id}
        open={showLabels}
        onOpenChange={setShowLabels}
      />

      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir oportunidade?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!linkedDialog} onOpenChange={(o) => !o && setLinkedDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {linkedDialog?.kind === "quote"
                ? "Já existe um orçamento vinculado"
                : "Já existe uma carteira digital vinculada"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta oportunidade já possui {linkedDialog?.kind === "quote" ? "um orçamento" : "uma carteira"}{" "}
              criada. O que você deseja fazer?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button variant="outline" onClick={createAnotherLinked}>
              Criar novo(a)
            </Button>
            <AlertDialogAction onClick={openExistingLinked}>
              Abrir existente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
