import { SitePackageReceipt } from "@/components/reservas/SitePackageFlow";
import { usePermissions } from "@/hooks/usePermissions";
import { StandardPopupCard, StandardPopupHeader, standardPopupContentClass } from "@/components/ui/standard-popup";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TripPeriodField } from "@/components/shared/TripPeriodField";
import {
  Plus, Trash2, Upload, FileText, Clock, ListChecks, Paperclip,
  Info, Copy, ExternalLink, MessageCircle, ArrowRight, MoreVertical, Save, RotateCcw,
} from "lucide-react";
import { Luggage, Briefcase } from "lucide-react";
import { toast } from "sonner";
import {
  useOperationTasks,
  useOperationTimeline,
  useOperationAttachments,
  useOperations,
  useChecklistTemplates,
} from "@/hooks/useOperations";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { STAGE_CHECKLISTS } from "@/types/operations";
import type { Operation, OperationStage } from "@/types/operations";
import { OPERATION_STAGES, getStageMeta } from "@/types/operations";
import { OperationServicesTab } from "./OperationServicesTab";
import { useOperationServices } from "@/hooks/useOperationServices";
import { computeOperationPaymentStatus, PAYMENT_STATUS_LABELS } from "@/lib/operationPaymentStatus";

function StageChip({ stage }: { stage: OperationStage }) {
  const meta = getStageMeta(stage);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.border} ${meta.text}`}
    >
      {meta.label}
    </span>
  );
}

export type OperationDetailTab =
  | "overview"
  | "services"
  | "checklist"
  | "timeline"
  | "attachments";

/** Títulos dos pop-ups focados (atalhos do menu do card). */
export const FOCUSED_SECTION_TITLES: Record<OperationDetailTab, string> = {
  overview: "Editar viagem",
  services: "Conferir serviços",
  checklist: "Fazer checklist",
  timeline: "Anotações da operação",
  attachments: "Anexar arquivos",
};

interface Props {
  operation: Operation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: OperationDetailTab;
  /** Pop-up focado: esconde as abas e mostra apenas a seção solicitada. */
  focused?: boolean;
}

export function OperationDetailDialog({ operation, open, onOpenChange, defaultTab = "overview", focused = false }: Props) {

  const { can } = usePermissions();
  const packagePayment = operation?.site_package_customer_total != null;
  const { updateOperation, deleteOperation } = useOperations();
  const { tasks, seedChecklist, toggleTask, addTask, removeTask } = useOperationTasks(operation?.id ?? null);
  const { events, addNote } = useOperationTimeline(operation?.id ?? null);
  const { attachments, uploadFile, removeAttachment, setClientVisible } =
    useOperationAttachments(operation?.id ?? null);
  const { saveTemplate, resetTemplate, isSaving } = useChecklistTemplates();
  const { services: opServices } = useOperationServices({
    operationId: operation?.id ?? null,
    quoteId: operation?.quote_id ?? null,
    opportunityId: operation?.opportunity_id ?? null,
  });

  const [form, setForm] = useState<Partial<Operation>>({});
  const [newTaskLabel, setNewTaskLabel] = useState("");
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    if (operation) setForm(operation);
  }, [operation]);

  useEffect(() => {
    if (operation && open && (!focused || defaultTab === "checklist")) {
      // Auto-seed checklist for current stage if none exists yet
      seedChecklist(operation.stage).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operation?.id, operation?.stage, open, focused, defaultTab]);


  if (!operation) return null;

  const meta = getStageMeta(operation.stage);
  const currentStageTasks = tasks.filter((t) => t.stage === operation.stage);

  const handleSave = async () => {
    const editable = [
      "title", "destination", "travel_start_date", "travel_end_date",
      "passengers_count", "sale_amount", "priority",
      "stage", "notes", "assigned_user_id",
    ] as const;
    const patch: Record<string, any> = {};
    editable.forEach((k) => {
      if (k === "sale_amount" && packagePayment) return;
      if (k in form) {
        const v = (form as any)[k];
        patch[k] = v === "" ? null : v;
      }
    });
    if (patch.passengers_count != null) patch.passengers_count = Number(patch.passengers_count) || 1;
    if (patch.sale_amount != null) patch.sale_amount = Number(patch.sale_amount) || 0;
    if (patch.title != null && !String(patch.title).trim()) delete patch.title;
    await updateOperation({ id: operation.id, ...patch } as any);
    toast.success("Operação atualizada");
  };

  const handleDelete = async () => {
    if (!confirm("Remover esta operação?")) return;
    await deleteOperation(operation.id);
    onOpenChange(false);
  };

  const phone = operation.client?.phone?.replace(/\D/g, "");
  const whatsappLink = phone ? `https://wa.me/55${phone}` : null;
  const computedPaymentStatus = computeOperationPaymentStatus(opServices as any[]);

  const focusedWide = focused && defaultTab === "services";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-y-auto overflow-x-hidden rounded-none px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-1.5rem)] sm:rounded-lg sm:p-6 bg-muted border-0 sm:p-4",
          focused && !focusedWide ? "sm:max-w-[720px]" : "sm:max-w-[1560px] lg:w-[93vw]"
        )}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <StandardPopupCard>
        <StandardPopupHeader
          icon={focused ? (defaultTab === "checklist" ? ListChecks : defaultTab === "services" ? Luggage : Briefcase) : Briefcase}
          title={focused ? FOCUSED_SECTION_TITLES[defaultTab] : operation.title || operation.client?.name}
          subtitle={<>
            {focused && (operation.title || operation.client?.name) ? `${operation.title || operation.client?.name} · ` : ""}
            {operation.client?.name} {operation.destination && `· ${operation.destination}`}
          </>}
          rightSlot={<Badge className={`${meta.bg} ${meta.text} ${meta.border} border shrink-0`}>{meta.label}</Badge>}
        />

        <Tabs key={`${operation.id}-${defaultTab}`} defaultValue={defaultTab} className="mt-2">
          {!focused && (
          <div className="-mx-1 overflow-x-auto sm:mx-0 sm:overflow-visible">
            <TabsList className="inline-flex w-max gap-1 sm:grid sm:w-full sm:grid-cols-5">
              <TabsTrigger value="overview" className="gap-1 whitespace-nowrap px-3"><Info className="h-3.5 w-3.5 shrink-0" />Visão geral</TabsTrigger>
              <TabsTrigger value="services" className="gap-1 whitespace-nowrap px-3"><Luggage className="h-3.5 w-3.5 shrink-0" />Serviços</TabsTrigger>
              <TabsTrigger value="checklist" className="gap-1 whitespace-nowrap px-3"><ListChecks className="h-3.5 w-3.5 shrink-0" />Checklist</TabsTrigger>
              <TabsTrigger value="timeline" className="gap-1 whitespace-nowrap px-3"><Clock className="h-3.5 w-3.5 shrink-0" />Anotações</TabsTrigger>
              <TabsTrigger value="attachments" className="gap-1 whitespace-nowrap px-3"><Paperclip className="h-3.5 w-3.5 shrink-0" />Anexos</TabsTrigger>
            </TabsList>
          </div>
          )}


          {/* OVERVIEW */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Título</Label>
                <Input value={form.title ?? ""} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <Label>Destino</Label>
                <Input value={form.destination ?? ""} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <TripPeriodField
                  id="operation-detail-period"
                  start={form.travel_start_date ?? ""}
                  end={form.travel_end_date ?? ""}
                  onChange={({ start, end }) => setForm({ ...form, travel_start_date: start, travel_end_date: end })}
                />
              </div>
              <div>
                <Label>Passageiros</Label>
                <Input type="number" min={1} value={form.passengers_count ?? 1} onChange={(e) => setForm({ ...form, passengers_count: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Valor da venda ({operation.site_package_currency ?? "R$"})</Label>
                <Input readOnly={packagePayment} type="number" min={0} step="0.01" value={form.sale_amount ?? 0} onChange={(e) => setForm({ ...form, sale_amount: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Prioridade</Label>
                <Select value={form.priority ?? "normal"} onValueChange={(v) => setForm({ ...form, priority: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{packagePayment ? "Pagamento a fornecedores" : "Status financeiro"}</Label>
                <div className="flex h-10 items-center rounded-md border bg-muted/40 px-3">
                  <span className="text-sm font-medium">{PAYMENT_STATUS_LABELS[computedPaymentStatus]}</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Calculado automaticamente conforme os pagamentos marcados na aba Serviços.
                </p>
              </div>
              {packagePayment && operation.travel_file_id && can("financial.view_revenue") && (
                <div className="sm:col-span-2">
                  <SitePackageReceipt fileId={operation.travel_file_id} total={Number(operation.site_package_customer_total)}
                    received={Number(operation.site_package_customer_received ?? 0)} currency={operation.site_package_currency ?? "BRL"}
                    canEdit={operation.stage !== "cancelado" && can("operations.edit") && can("reservations.financial.manage")} />
                </div>
              )}
              <div className="sm:col-span-2">
                <Label>Etapa</Label>
                <Select value={form.stage ?? operation.stage} onValueChange={(v) => setForm({ ...form, stage: v as OperationStage })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERATION_STAGES.map((s) => (
                      <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Observações</Label>
                <Textarea rows={3} value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>

            {whatsappLink && (
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={whatsappLink} target="_blank" rel="noreferrer">
                    <MessageCircle className="h-4 w-4 mr-1.5" /> WhatsApp do cliente
                  </a>
                </Button>
                {operation.trip_id && (
                  <Button variant="outline" size="sm" onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/carteira/${operation.trip_id}`);
                    toast.success("Link copiado");
                  }}>
                    <Copy className="h-4 w-4 mr-1.5" /> Copiar link da carteira
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 justify-between pt-4 border-t">
              <Button variant="destructive" size="sm" onClick={handleDelete}>
                <Trash2 className="h-4 w-4 mr-1.5" /> Remover
              </Button>
              <Button onClick={handleSave} size="sm">Salvar alterações</Button>
            </div>
          </TabsContent>

          {/* SERVICES */}
          <TabsContent value="services">
            <OperationServicesTab operation={operation} />
          </TabsContent>

          {/* CHECKLIST */}
          <TabsContent value="checklist" className="space-y-3 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-muted-foreground">
                Checklist da etapa <strong>{meta.label}</strong>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 gap-1">
                    <MoreVertical className="h-4 w-4" />
                    <span className="hidden sm:inline">Ações</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuItem
                    disabled={isSaving || currentStageTasks.length === 0}
                    onClick={async () => {
                      const labels = currentStageTasks.map((t) => t.label).filter(Boolean);
                      if (labels.length === 0) {
                        toast.error("Adicione ao menos uma tarefa antes de salvar.");
                        return;
                      }
                      try {
                        await saveTemplate({ stage: operation.stage, labels });
                        toast.success("Checklist salvo como padrão para esta etapa.");
                      } catch (e: any) {
                        toast.error(e?.message || "Não foi possível salvar o modelo");
                      }
                    }}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Salvar como padrão desta etapa
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      try {
                        await resetTemplate(operation.stage);
                        toast.success("Modelo personalizado removido. Novas operações usarão o checklist sugerido.");
                      } catch (e: any) {
                        toast.error(e?.message || "Não foi possível restaurar");
                      }
                    }}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Restaurar checklist sugerido original
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="space-y-2">
              {currentStageTasks.map((task) => (
                <div key={task.id} className="flex items-center gap-2 p-2 rounded-md border bg-card">
                  <Checkbox
                    checked={task.is_done}
                    onCheckedChange={(c) => toggleTask({ id: task.id, is_done: !!c })}
                  />
                  <span className={task.is_done ? "line-through text-muted-foreground flex-1" : "flex-1"}>
                    {task.label}
                  </span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeTask(task.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              {currentStageTasks.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhuma tarefa nesta etapa ainda.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Adicionar tarefa..."
                value={newTaskLabel}
                onChange={(e) => setNewTaskLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newTaskLabel.trim()) {
                    addTask({ stage: operation.stage, label: newTaskLabel.trim() });
                    setNewTaskLabel("");
                  }
                }}
              />
              <Button
                onClick={() => {
                  if (!newTaskLabel.trim()) return;
                  addTask({ stage: operation.stage, label: newTaskLabel.trim() });
                  setNewTaskLabel("");
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </TabsContent>

          {/* TIMELINE */}
          <TabsContent value="timeline" className="space-y-3 mt-4">
            <div className="flex gap-2">
              <Textarea
                placeholder="Adicionar uma nota ou registro..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={2}
              />
              <Button
                onClick={async () => {
                  if (!noteText.trim()) return;
                  await addNote(noteText.trim());
                  setNoteText("");
                  toast.success("Nota registrada");
                }}
              >Adicionar</Button>
            </div>
            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1 [scrollbar-width:thin]">
              {events.map((ev) => {
                const isStageChange = ev.event_type === "stage_changed";
                const isCreated = ev.event_type === "operation_created";
                const from = (ev.metadata as any)?.from as OperationStage | undefined;
                const to = (ev.metadata as any)?.to as OperationStage | undefined;
                const eventLabel =
                  isCreated ? "Operação criada"
                  : isStageChange ? "Etapa alterada"
                  : ev.event_type === "manual_note" ? "Nota"
                  : ev.event_type;
                return (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {eventLabel}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {format(new Date(ev.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
                      </span>
                    </div>
                    {isStageChange && to && (
                      <div className="flex items-center gap-2 flex-wrap mt-2">
                        {from ? (
                          <StageChip stage={from} />
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            Criação
                          </span>
                        )}
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        <StageChip stage={to} />
                      </div>
                    )}
                    {ev.description && (
                      <p className="text-sm text-slate-700 dark:text-slate-200 mt-2">{ev.description}</p>
                    )}
                  </div>
                );
              })}
              {events.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Sem eventos ainda.</p>
              )}
            </div>
          </TabsContent>

          {/* ATTACHMENTS */}
          <TabsContent value="attachments" className="space-y-3 mt-4">
            <div>
              <input
                id="op-file-input"
                type="file"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) await uploadFile({ file: f, category: "documento" });
                  e.target.value = "";
                }}
              />
              <Button asChild>
                <label htmlFor="op-file-input" className="cursor-pointer">
                  <Upload className="h-4 w-4 mr-1.5" /> Anexar arquivo
                </label>
              </Button>
            </div>
            <div className="space-y-2">
              {attachments.map((att) => (
                <div key={att.id} className="flex flex-wrap items-center gap-2 p-2 rounded-md border bg-card">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <a href={att.file_url} target="_blank" rel="noreferrer" className="text-sm flex-1 min-w-0 truncate hover:underline">
                    {att.file_name}
                  </a>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch
                      checked={!!(att as any).client_visible}
                      onCheckedChange={(v) => setClientVisible({ id: att.id, visible: v })}
                      aria-label={`Disponibilizar ${att.file_name} na Área do Cliente`}
                    />
                    Área do Cliente
                  </label>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeAttachment(att.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              {attachments.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhum anexo ainda.</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
        </StandardPopupCard>
      </DialogContent>
    </Dialog>
  );
}