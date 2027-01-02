import { lazy, Suspense, useState, useEffect } from "react";
import { useOpenInternalWindow } from "@/workspace/useOpenInternalWindow";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Pencil,
  ExternalLink,
  Phone,
  StickyNote,
  Clock,
  CalendarClock,
  FileText,
  ClipboardList,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { usePipelineStages } from "@/hooks/usePipelineStages";
import { usePermissions } from "@/hooks/usePermissions";
import { OpportunityNotesTimeline } from "./OpportunityNotesTimeline";
import { OpportunityBookingRequests } from "./OpportunityBookingRequests";
import { OpportunitySiteRequests } from "./OpportunitySiteRequests";
import { CreateOpportunityReminderDialog } from "./CreateOpportunityReminderDialog";
import { OpportunityLabelPicker } from "./OpportunityLabelPicker";
import {
  useOpportunityLabelAssignments,
  useOpportunityNotes,
} from "@/hooks/useOpportunityExtras";
import { useOpportunityFollowups, type OpportunityFollowup } from "@/hooks/useOpportunityFollowups";
import { STAGE_LABELS, STAGE_COLORS, type Opportunity } from "@/types/crm";
import { cn } from "@/lib/utils";
import { useAdminNav } from "@/lib/agencyAdminNav";

const EmbeddedReservation = lazy(() =>
  import("@/pages/ProcessoReserva").then(({ ProcessoReservaContent }) => ({ default: ProcessoReservaContent })),
);

interface OpportunityDetailsDrawerProps {
  opportunity: Opportunity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: () => void;
}

function formatCurrency(value: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "BRL",
  }).format(value || 0);
}

function parseDateOnly(d?: string | null) {
  if (!d) return null;
  // YYYY-MM-DD safe parse (local midnight)
  const [y, m, day] = d.split("-").map(Number);
  if (!y || !m || !day) return new Date(d);
  return new Date(y, m - 1, day);
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: any;
  label: string;
  value: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 flex items-start gap-3">
      <div
        className={cn(
          "h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0",
          accent || "bg-primary/10 text-primary"
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="text-sm font-medium text-foreground break-words mt-0.5">
          {value}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="h-4 w-4 text-primary" />
      <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
        {children}
      </h3>
    </div>
  );
}

export function OpportunityDetailsDrawer({
  opportunity,
  open,
  onOpenChange,
  onEdit,
}: OpportunityDetailsDrawerProps) {
  const openInternalWindow = useOpenInternalWindow();
  const nav = useAdminNav();
  const { byOpportunity } = useOpportunityLabelAssignments();
  const { followups, changeFollowup, isChangingFollowup } = useOpportunityFollowups(opportunity?.id);
  const { can } = usePermissions();
  const { stages } = usePipelineStages();
  const [activeTab, setActiveTab] = useState("summary");
  const [reminderOpen, setReminderOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<OpportunityFollowup | null>(null);
  const [deletingReminder, setDeletingReminder] = useState<OpportunityFollowup | null>(null);
  const { notes, isLoading: notesLoading } = useOpportunityNotes(open ? opportunity?.id : null);
  useEffect(() => { if (open) setActiveTab("summary"); setReminderOpen(false); setEditingReminder(null); setDeletingReminder(null); }, [open, opportunity?.id]);
  const appliedLabels = opportunity ? byOpportunity[opportunity.id] || [] : [];

  if (!opportunity) return null;

  const reservationId = can("reservations.view") ? opportunity.site_offer_booking_id : null;
  const client = opportunity.client;
  const stageName = stages.find((stage) => stage.id === opportunity.stage_id)?.name || STAGE_LABELS[opportunity.stage] || "Etapa não informada";
  const start = parseDateOnly(opportunity.start_date);
  const end = parseDateOnly(opportunity.end_date);
  const adults = opportunity.adults_count ?? opportunity.passengers_count ?? 0;
  const children = opportunity.children_count ?? 0;
  const totalPax = adults + children;

  const handleOpenClient = () => {
    if (!client?.id) return;
    onOpenChange(false);
    openInternalWindow(`${nav.crm("clientes")}?client=${client.id}`, client.name || "Cliente");
  };

  const handleEdit = () => {
    onOpenChange(false);
    // Defer to allow dialog to close before opening edit dialog
    setTimeout(() => onEdit?.(), 50);
  };

  // Sort followups chronologically (most recent first for "histórico")
  const sortedFollowups = [...followups].sort((a, b) =>
    b.follow_up_date.localeCompare(a.follow_up_date)
  );

  const summaryReminders = [...followups];
  if (opportunity.follow_up_date && !summaryReminders.some((fu) => fu.follow_up_date === opportunity.follow_up_date)) {
    summaryReminders.push({ id: "current-reminder", follow_up_date: opportunity.follow_up_date, note: null } as typeof followups[number]);
  }
  summaryReminders.sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date));
  const tabItems = [
    ["summary", "Resumo", FileText], ["information", "Informações", CalendarClock],
    ["reminders", "Lembretes", Calendar], ["notes", "Anotações", StickyNote],
    ["labels", "Etiquetas", Tag], ["reservation", "Solicitação de reserva", ClipboardList],
  ] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose onInteractOutside={(event) => { if (reminderOpen || editingReminder || deletingReminder) event.preventDefault(); }} className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl bg-background p-0 shadow-xl">
        <DialogClose asChild><Button aria-label="Fechar detalhes da oportunidade" variant="ghost" size="icon" className="absolute right-3 top-3 z-20 h-8 w-8 rounded-full"><X className="h-4 w-4" /></Button></DialogClose>
        <Tabs key={opportunity.id} value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 min-w-0 flex-col">
        {/* HEADER */}
        <div className="shrink-0 border-b border-border bg-background px-4 pt-5 sm:px-6">
          <DialogHeader className="space-y-3 pr-8 text-left">
            <div className="flex items-center gap-2 text-primary"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/15 bg-primary/5"><ClipboardList className="h-4 w-4" /></span><span className="text-xs font-semibold uppercase tracking-wide">Detalhes da oportunidade</span></div>
            <DialogDescription className="sr-only">
              Detalhes da oportunidade e, quando vinculada, sua solicitação de reserva.
            </DialogDescription>
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
              <div className="min-w-0 w-full sm:flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <DialogTitle className="text-xl leading-tight break-words">
                    {client?.name || "Sem cliente"}
                  </DialogTitle>
                  {client?.id && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={handleOpenClient}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Abrir Cliente
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1.5 flex-wrap text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {opportunity.destination || "—"}
                  </span>
                  {client?.phone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" />
                      {client.phone}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  className={cn(
                    "text-white text-xs px-2.5 py-1 bg-primary",
                    STAGE_COLORS[opportunity.stage]
                  )}
                >
                  {stageName}
                </Badge>
                {onEdit && <Button
                  type="button"
                  size="sm"
                  onClick={handleEdit}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar Oportunidade
                </Button>}
              </div>
            </div>

            {/* Labels */}
            <div className="flex items-center gap-2 flex-wrap">
              {appliedLabels.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  Nenhuma etiqueta aplicada
                </span>
              ) : (
                appliedLabels.map((label) => (
                  <Badge key={label.id} className="max-w-full break-words whitespace-normal border-transparent text-white" style={{ backgroundColor: label.color }}>{label.name}</Badge>
                ))
              )}
            </div>
          </DialogHeader>
          <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
            <TabsList aria-label="Detalhes do cartão" className="h-auto w-max min-w-full justify-start gap-1 rounded-none bg-transparent p-0">
              {tabItems.map(([value, title, Icon]) => <TabsTrigger key={value} value={value} className="shrink-0 gap-2 rounded-t-lg rounded-b-none border-b-2 border-transparent px-3 py-3 text-xs sm:text-sm data-[state=active]:border-primary data-[state=active]:bg-primary/5 data-[state=active]:text-primary data-[state=active]:shadow-none"><Icon className="h-4 w-4" />{title}{value === "reminders" && followups.length > 0 && <Badge variant="secondary" className="px-1.5 text-[10px]">{followups.length}</Badge>}</TabsTrigger>)}
            </TabsList>
          </div>
        </div>
        <div className="min-h-0 min-w-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
        <TabsContent value="summary" className="m-0 space-y-5">

          {/* SECTION 1 — Resumo da Viagem */}
          <section>
            <SectionTitle icon={FileText}>Resumo da Viagem</SectionTitle>
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 gap-3">
              <SummaryCard
                icon={MapPin}
                label="Destino"
                value={opportunity.destination || "—"}
              />
              {start && (
                <SummaryCard
                  icon={Calendar}
                  label="Ida"
                  value={format(start, "dd/MM/yyyy", { locale: ptBR })}
                  accent="bg-emerald-500/10 text-emerald-600"
                />
              )}
              {end && (
                <SummaryCard
                  icon={Calendar}
                  label="Volta"
                  value={format(end, "dd/MM/yyyy", { locale: ptBR })}
                  accent="bg-rose-500/10 text-rose-600"
                />
              )}
              {totalPax > 0 && (
                <SummaryCard
                  icon={Users}
                  label="Passageiros"
                  value={
                    children > 0
                      ? `${adults} adulto${adults === 1 ? "" : "s"} + ${children} criança${children === 1 ? "" : "s"}`
                      : `${adults} adulto${adults === 1 ? "" : "s"}`
                  }
                  accent="bg-sky-500/10 text-sky-600"
                />
              )}
              {(opportunity.estimated_value > 0 || opportunity.linked_quote_id || opportunity.quote_value_unavailable) && (
                <SummaryCard
                  icon={DollarSign}
                  label="Valor do orçamento"
                  value={opportunity.quote_value_unavailable ? "Valor indisponível" : formatCurrency(opportunity.estimated_value, opportunity.site_offer_currency ?? "BRL")}
                  accent="bg-amber-500/10 text-amber-600"
                />
              )}
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-xl border border-border p-4">
              <SectionTitle icon={CalendarClock}>Lembretes</SectionTitle>
              {summaryReminders.length > 0 ? <div className="space-y-3 divide-y divide-border">{summaryReminders.map((fu) => {
                const overdue = fu.follow_up_date < format(new Date(), "yyyy-MM-dd");
                return <div key={fu.id} className="pt-2 first:pt-0"><p className={cn("text-sm font-semibold", overdue && "text-destructive")}>{overdue && "Lembrete atrasado! · "}{format(parseDateOnly(fu.follow_up_date)!, "dd/MM/yyyy", { locale: ptBR })}</p>{fu.note && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{fu.note}</p>}</div>;
              })}</div> : <p className="text-sm text-muted-foreground">Nenhum lembrete agendado.</p>}
            </section>
            <section className="rounded-xl border border-border p-4">
              <SectionTitle icon={StickyNote}>Anotações</SectionTitle>
              {notesLoading ? <p className="text-sm text-muted-foreground">Carregando anotações…</p> : notes.length > 0 ? <div className="space-y-3 divide-y divide-border">{notes.map((note) => <div key={note.id} className="pt-2 first:pt-0">{note.created_at && <p className="mb-1 text-xs text-muted-foreground">{format(new Date(note.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>}<p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{note.content}</p></div>)}</div> : <p className="text-sm text-muted-foreground">Nenhuma anotação ainda.</p>}
            </section>
          </div>
          <OpportunitySiteRequests opportunityId={opportunity.id} onNavigate={() => onOpenChange(false)} />
        </TabsContent>
        <TabsContent value="information" className="m-0">
          {/* SECTION 2 — Informações da Oportunidade */}
          <section>
            <SectionTitle icon={CalendarClock}>
              Informações da Oportunidade
            </SectionTitle>
            <div className="rounded-xl border border-border bg-card divide-y divide-border">
              <InfoRow
                label="Etapa"
                value={stageName}
              />
              {opportunity.stage_entered_at && (
                <InfoRow
                  label="Tempo nesta etapa"
                  value={`Há ${formatDistanceToNow(
                    new Date(opportunity.stage_entered_at),
                    { locale: ptBR }
                  )}`}
                />
              )}
              {opportunity.created_at && (
                <InfoRow
                  label="Criada em"
                  value={format(
                    new Date(opportunity.created_at),
                    "dd/MM/yyyy 'às' HH:mm",
                    { locale: ptBR }
                  )}
                />
              )}
              {opportunity.updated_at &&
                opportunity.updated_at !== opportunity.created_at && (
                  <InfoRow
                    label="Última atualização"
                    value={format(
                      new Date(opportunity.updated_at),
                      "dd/MM/yyyy 'às' HH:mm",
                      { locale: ptBR }
                    )}
                  />
                )}
              {opportunity.follow_up_date && (
                <InfoRow
                  label="Próximo lembrete"
                  value={
                    parseDateOnly(opportunity.follow_up_date)
                      ? format(
                          parseDateOnly(opportunity.follow_up_date)!,
                          "dd/MM/yyyy",
                          { locale: ptBR }
                        )
                      : opportunity.follow_up_date
                  }
                />
              )}
              {client?.email && (
                <InfoRow label="E-mail do cliente" value={client.email} />
              )}
              {client?.city && (
                <InfoRow label="Cidade do cliente" value={client.city} />
              )}
              {opportunity.notes && (
                <InfoRow
                  label="Observações internas"
                  value={
                    <span className="whitespace-pre-wrap">
                      {opportunity.notes}
                    </span>
                  }
                />
              )}
            </div>
          </section>

        </TabsContent>
        <TabsContent value="reminders" className="m-0">
          {/* SECTION 3 — Follow-ups */}
          <section>
            <SectionTitle icon={CalendarClock}>
              Lembretes
              {sortedFollowups.length > 0 && (
                <Badge variant="secondary" className="ml-2 text-[10px]">
                  {sortedFollowups.length}
                </Badge>
              )}
            </SectionTitle>
            {sortedFollowups.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">
                Nenhum lembrete agendado para esta oportunidade.
              </p>
            ) : (
              <div className="relative pl-5 border-l-2 border-border space-y-3">
                {sortedFollowups.map((fu) => {
                  const d = parseDateOnly(fu.follow_up_date);
                  const createdAt = fu.created_at ? new Date(fu.created_at) : null;
                  return (
                    <div key={fu.id} className="relative">
                      <span className="absolute -left-[27px] top-2 h-3 w-3 rounded-full bg-sky-500 border-2 border-background" />
                      <div className="rounded-lg border border-border bg-card p-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                          <Clock className="h-3.5 w-3.5 text-sky-600" />
                          {d
                            ? format(d, "dd/MM/yyyy", { locale: ptBR })
                            : fu.follow_up_date}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1">
                          <span className="font-medium text-foreground/80">
                            {fu.author_name?.trim() || "Usuário não identificado"}
                          </span>
                          {createdAt && (
                            <>
                              {" · "}
                              {`Criado em ${format(createdAt, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`}
                            </>
                          )}
                        </div>
                        {fu.note ? (
                          <p className="text-sm text-foreground/90 whitespace-pre-wrap mt-1.5">
                            {fu.note}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground italic mt-1.5">
                            Sem descrição
                          </p>
                        )}
                        {can("opportunities.edit") && <div className="mt-3 flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" className="h-8 gap-1.5" disabled={isChangingFollowup} onClick={() => setEditingReminder(fu)} aria-label={`Editar lembrete de ${d ? format(d, "dd/MM/yyyy") : fu.follow_up_date}`}><Pencil className="h-3.5 w-3.5" />Editar</Button>
                          <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-destructive" disabled={isChangingFollowup} onClick={() => setDeletingReminder(fu)} aria-label={`Excluir lembrete de ${d ? format(d, "dd/MM/yyyy") : fu.follow_up_date}`}><Trash2 className="h-3.5 w-3.5" />Excluir</Button>
                        </div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {can("opportunities.edit") && <div className="mt-4 flex justify-start"><Button size="sm" className="gap-2" onClick={() => setReminderOpen(true)}><CalendarClock className="h-4 w-4" />Criar lembrete</Button></div>}
        </TabsContent>
        <TabsContent forceMount value="notes" className="m-0 data-[state=inactive]:hidden">
          {/* SECTION 4 — Anotações */}
          <section>
            <SectionTitle icon={StickyNote}>Anotações</SectionTitle>
            <OpportunityNotesTimeline opportunityId={opportunity.id} />
          </section>

        </TabsContent>
        <TabsContent forceMount value="labels" className="m-0 data-[state=inactive]:hidden">
          <section className="rounded-xl border border-border p-4 sm:p-5">
            <SectionTitle icon={Tag}>Etiquetas da oportunidade</SectionTitle>
            <p className="mb-4 text-sm text-muted-foreground">Selecione as etiquetas desta oportunidade. Em Gerenciar, crie ou edite as etiquetas disponíveis.</p>
            <div className="mb-4 flex flex-wrap gap-2">{appliedLabels.map((label) => <Badge key={label.id} className="border-transparent whitespace-normal break-words text-white" style={{ backgroundColor: label.color }}>{label.name}</Badge>)}{appliedLabels.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma etiqueta aplicada.</p>}</div>
            <OpportunityLabelPicker opportunityId={opportunity.id} externalManagement />
          </section>
        </TabsContent>
        <TabsContent value="reservation" className="m-0 min-w-0 space-y-6">
          {open && reservationId && <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Carregando solicitação de reserva…</p>}><EmbeddedReservation key={reservationId} id={reservationId} embedded /></Suspense>}
          {/* Pedidos recebidos pelo site (inclui a cesta "Minha Viagem") */}
          <OpportunitySiteRequests opportunityId={opportunity.id} onNavigate={() => onOpenChange(false)} />

          {/* SECTION 5 — Solicitações de reserva (orçamento web) */}
          <section>
            <SectionTitle icon={ClipboardList}>Solicitação de reserva</SectionTitle>
            <OpportunityBookingRequests opportunityId={opportunity.id} />
          </section>
        </TabsContent>
        </div>
        </Tabs>
        {reminderOpen && <CreateOpportunityReminderDialog opportunityId={opportunity.id} onClose={() => setReminderOpen(false)} />}
        {editingReminder && <CreateOpportunityReminderDialog key={editingReminder.id} opportunityId={opportunity.id} reminder={editingReminder} onClose={() => setEditingReminder(null)} />}
        <AlertDialog open={!!deletingReminder} onOpenChange={(value) => { if (!value && !isChangingFollowup) setDeletingReminder(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Excluir lembrete?</AlertDialogTitle><AlertDialogDescription>Este lembrete será removido da oportunidade e da agenda. Os demais lembretes serão mantidos.{deletingReminder?.note && <span className="mt-2 block whitespace-pre-wrap break-words">{deletingReminder.note}</span>}</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel disabled={isChangingFollowup}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={isChangingFollowup} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={async (event) => {
              event.preventDefault();
              if (!deletingReminder || isChangingFollowup) return;
              try { await changeFollowup({ id: deletingReminder.id, opportunity_id: opportunity.id, original_date: deletingReminder.follow_up_date, remove: true }); toast.success("Lembrete excluído"); setDeletingReminder(null); }
              catch { /* Shared mutation reports the error; keep confirmation for retry. */ }
            }}>{isChangingFollowup ? "Excluindo…" : "Excluir lembrete"}</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-1 sm:gap-4 px-4 py-2.5">
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide self-start">
        {label}
      </span>
      <span className="text-sm text-foreground break-words">{value}</span>
    </div>
  );
}