import { StandardPopupCard, StandardPopupHeader, standardPopupContentClass } from "@/components/ui/standard-popup";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format, differenceInDays, differenceInHours, isPast, isToday } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus, Download, Target, ChevronsLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  sortableKeyboardCoordinates,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { OpportunityCard } from "./OpportunityCard";
import { OpportunityForm, type VoiceOpportunityPrefill } from "./OpportunityForm";
import { VoiceOpportunityButton, type VoiceCommandContext, type VoiceCommandResult } from "./kanban/VoiceOpportunityButton";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { useQueryClient } from "@tanstack/react-query";
import { StageColumnHeader } from "./StageColumnHeader";
import { AddStageColumn } from "./AddStageColumn";
import { DeleteStageDialog } from "./DeleteStageDialog";
import { QuickAddClientDialog } from "./QuickAddClientDialog";
import { ImportQuoteAsOpportunityDialog } from "./ImportQuoteAsOpportunityDialog";
import { useOpportunities, useClients } from "@/hooks/useCRM";
import { usePipelineStages } from "@/hooks/usePipelineStages";
import { usePermissions } from "@/hooks/usePermissions";
import { useKanbanMaximize } from "@/components/crm/kanban/KanbanMaximizeContext";
import { KanbanScrollArea } from "@/components/crm/kanban/KanbanScrollArea";
import { KanbanToolbarSlot } from "@/components/crm/kanban/KanbanToolbarSlot";
import { CrmSearchField, CrmMaximizeButton, crmCreateButtonClass } from "./CrmToolbarControls";

import { toast } from "sonner";
import { DENY_MESSAGE } from "@/hooks/usePermissions";
import {
  getStageTokens,
  type Opportunity,
  type PipelineStage,
  type StageColor,
} from "@/types/crm";
import { cn } from "@/lib/utils";
import { isClosedOpportunityStage } from "@/lib/crmCardShortcuts";
import { fireCelebrationConfetti } from "@/lib/celebrationConfetti";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedWorkflowV2 } from "@/hooks/useUnifiedWorkflow";
import { ConfirmSaleLauncher } from "@/components/reservas/ConfirmSaleLauncher";
import { extractWorkflowCode, humanizeWorkflowError, resolveActiveTravelFiles } from "@/lib/confirmSaleMessages";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { OpportunityDetailsDrawer } from "./OpportunityDetailsDrawer";
import { SaleClosedDialog } from "./kanban/SaleClosedDialog";
import { getConfirmedOperation, operationsBoardFocusUrl, visibleArchivedSaleIds } from "@/lib/saleClosedHandoff";
import { ArchivedSalesColumn } from "./kanban/ArchivedSalesColumn";
import { useArchiveEvidence, useArchivedOpportunities } from "@/hooks/useOpportunityArchive";
import type { ArchiveEvidence } from "@/lib/opportunityArchive";


const EMPTY_ARCHIVE: ArchiveEvidence[] = [];

function SortableColumn({
  stage,
  collapsed = false,
  children,
}: {
  stage: PipelineStage;
  collapsed?: boolean;
  children: (handle: {
    dragHandleProps: React.HTMLAttributes<HTMLButtonElement>;
    isDragging: boolean;
  }) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stage.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : "auto",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(collapsed ? "w-11" : "w-[290px]", "h-full flex-shrink-0 transition-[width] duration-200 snap-center md:snap-align-none")}
    >
      {children({
        dragHandleProps: { ...attributes, ...listeners } as React.HTMLAttributes<HTMLButtonElement>,
        isDragging,
      })}
    </div>
  );
}

export function KanbanBoard() {
  const { opportunities, isLoading, updateStage, reorderOpportunities } = useOpportunities();
  const { clients } = useClients();
  const { user } = useAuth();
  const { agencyOwnerId } = useAgencyOwnerId();
  const { can, canStage, isTeamMember } = usePermissions();
  const canCreateOpp = can('opportunities.create');
  const canEditOpp = can('opportunities.edit');
  const {
    stages,
    isLoading: stagesLoading,
    createStage,
    updateStage: updateStageColumn,
    duplicateStage,
    deleteStage,
    reorderStages,
  } = usePipelineStages();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterClient] = useState<string>("all");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<{ stageId: string; targetId: string | null; before: boolean } | null>(null);
  const [draggedHeight, setDraggedHeight] = useState(72);
  const [voicePrefill, setVoicePrefill] = useState<VoiceOpportunityPrefill | null>(null);
  const [targetStage, setTargetStage] = useState<PipelineStage | null>(null);
  // Preferência manual por coluna (true = recolhida, false = expandida).
  // Sem preferência: coluna vazia recolhe sozinha; com cartões fica aberta.
  const [collapseOverrides, setCollapseOverrides] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("crm-kanban-collapse-overrides") || "{}");
    } catch {
      return {};
    }
  });
  const persistOverrides = (next: Record<string, boolean>) => {
    try { localStorage.setItem("crm-kanban-collapse-overrides", JSON.stringify(next)); } catch { /* sem armazenamento */ }
  };
  const isStageCollapsed = (id: string, count: number) =>
    collapseOverrides[id] ?? count === 0;
  const toggleCollapsed = (id: string, currentlyCollapsed: boolean) =>
    setCollapseOverrides((prev) => {
      const next = { ...prev, [id]: !currentlyCollapsed };
      persistOverrides(next);
      return next;
    });
  const resetDrag = () => {
    setDraggedId(null);
    setDragOver(null);
  };
  const [deleteTarget, setDeleteTarget] = useState<PipelineStage | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState<Opportunity | null>(null);
  /** Confirmação oficial de venda aberta pelo funil (fluxo unificado V2). */
  const [confirmSaleTarget, setConfirmSaleTarget] = useState<{
    fileId: string;
    opportunityId: string;
  } | null>(null);

  const { isMaximized, toggle: toggleMaximize } = useKanbanMaximize();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const nav = useAdminNav();
  const {
    enabled: unifiedV2,
    isLoading: unifiedV2Loading,
    isFetching: unifiedV2Fetching,
    isError: unifiedV2Error,
    resolved: unifiedV2Resolved,
  } = useUnifiedWorkflowV2();

  /* Comando de URL "?new=1" (atalhos do menu/painel): abre o formulário real de
     nova oportunidade, respeitando a permissão de criação. */
  const canCreateOppRef = useRef(canCreateOpp);
  canCreateOppRef.current = canCreateOpp;
  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
    if (!canCreateOppRef.current) return;
    setIsDialogOpen(true);
  }, [searchParams, setSearchParams]);

  /* Deep link "?opportunity=<id>" (aviso de nova solicitação e e-mail da
     agência): abre a oportunidade quando ela pertence à carteira carregada —
     a autorização continua sendo a da própria lista, protegida por RLS. */
  const deepLinkDoneRef = useRef<string | null>(null);
  useEffect(() => {
    const wanted = searchParams.get("opportunity");
    if (!wanted || deepLinkDoneRef.current === wanted) return;
    if (isLoading) return;
    const found = opportunities.find((o) => o.id === wanted);
    deepLinkDoneRef.current = wanted;
    const next = new URLSearchParams(searchParams);
    next.delete("opportunity");
    setSearchParams(next, { replace: true });
    if (!found) {
      toast.error("Oportunidade não encontrada ou sem permissão de acesso.");
      return;
    }
    setEditingOpportunity(found);
  }, [searchParams, setSearchParams, opportunities, isLoading]);


  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );


  const [closedHandoff, setClosedHandoff] = useState<{
    opportunityId: string; operationId: string; destination?: string; viewer: string;
  } | null>(null);
  const [archiveHold, setArchiveHold] = useState<{ id: string; viewer: string } | null>(null);
  const closingViewer = useRef<string | null>(null);
  closingViewer.current = user?.id && agencyOwnerId ? user.id + ":" + agencyOwnerId : null;
  const closeSequence = useRef(0);
  useEffect(() => () => { closeSequence.current++; }, [user?.id, agencyOwnerId]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveDetail, setArchiveDetail] = useState<Opportunity | null>(null);
  const visibleStages = stages.filter((stage) => canStage("opportunities", stage.id, "view"));
  const closedStageIds = visibleStages.filter(isClosedOpportunityStage).map((stage) => stage.id);
  const closedStageSet = new Set(closedStageIds);
  const lostStageId = visibleStages.find((stage) => stage.legacy_key === "lost")?.id;
  const canViewArchive = can("operations.view") && closedStageIds.length > 0;
  const currentClosedIds = opportunities.filter((opp) =>
    opp.stage_id ? closedStageSet.has(opp.stage_id) : opp.stage === "closed"
  ).map((opp) => opp.id).sort();
  const archiveEvidence = useArchiveEvidence({ ownerId: agencyOwnerId, userId: user?.id,
    currentClosedIds, enabled: canViewArchive });
  const archivePages = useArchivedOpportunities({ ownerId: agencyOwnerId, userId: user?.id, closedStageIds,
    open: canViewArchive && archiveOpen, search });
  const archivePageRows = useMemo(() => archivePages.data?.pages.flat() ?? [], [archivePages.data]);
  const verifiedEvidence = !archiveEvidence.isError ? (archiveEvidence.data ?? EMPTY_ARCHIVE) : EMPTY_ARCHIVE;
  // Keep the current sale in Fechado while its success notice is being prepared or read.
  const heldSaleId = archiveHold?.viewer === closingViewer.current ? archiveHold?.id : confirmSaleTarget?.opportunityId;
  const archivedIds = canViewArchive ? visibleArchivedSaleIds(verifiedEvidence, heldSaleId) : new Set<string>();
  const archiveReadyIds = visibleArchivedSaleIds(archivePageRows, heldSaleId);
  const archiveRows = [...new Map(archivePageRows.filter((row) => archiveReadyIds.has(row.id))
    .map((row) => [row.id, row] as const)).values()];
  const archiveColumn = canViewArchive ? (
    <ArchivedSalesColumn expanded={archiveOpen} onToggle={() => setArchiveOpen((open) => !open)}
      rows={archiveRows} isLoading={archivePages.isLoading} hasError={archivePages.isError}
      hasNext={archivePages.hasNextPage} isLoadingMore={archivePages.isFetchingNextPage}
      onRetry={() => { void archivePages.refetch(); }} onMore={() => { void archivePages.fetchNextPage(); }}
      onOpen={setArchiveDetail} operationUrl={(id) => `${nav.crm("operacoes")}?operation=${encodeURIComponent(id)}`} />
  ) : null;

  const filteredOpportunities = opportunities.filter((opp) => {
    const matchesSearch =
      opp.destination.toLowerCase().includes(search.toLowerCase()) ||
      opp.client?.name.toLowerCase().includes(search.toLowerCase());
    const matchesClient = filterClient === "all" || opp.client_id === filterClient;
    return matchesSearch && matchesClient && !archivedIds.has(opp.id);
  });

  // Group opportunities by stage_id (fallback to legacy_key matching)
  const opportunitiesByStage = useMemo(() => {
    const map = new Map<string, Opportunity[]>();
    stages.forEach((s) => map.set(s.id, []));
    filteredOpportunities.forEach((opp) => {
      let bucket = opp.stage_id ? map.get(opp.stage_id) : undefined;
      if (!bucket) {
        const match = stages.find((s) => s.legacy_key === opp.stage);
        if (match) bucket = map.get(match.id);
      }
      if (bucket) bucket.push(opp);
    });
    return map;
  }, [stages, filteredOpportunities]);

  const getOpportunitiesForStage = (stageId: string) =>
    opportunitiesByStage.get(stageId) || [];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (isTeamMember) {
      const opp = opportunities.find(o => o.id === id);
      const fromStageRow = stages.find(s => s.id === opp?.stage_id || s.legacy_key === opp?.stage);
      if (fromStageRow && !canStage('opportunities', fromStageRow.id, 'move')) {
        e.preventDefault();
        toast.error(DENY_MESSAGE);
        return;
      }
    }
    const h = (e.target as HTMLElement)?.getBoundingClientRect?.().height;
    if (h) setDraggedHeight(Math.round(h));
    // Adia a troca de estado para o navegador capturar a imagem do card intacta.
    requestAnimationFrame(() => setDraggedId(id));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, stageId?: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!stageId) return;
    setDragOver((prev) =>
      prev && prev.stageId === stageId && prev.targetId === null ? prev : { stageId, targetId: null, before: false }
    );
  };

  /**
   * Localiza o processo de reserva ativo da oportunidade e abre a confirmação
   * oficial. Devolve false quando não há processo único (o chamador explica).
   */
  const openConfirmSaleForOpportunity = async (opportunityId: string) => {
    const { data, error } = await (supabase as any)
      .from("travel_files")
      .select("id")
      .eq("opportunity_id", opportunityId)
      .not("status", "in", "(cancelled,trip_completed)")
      .limit(2);
    if (error) return false;
    const resolution = resolveActiveTravelFiles((data ?? []) as Array<{ id: string }>);
    if (resolution.kind !== "single") return false;
    setConfirmSaleTarget({ fileId: resolution.fileId!, opportunityId });
    return true;
  };

  const celebrateClosedSale = async (opportunityId: string, expectedOperationId?: string | null) => {
    fireCelebrationConfetti();
    if (!canViewArchive || !agencyOwnerId || !closingViewer.current) return;
    const viewer = closingViewer.current;
    const attempt = ++closeSequence.current;
    setArchiveHold({ id: opportunityId, viewer });
    for (const delay of [0, 400, 900]) {
      if (delay) await new Promise<void>((resolve) => window.setTimeout(resolve, delay));
      if (attempt !== closeSequence.current || viewer !== closingViewer.current) return;
      try {
        const { data, error } = await supabase.from("opportunities")
          .select("id,stage,destination,stage_entered_at,linked_ops:operations!operations_opportunity_id_fkey!inner(id,created_at)")
          .eq("user_id", agencyOwnerId).eq("linked_ops.user_id", agencyOwnerId)
          .eq("id", opportunityId).maybeSingle();
        if (attempt !== closeSequence.current || viewer !== closingViewer.current) return;
        const operationId = !error && data ? getConfirmedOperation(data as unknown as ArchiveEvidence & { stage: string }, expectedOperationId) : null;
        if (operationId) {
          setClosedHandoff({ opportunityId, operationId, destination: data?.destination, viewer });
          return;
        }
      } catch { /* Read failure cannot confirm that the operation exists. */ }
    }
    if (attempt === closeSequence.current && viewer === closingViewer.current) {
      setArchiveHold((hold) => hold?.id === opportunityId && hold.viewer === viewer ? null : hold);
      toast.info("Venda fechada. Ainda não foi possível confirmar o cartão em Operações.");
    }
  };

  const performMove = async (

    movedId: string,
    toStage: PipelineStage,
    targetCardId: string | null,
    dropBefore: boolean
  ) => {
    const draggedId = movedId;
    const opportunity = opportunities.find((o) => o.id === draggedId);
    if (!opportunity) return;

    const fromStage = stages.find(
      (s) => s.id === opportunity.stage_id || s.legacy_key === opportunity.stage
    );
    const fromStageId = fromStage?.id;
    const stageChanged = fromStageId !== toStage.id;

    // Permission guards
    if (isTeamMember && !canStage('opportunities', toStage.id, 'move')) {
      toast.error(DENY_MESSAGE);
      return;
    }
    if (isTeamMember && stageChanged && fromStageId && !canStage('opportunities', fromStageId, 'move')) {
      toast.error(DENY_MESSAGE);
      return;
    }

    // Build new ordered lists for target (and source) columns
    const targetList = (opportunitiesByStage.get(toStage.id) || []).map((o) => o.id);
    let sourceList: string[] | undefined;
    if (stageChanged && fromStageId) {
      sourceList = (opportunitiesByStage.get(fromStageId) || []).map((o) => o.id).filter((id) => id !== draggedId);
    } else {
      // same column: remove from current position first
      const idx = targetList.indexOf(draggedId);
      if (idx >= 0) targetList.splice(idx, 1);
    }

    // Mudança de etapa: o card sempre entra na primeira posição da nova coluna.
    // Reordenação dentro da mesma etapa: mantém o posicionamento livre por drag and drop.
    let insertIdx = stageChanged ? 0 : targetList.length;
    if (!stageChanged && targetCardId) {
      const ti = targetList.indexOf(targetCardId);
      if (ti >= 0) insertIdx = dropBefore ? ti : ti + 1;
    }
    targetList.splice(insertIdx, 0, draggedId);


    const celebrate =
      stageChanged &&
      isClosedOpportunityStage(toStage) &&
      !isClosedOpportunityStage(fromStage);

    // Fluxo unificado V2: oportunidade ligada a um processo de reserva não é
    // simplesmente arrastada para "Fechada" — a venda é confirmada de forma
    // transacional na Central de Reservas (o servidor também bloqueia).
    if (celebrate) {
      // Carregando ou com falha na verificação: nunca assumir "desligado".
      if (!unifiedV2Resolved || unifiedV2Loading || unifiedV2Fetching || unifiedV2Error) {
        toast.error(
          "Ainda estamos verificando como esta venda deve ser fechada. Aguarde um instante e tente novamente.",
        );
        return;
      }
    }

    if (celebrate && unifiedV2) {
      // Mesmo predicado terminal do servidor (travel_file_is_active):
      // cancelado e viagem concluída NÃO contam como processo ativo.
      const { data: linkedFiles, error: linkedError } = await (supabase as any)
        .from("travel_files")
        .select("id")
        .eq("opportunity_id", opportunity.id)
        .not("status", "in", "(cancelled,trip_completed)")
        .limit(2);
      if (linkedError) {
        // Falha de rede/permissão nunca pode virar fechamento pelo caminho
        // antigo: o card fica onde está e o motivo aparece para a pessoa.
        toast.error(
          "Não conseguimos verificar se esta oportunidade tem um processo de reserva. Tente novamente em instantes.",
        );
        return;
      }
      const resolution = resolveActiveTravelFiles(
        (linkedFiles ?? []) as Array<{ id: string }>,
      );
      if (resolution.kind === "multiple") {
        toast.error(
          "Esta oportunidade tem mais de um processo de reserva ativo. Revise os processos na Central de Solicitações e mantenha apenas um ativo.",
          {
            action: {
              label: "Abrir processo",
              onClick: () => navigate(nav.reservas(resolution.fileId!)),
            },
            duration: 8000,
          },
        );
        return;
      }
      if (resolution.kind === "single") {
        // Nunca fecha em silêncio pelo arrasto: abre a MESMA confirmação
        // oficial da Central. O card só muda de coluna após o sucesso da RPC.
        setConfirmSaleTarget({
          fileId: resolution.fileId!,
          opportunityId: opportunity.id,
        });
        return;
      }
    }



    const holdViewer = celebrate && canViewArchive ? closingViewer.current : null;
    if (holdViewer) setArchiveHold({ id: draggedId, viewer: holdViewer });
    try {
      await reorderOpportunities({
        movedId: draggedId,
        fromStageId,
        toStageId: toStage.id,
        toStageLegacyKey: toStage.legacy_key,
        fromStageLegacyKey: fromStage?.legacy_key || opportunity.stage,
        fromStageLabel: fromStage?.name,
        toStageLabel: toStage.name,
        orderedTargetIds: targetList,
        orderedSourceIds: sourceList,
      });
    } catch (error: any) {
      if (holdViewer) setArchiveHold((hold) => hold?.id === draggedId && hold.viewer === holdViewer ? null : hold);
      const message = String(error?.message || "");
      const code = extractWorkflowCode(error);
      if (code === "USE_CONFIRM_SALE") {
        // Guard do servidor: a intenção é fechar a venda — abrimos a mesma
        // confirmação oficial em vez de deixar a pessoa num ciclo sem saída.
        const opened = await openConfirmSaleForOpportunity(opportunity.id);
        if (!opened) {
          toast.info(humanizeWorkflowError(error), {
            action: { label: "Abrir Central", onClick: () => navigate(nav.reservas()) },
            duration: 8000,
          });
        }
      } else if (code === "MULTIPLE_ACTIVE_TRAVEL_FILES" || code === "WORKFLOW_LINK_CONFLICT") {
        toast.error(humanizeWorkflowError(error), {
          action: { label: "Abrir Central", onClick: () => navigate(nav.reservas()) },
          duration: 8000,
        });
      } else if (error?.name !== "PermissionDeniedError") {
        console.error("Falha ao mover oportunidade:", code || message);
        toast.error("Não foi possível mover este cartão. A lista foi recarregada com o que está no servidor.");
      }
      return;
    }

    // Só após a persistência confirmada (uma vez por movimentação bem-sucedida).
    if (celebrate && (!holdViewer || holdViewer === closingViewer.current)) void celebrateClosedSale(draggedId);

  };

  // Reuso direto da lógica do drag and drop (mesma reordenação, permissões e cache).
  const performDrop = async (toStage: PipelineStage, targetCardId: string | null, dropBefore: boolean) => {
    if (!draggedId) return;
    await performMove(draggedId, toStage, targetCardId, dropBefore);
  };

  const moveTargets = useMemo(
    () =>
      stages.map((s) => ({
        id: s.id,
        name: s.name,
        disabled: isTeamMember ? !canStage('opportunities', s.id, 'move') : false,
      })),
    [stages, isTeamMember, canStage]
  );

  const handleMoveToStage = async (opportunity: Opportunity, toStageId: string) => {
    const toStage = stages.find((s) => s.id === toStageId);
    if (!toStage) return;
    // performMove já explica qualquer falha: nenhum segundo aviso para o
    // mesmo erro.
    await performMove(opportunity.id, toStage, null, false);
  };


  const queryClient = useQueryClient();
  const clientNameOf = (o: Opportunity) =>
    (o as any).client?.name || clients.find((c) => c.id === o.client_id)?.name || "";

  const getVoiceContext = (): VoiceCommandContext => ({
    stages: stages.map((s) => ({ id: s.id, name: s.name })),
    cards: opportunities.map((o) => ({
      id: o.id,
      client: clientNameOf(o),
      destination: o.destination || "",
      stage: stages.find((s) => s.id === o.stage_id || s.legacy_key === o.stage)?.name || "",
    })),
  });

  const handleVoiceCommand = async (r: VoiceCommandResult) => {
    const opp = r.card_id ? opportunities.find((o) => o.id === r.card_id) : undefined;
    const who = opp ? clientNameOf(opp) : "";
    if (r.action === "unknown" || !opp) {
      toast.message(r.message || "Não entendi o comando. Tente: “Mover a Adriana para Orçamento enviado”.");
      return;
    }
    if (r.action === "move_stage") {
      const toStage = stages.find((s) => s.id === r.stage_id);
      if (!toStage) return void toast.message(r.message || `Para qual coluna devo mover o cartão de ${who}?`);
      const fromId = stages.find((s) => s.id === opp.stage_id || s.legacy_key === opp.stage)?.id;
      if (fromId === toStage.id) return void toast.message(`${who} já está em "${toStage.name}".`);
      await performMove(opp.id, toStage, null, false);
      toast.success(`${who} movido para "${toStage.name}".`, fromId ? {
        action: {
          label: "Desfazer",
          onClick: () => {
            const back = stages.find((s) => s.id === fromId);
            if (back) void performMove(opp.id, back, null, false);
          },
        },
      } : undefined);
      return;
    }
    if (!user) return void toast.error("Faça login novamente.");
    if (r.action === "create_followup") {
      if (!r.follow_up_date || !/^\d{4}-\d{2}-\d{2}$/.test(r.follow_up_date)) {
        return void toast.message(r.message || `Para qual data devo agendar o follow-up de ${who}?`);
      }
      const { error } = await supabase.from("opportunity_followups" as any).insert({
        opportunity_id: opp.id,
        user_id: agencyOwnerId || user.id,
        follow_up_date: r.follow_up_date,
        note: r.note || null,
      });
      if (error) return void toast.error("Não foi possível agendar o follow-up.");
      ["opportunity-followups", "all-followups", "agenda-followups", "agency-events", "opportunities"].forEach((k) =>
        queryClient.invalidateQueries({ queryKey: [k] })
      );
      const [y, m, d] = r.follow_up_date.split("-");
      toast.success(`Follow-up de ${who} agendado para ${d}/${m}/${y}.`);
      return;
    }
    if (r.action === "add_note") {
      if (!r.note) return void toast.message(`O que devo anotar no cartão de ${who}?`);
      const { error } = await supabase.from("opportunity_notes").insert({
        opportunity_id: opp.id,
        user_id: user.id,
        content: r.note,
      });
      if (error) return void toast.error("Não foi possível salvar a anotação.");
      queryClient.invalidateQueries({ queryKey: ["opportunity-notes", opp.id] });
      queryClient.invalidateQueries({ queryKey: ["opportunity-notes-counts"] });
      toast.success(`Anotação adicionada ao cartão de ${who}.`);
    }
  };

  const handleColumnDrop = async (e: React.DragEvent, toStage: PipelineStage) => {
    e.preventDefault();
    const target = dragOver?.stageId === toStage.id ? dragOver : null;
    const id = draggedId;
    setDraggedId(null);
    setDragOver(null);
    if (id) await performMove(id, toStage, target?.targetId ?? null, target?.before ?? false);
  };

  const handleCardDragOver = (e: React.DragEvent, stageId: string, targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    setDragOver((prev) =>
      prev && prev.stageId === stageId && prev.targetId === targetId && prev.before === before
        ? prev
        : { stageId, targetId, before }
    );
  };

  const handleCardDrop = async (e: React.DragEvent, toStage: PipelineStage, targetCardId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const before = dragOver?.before ?? true;
    const id = draggedId;
    setDraggedId(null);
    setDragOver(null);
    if (id) await performMove(id, toStage, targetCardId, before);
  };

  const getTotalValue = (stageId: string) =>
    getOpportunitiesForStage(stageId).reduce((sum, o) => sum + o.estimated_value, 0);

  const getAverageTimeInStage = (stageId: string) => {
    const stageOpps = getOpportunitiesForStage(stageId);
    if (stageOpps.length === 0) return null;

    const totalHours = stageOpps.reduce((sum, opp) => {
      const enteredAt = new Date(opp.stage_entered_at);
      return sum + differenceInHours(new Date(), enteredAt);
    }, 0);

    const avgHours = totalHours / stageOpps.length;
    if (avgHours < 24) return `${Math.round(avgHours)}h`;
    return `${Math.round(avgHours / 24)}d`;
  };

  const hasOverdueFollowUp = (opp: Opportunity) => {
    if (!opp.follow_up_date) return false;
    const followUpDate = new Date(opp.follow_up_date);
    return isPast(followUpDate) && !isToday(followUpDate);
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

  // Quando uma coluna esvazia (ou recebe o 1º cartão), volta à regra
  // automática: vazia recolhe, com cartões expande.
  const prevCountsRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (isLoading) return;
    const prev = prevCountsRef.current;
    const changed: string[] = [];
    for (const st of stages) {
      const count = getOpportunitiesForStage(st.id).length;
      const before = prev[st.id];
      if (before !== undefined && (before === 0) !== (count === 0)) changed.push(st.id);
      prev[st.id] = count;
    }
    if (changed.length) {
      setCollapseOverrides((cur) => {
        const next = { ...cur };
        changed.forEach((id) => delete next[id]);
        persistOverrides(next);
        return next;
      });
    }
  });

  const handleStageDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = stages.findIndex((s) => s.id === active.id);
    const newIndex = stages.findIndex((s) => s.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(stages, oldIndex, newIndex);
    await reorderStages(reordered.map((s) => s.id));
  };

  return (
    <TooltipProvider>
      <div className="flex min-h-0 flex-1 flex-col gap-3">

        <KanbanToolbarSlot>
          <CrmSearchField value={search} onChange={setSearch} label="Buscar oportunidades" />
          <Dialog open={isDialogOpen} onOpenChange={(o) => { setIsDialogOpen(o); if (!o) { setVoicePrefill(null); setTargetStage(null); } }}>
            <DialogContent
              className="h-[100dvh] max-h-[100dvh] w-screen max-w-none flex flex-col rounded-none px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-4xl sm:rounded-lg sm:p-6 overflow-y-auto bg-muted border-0 sm:p-4"
              onOpenAutoFocus={(e) => e.preventDefault()}
            >
              <StandardPopupCard>
                <StandardPopupHeader
                  icon={Target}
                  title="Nova Oportunidade"
                  subtitle="Preencha os dados da oportunidade para adicioná-la ao funil."
                  rightSlot={canCreateOpp ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 gap-1 px-2.5 text-xs"
                      title="Importar orçamento"
                      aria-label="Importar orçamento"
                      onClick={() => { setIsDialogOpen(false); setImportOpen(true); }}
                    >
                      <Download className="h-3.5 w-3.5" /> Importar
                    </Button>
                  ) : undefined}
                />
                <OpportunityForm
                  key={voicePrefill ? JSON.stringify(voicePrefill) : "blank"}
                  prefill={voicePrefill}
                  targetStage={targetStage}
                  onSuccess={() => { setIsDialogOpen(false); setVoicePrefill(null); setTargetStage(null); }}
                  onCancel={() => setIsDialogOpen(false)}
                />
              </StandardPopupCard>
            </DialogContent>
          </Dialog>
          {canCreateOpp && (
            <Button
              size="sm"
              className={`${crmCreateButtonClass} w-44`}
              title="Nova oportunidade"
              aria-label="Nova oportunidade"
              onClick={() => { setVoicePrefill(null); setTargetStage(null); setIsDialogOpen(true); }}
            >
              <Plus className="h-3.5 w-3.5" /> <span>Nova oportunidade</span>
            </Button>
          )}
          <CrmMaximizeButton isMaximized={isMaximized} onClick={toggleMaximize} />
        </KanbanToolbarSlot>

        <ImportQuoteAsOpportunityDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onOpenExisting={(id) => {
            const found = opportunities.find((o) => o.id === id);
            if (found) setEditingOpportunity(found);
            else toast.error("Oportunidade vinculada não encontrada neste funil");
          }}
        />
        <Dialog open={!!editingOpportunity} onOpenChange={(o) => !o && setEditingOpportunity(null)}>
          <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none flex flex-col rounded-none px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-4xl sm:rounded-lg sm:p-6" onOpenAutoFocus={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>Oportunidade vinculada</DialogTitle>
              <DialogDescription>
                Revise e ajuste os dados da oportunidade importada.
              </DialogDescription>
            </DialogHeader>
            {editingOpportunity && (
              <OpportunityForm
                opportunity={editingOpportunity}
                onSuccess={() => setEditingOpportunity(null)}
                onCancel={() => setEditingOpportunity(null)}
              />
            )}
          </DialogContent>
        </Dialog>


        {/* Kanban container: arraste com o mouse + rolagem única (horizontal e vertical) */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <KanbanScrollArea>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleStageDragEnd}
            >
              <SortableContext
                items={stages.map((s) => s.id)}
                strategy={horizontalListSortingStrategy}
              >
                <div
                  className="flex h-full items-stretch gap-4"
                  style={{ minWidth: "max-content" }}
                >
                  {visibleStages.map((stage, index) => {
                    const stageOpps = getOpportunitiesForStage(stage.id);
                    const stageCollapsed = isStageCollapsed(stage.id, stageOpps.length);
                    const overdueCount = stageOpps.filter(hasOverdueFollowUp).length;
                    const tokens = getStageTokens(stage.color);
                    const isFirstStage = index === 0;
                    const isLastStage = index === stages.length - 1;
                    const isSecondToLastStage = index === stages.length - 2;
                    const isQuoteSentStage = stage.legacy_key === "quote_sent";
                    const isProtected =
                      isFirstStage || isLastStage || isSecondToLastStage || isQuoteSentStage;
                    const stageCanMove = canStage('opportunities', stage.id, 'move');
                    const stageCanEdit = canStage('opportunities', stage.id, 'edit');

                    return (
                      <Fragment key={stage.id}>
                      <SortableColumn stage={stage} collapsed={stageCollapsed}>
                        {({ dragHandleProps, isDragging }) => (
                          <div
                            onDragOver={(e) => handleDragOver(e, stage.id)}
                            onDrop={(e) => handleColumnDrop(e, stage)}
                            onDragEnd={resetDrag}
                            className="flex h-full min-h-0 flex-col"
                          >
                            {stageCollapsed ? (
                              <button
                                type="button"
                                onClick={() => toggleCollapsed(stage.id, stageCollapsed)}
                                title={`Expandir ${stage.name}`}
                                aria-label={`Expandir coluna ${stage.name}`}
                                className={cn(
                                  "flex min-h-0 w-11 flex-1 flex-col items-center gap-3 self-start rounded-xl md:min-h-[14rem] md:flex-initial border py-3 text-foreground transition-colors hover:brightness-95",
                                  tokens.bg,
                                  tokens.border,
                                  dragOver?.stageId === stage.id && "ring-2 ring-primary/50"
                                )}
                              >
                                <ChevronsLeftRight className="h-4 w-4 text-muted-foreground" />
                                <span className={cn("text-xs font-semibold [writing-mode:vertical-rl]", tokens.text)}>{stage.name}</span>
                                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                                  {stageOpps.length}
                                </span>
                              </button>
                            ) : (
                            <div
                              className={cn(
                                "flex w-full max-h-full min-h-0 min-w-0 flex-1 flex-col self-start rounded-xl md:flex-initial border p-3 transition-shadow",
                                tokens.bg,
                                tokens.border,
                                isDragging && "shadow-xl ring-2 ring-primary/30"
                              )}
                            >

                              <div className="min-w-0 shrink-0">
                              <StageColumnHeader
                                stage={stage}
                                count={stageOpps.length}
                                overdueCount={overdueCount}
                                dragHandleProps={dragHandleProps}
                                isDragging={isDragging}
                                onRename={(name) => updateStageColumn({ id: stage.id, name })}
                                onChangeColor={(color) =>
                                  updateStageColumn({ id: stage.id, color })
                                }
                                onDuplicate={() => duplicateStage(stage.id)}
                                onRequestDelete={() => setDeleteTarget(stage)}
                                onQuickAdd={isFirstStage && canCreateOpp ? () => { setVoicePrefill(null); setTargetStage(null); setIsDialogOpen(true); } : undefined}
                                isProtected={isProtected}
                                canEdit={stageCanEdit}
                                onCollapse={() => toggleCollapsed(stage.id, stageCollapsed)}
                              />
                              </div>

                              <div className="kanban-column-scroll -mx-1 min-h-0 min-w-0 flex-1 space-y-2.5 md:flex-initial overflow-y-auto overscroll-contain px-1 py-1">


                                {stageOpps.map((opportunity) => {
                                  const isIndicator = !!draggedId && dragOver?.stageId === stage.id && dragOver?.targetId === opportunity.id;
                                  const placeholder = (
                                    <div
                                      aria-hidden
                                      className="kanban-drop-placeholder rounded-lg bg-foreground/10 ring-1 ring-inset ring-foreground/10"
                                      style={{ height: draggedHeight }}
                                    />
                                  );
                                  const isSelf = draggedId === opportunity.id;
                                  return (
                                    <div
                                      key={opportunity.id}
                                      onDragOver={(e) => handleCardDragOver(e, stage.id, opportunity.id)}
                                      onDrop={(e) => handleCardDrop(e, stage, opportunity.id)}
                                      className={cn("space-y-2.5", isSelf && "hidden")}
                                    >
                                      {isIndicator && dragOver?.before && placeholder}
                                      <OpportunityCard
                                        opportunity={opportunity}
                                        onDragStart={handleDragStart}
                                        isOverdue={hasOverdueFollowUp(opportunity)}
                                        moveTargets={moveTargets}
                                        currentStageId={stage.id}
                                        onMoveToStage={(toStageId) =>
                                          handleMoveToStage(opportunity, toStageId)
                                        }
                                      />
                                      {isIndicator && !dragOver?.before && placeholder}
                                    </div>
                                  );
                                })}
                                {!!draggedId && dragOver?.stageId === stage.id && dragOver.targetId === null && (
                                  <div
                                    aria-hidden
                                    className="kanban-drop-placeholder rounded-lg bg-foreground/10 ring-1 ring-inset ring-foreground/10"
                                    style={{ height: draggedHeight }}
                                  />
                                )}
                                {stageOpps.length === 0 && !(draggedId && dragOver?.stageId === stage.id) && (
                                  <div className="flex flex-col items-center justify-center text-center py-10 px-3 text-xs text-muted-foreground/70 border-2 border-dashed rounded-lg border-muted-foreground/15">
                                    <span className="text-lg mb-1">✨</span>
                                    <span className="font-medium text-muted-foreground">
                                      Nenhum card aqui ainda
                                    </span>
                                    <span className="text-[11px] mt-0.5">
                                      Arraste oportunidades para esta coluna
                                    </span>
                                  </div>
                                )}
                              </div>
                              {canCreateOpp && (
                                <div className="mt-2 flex shrink-0 items-center gap-1" data-no-kanban-drag>
                                  <button
                                    type="button"
                                    onClick={() => { setVoicePrefill(null); setTargetStage(isFirstStage ? null : stage); setIsDialogOpen(true); }}
                                    aria-label={`Adicionar oportunidade em ${stage.name}`}
                                    className="flex h-8 flex-1 items-center gap-1.5 rounded-md px-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
                                  >
                                    <Plus className="h-4 w-4" /> Adicionar
                                  </button>
                                  <VoiceOpportunityButton
                                    getContext={getVoiceContext}
                                    onCommand={handleVoiceCommand}
                                    label="Comando por voz"
                                    onResult={(p) => { setVoicePrefill(p); setTargetStage(isFirstStage ? null : stage); setIsDialogOpen(true); }}
                                  />
                                </div>
                              )}
                            </div>
                            )}
                          </div>
                        )}
                      </SortableColumn>
                      {stage.id === lostStageId && archiveColumn}
                      </Fragment>
                    );
                  })}
                  {!lostStageId && archiveColumn}
                  {!stagesLoading && (
                    <AddStageColumn
                      onCreate={async (name, color) => {
                        await createStage({ name, color });
                      }}
                    />
                  )}
                </div>
              </SortableContext>
            </DndContext>
          </KanbanScrollArea>
        </div>

        {canViewArchive && archiveDetail?.user_id === agencyOwnerId && (
          <OpportunityDetailsDrawer opportunity={archiveDetail} open
            onOpenChange={(open) => { if (!open) setArchiveDetail(null); }} />
        )}

        <DeleteStageDialog
          open={!!deleteTarget}
          onOpenChange={(o) => !o && setDeleteTarget(null)}
          stage={deleteTarget}
          allStages={stages}
          opportunitiesCount={
            deleteTarget ? getOpportunitiesForStage(deleteTarget.id).length : 0
          }
          onConfirm={async (moveToStageId) => {
            if (!deleteTarget) return;
            await deleteStage({ id: deleteTarget.id, moveToStageId });
          }}
        />

        <QuickAddClientDialog open={quickAddOpen} onOpenChange={setQuickAddOpen} />

        {/* Mesma confirmação oficial da Central de Reservas: arrastar para
            "Fechado" nunca grava a etapa direto. Cancelar mantém o card onde
            está; o sucesso da RPC é que fecha a oportunidade. */}
        <ConfirmSaleLauncher
          fileId={confirmSaleTarget?.fileId ?? null}
          open={!!confirmSaleTarget}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setConfirmSaleTarget(null);
          }}
          processHref={confirmSaleTarget ? nav.reservas(confirmSaleTarget.fileId) : undefined}
          onConfirmed={(result) => {
            const opportunityId = confirmSaleTarget?.opportunityId;
            setConfirmSaleTarget(null);
            if (result.replayed) return;
            if (opportunityId) void celebrateClosedSale(opportunityId, result.operation_id);
          }}
        />

        <SaleClosedDialog
          open={!!closedHandoff && closedHandoff.viewer === closingViewer.current && canViewArchive}
          destination={closedHandoff?.destination}
          onDismiss={() => {
            if (!closedHandoff || closedHandoff.viewer !== closingViewer.current || !canViewArchive) return;
            const url = operationsBoardFocusUrl(nav.crm("operacoes"), closedHandoff.operationId);
            setArchiveHold((hold) => hold?.id === closedHandoff.opportunityId &&
              hold.viewer === closedHandoff.viewer ? null : hold);
            setClosedHandoff(null);
            void queryClient.invalidateQueries({ queryKey: ["operations", "opportunity-archive-pages", agencyOwnerId, user?.id] });
            navigate(url);
          }}
        />
      </div>
    </TooltipProvider>
  );
}
