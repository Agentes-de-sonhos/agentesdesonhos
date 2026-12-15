import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, ChevronsLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useOperations } from "@/hooks/useOperations";
import { useRecordDeepLink } from "@/hooks/useRecordDeepLink";
import { HIGHLIGHT_OPERATION_PARAM } from "@/lib/saleClosedHandoff";
import { upsertRecord } from "@/lib/deepLinkRecords";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useOperationStages } from "@/hooks/useOperationStages";
import { usePermissions } from "@/hooks/usePermissions";
import { useKanbanMaximize } from "@/components/crm/kanban/KanbanMaximizeContext";
import { KanbanScrollArea } from "@/components/crm/kanban/KanbanScrollArea";
import { KanbanToolbarSlot } from "@/components/crm/kanban/KanbanToolbarSlot";
import { CrmSearchField, CrmMaximizeButton, crmCreateButtonClass } from "../CrmToolbarControls";

import { toast } from "sonner";
import { DENY_MESSAGE } from "@/hooks/usePermissions";
import { getStageTokens } from "@/types/crm";
import { type Operation } from "@/types/operations";
import { OperationCard, type OperationCardTab } from "./OperationCard";
import { OperationDetailDialog } from "./OperationDetailDialog";
import { CreateOperationDialog } from "./CreateOperationDialog";
import { operationStageShowsWallet } from "@/lib/crmCardShortcuts";
import { OperationStageColumnHeader } from "./OperationStageColumnHeader";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
export function OperationsModule() {
  const { operations, isLoading, isFetching, moveStage, reorderOperations } = useOperations();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { stages, createStage, updateStage, duplicateStage, deleteStage, reorderStages } = useOperationStages();
  const [draggedStageId, setDraggedStageId] = useState<string | null>(null);
  const [stageDragOverId, setStageDragOverId] = useState<string | null>(null);

  const { can, canStage, isTeamMember } = usePermissions();
  const canCreate = can('operations.create');
  const canEdit = can('operations.edit');
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Operation | null>(null);
  const [selectedTab, setSelectedTab] = useState<OperationCardTab>("overview");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<{ stageKey: string; targetId: string | null; before: boolean } | null>(null);
  const [createStageKey, setCreateStageKey] = useState<string | null>(null);
  const [draggedHeight, setDraggedHeight] = useState(72);
  // Preferência manual por coluna; sem preferência, coluna vazia recolhe sozinha.
  const [collapseOverrides, setCollapseOverrides] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("crm-operations-collapse-overrides") || "{}"); } catch { return {}; }
  });
  const isStageCollapsed = (id: string, count: number) => collapseOverrides[id] ?? count === 0;
  const toggleCollapsed = (id: string, currentlyCollapsed: boolean) =>
    setCollapseOverrides((prev) => {
      const next = { ...prev, [id]: !currentlyCollapsed };
      try { localStorage.setItem("crm-operations-collapse-overrides", JSON.stringify(next)); } catch { /* sem armazenamento */ }
      return next;
    });
  const openCreate = (stageKey: string | null) => { setCreateStageKey(stageKey); setCreateOpen(true); };
  const [deleteStageTarget, setDeleteStageTarget] = useState<{ id: string; name: string } | null>(null);
  const { isMaximized, toggle: toggleMaximize } = useKanbanMaximize();
  const [searchParams, setSearchParams] = useSearchParams();

  const highlightedId = searchParams.get(HIGHLIGHT_OPERATION_PARAM);
  const highlighted = operations.find((operation) => operation.id === highlightedId);
  const highlightCardRef = useRef<HTMLDivElement | null>(null);
  const lastScrolled = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || !highlighted || !highlightedId || lastScrolled.current === highlightedId || !highlightCardRef.current) return;
    const node = highlightCardRef.current;
    const frame = window.requestAnimationFrame(() => {
      lastScrolled.current = highlightedId;
      node.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [highlighted, highlightedId, isLoading, stages.length]);

  /* Comando de URL "?new=1" (atalhos do menu/painel): abre o formulário real de
     nova operação, respeitando a permissão de criação. */
  const canCreateRef = useRef(canCreate);
  canCreateRef.current = canCreate;
  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
    if (!canCreateRef.current) return;
    setCreateOpen(true);
  }, [searchParams, setSearchParams]);

  /* Comando de URL "?operation=<id>" (link após confirmar a venda no processo
     de reserva): abre a ficha exata da operação criada/reutilizada. A lista em
     cache pode estar velha, então quando o registro não aparece nela buscamos o
     ID direto no servidor (respeitando as políticas de acesso da conta). O
     parâmetro só sai da URL depois de uma resposta definitiva. */
  const operationParam = searchParams.get("operation");
  useRecordDeepLink<Operation>({
    param: operationParam,
    listReady: !isLoading && !isFetching,
    list: operations,
    fetchById: async (id) => {
      const { data, error } = await (supabase as any)
        .from("operations")
        .select("*, client:clients(id,name,phone,email)")
        .eq("id", id)
        .maybeSingle();
      return { data: (data as Operation | null) ?? null, error };
    },
    onOpen: (op, fromList) => {
      // Operação buscada direto entra no cache exato da lista (upsert por id),
      // então continua disponível e consistente depois de fechar o detalhe.
      if (!fromList) {
        queryClient.setQueryData<Operation[]>(["operations", user?.id], (prev) =>
          upsertRecord(prev ?? [], op));
      }
      setSelectedTab("overview");
      setSelected(op);
    },
    onClear: () => {
      const next = new URLSearchParams(searchParams);
      next.delete("operation");
      setSearchParams(next, { replace: true });
    },
    messages: {
      transient: "Não conseguimos abrir esta operação agora.",
      exhausted: "Não conseguimos abrir esta operação depois de várias tentativas. Tente novamente mais tarde.",
      missing: "Não encontramos esta operação na sua conta. Ela pode ter sido removida ou pertencer a outra conta.",
    },
  });



  const filtered = useMemo(
    () =>
      operations.filter((o) => {
        const q = search.toLowerCase();
        return (
          !q ||
          o.title.toLowerCase().includes(q) ||
          o.destination?.toLowerCase().includes(q) ||
          o.client?.name?.toLowerCase().includes(q)
        );
      }),
    [operations, search]
  );

  const byStage = useMemo(() => {
    const m = new Map<string, Operation[]>();
    stages.forEach((s) => m.set(s.key, []));
    filtered.forEach((o) => {
      if (!m.has(o.stage)) m.set(o.stage, []);
      m.get(o.stage)!.push(o);
    });
    return m;
  }, [filtered, stages]);

  const prevCountsRef = useRef<Record<string, number>>({});
  useEffect(() => {
    const counts: Record<string, number> = {};
    stages.forEach((st) => { counts[st.id] = operations.filter((o) => o.stage === st.key).length; });
    const prev = prevCountsRef.current;
    const flipped = Object.keys(counts).filter((id) => id in prev && (prev[id] === 0) !== (counts[id] === 0));
    prevCountsRef.current = counts;
    if (flipped.length) {
      setCollapseOverrides((cur) => {
        if (!flipped.some((id) => id in cur)) return cur;
        const next = { ...cur };
        flipped.forEach((id) => delete next[id]);
        try { localStorage.setItem("crm-operations-collapse-overrides", JSON.stringify(next)); } catch { /* */ }
        return next;
      });
    }
  }, [operations, stages]);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (isTeamMember && !canEdit) {
      e.preventDefault();
      toast.error(DENY_MESSAGE);
      return;
    }
    const h = (e.target as HTMLElement)?.getBoundingClientRect?.().height;
    if (h) setDraggedHeight(Math.round(h));
    requestAnimationFrame(() => setDraggedId(id));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, stageKey?: string) => {
    e.preventDefault();
    if (stageKey && draggedId) setDragOver((prev) => (prev?.stageKey === stageKey ? prev : { stageKey, targetId: null, before: false }));
    e.dataTransfer.dropEffect = "move";
  };

  const performMove = async (
    movedId: string,
    toStageKey: string,
    targetCardId: string | null,
    dropBefore: boolean
  ) => {
    const draggedId = movedId;
    const op = operations.find((o) => o.id === draggedId);
    if (!op) return;
    const fromStageKey = op.stage as string;
    const stageChanged = fromStageKey !== toStageKey;

    const targetList = (byStage.get(toStageKey) || []).map((o) => o.id);
    let sourceList: string[] | undefined;
    if (stageChanged) {
      sourceList = (byStage.get(fromStageKey) || []).map((o) => o.id).filter((id) => id !== draggedId);
    } else {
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

    await reorderOperations({
      movedId: draggedId,
      fromStage: fromStageKey as any,
      toStage: toStageKey as any,
      orderedTargetIds: targetList,
      orderedSourceIds: sourceList,
    });
  };

  // Reuso direto da lógica do drag and drop (mesma reordenação e mutação).
  const performDrop = async (toStageKey: string, targetCardId: string | null, dropBefore: boolean) => {
    if (!draggedId) return;
    await performMove(draggedId, toStageKey, targetCardId, dropBefore);
  };

  const moveTargets = useMemo(
    () =>
      stages.map((s) => ({
        id: s.key,
        name: s.name,
        disabled: isTeamMember ? !canStage('operations', s.id, 'edit') : false,
      })),
    [stages, isTeamMember, canStage]
  );

  const handleMoveToStage = async (op: Operation, toStageKey: string) => {
    if (isTeamMember && !canEdit) {
      toast.error(DENY_MESSAGE);
      return;
    }
    try {
      await performMove(op.id, toStageKey, null, false);
    } catch {
      toast.error("Não foi possível mover o card. Tente novamente.");
    }
  };

  const handleColumnDrop = async (e: React.DragEvent, stageKey: string) => {
    e.preventDefault();
    const id = draggedId;
    setDraggedId(null);
    setDragOver(null);
    if (id) await performMove(id, stageKey, null, false);
  };

  const handleCardDragOver = (e: React.DragEvent, stageKey: string, targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    setDragOver((prev) =>
      prev && prev.stageKey === stageKey && prev.targetId === targetId && prev.before === before
        ? prev
        : { stageKey, targetId, before }
    );
  };

  const handleCardDrop = async (e: React.DragEvent, stageKey: string, targetId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const before = dragOver?.before ?? true;
    const id = draggedId;
    setDraggedId(null);
    setDragOver(null);
    if (id) await performMove(id, stageKey, targetId, before);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">

      <KanbanToolbarSlot>
        <CrmSearchField value={search} onChange={setSearch} label="Buscar operações" />
        {canCreate && (
          <Button size="sm" className={`${crmCreateButtonClass} w-44`} onClick={() => openCreate(null)} title="Nova operação" aria-label="Nova operação">
            <Plus className="h-3.5 w-3.5" /> <span>Nova operação</span>
          </Button>
        )}
        <CrmMaximizeButton isMaximized={isMaximized} onClick={toggleMaximize} />
      </KanbanToolbarSlot>


      <div className="flex min-h-0 flex-1 flex-col">
        {isLoading ? (
          <div className="text-sm text-muted-foreground p-6 text-center">Carregando operações...</div>
        ) : (
          <KanbanScrollArea>
            <div
              className="flex h-full items-stretch gap-4"
              style={{ minWidth: "max-content" }}
            >
              {stages.map((stage, index) => {
                const ops = byStage.get(stage.key) || [];
                const tokens = getStageTokens(stage.color);
                const stageCanEdit = canStage('operations', stage.id, 'edit');
                const highlightStage = ops.some((operation) => operation.id === highlightedId);
                const collapsed = !highlightStage && isStageCollapsed(stage.id, ops.length);
                const placeholder = (
                  <div aria-hidden className="kanban-drop-placeholder rounded-lg bg-foreground/10 ring-1 ring-inset ring-foreground/10" style={{ height: draggedHeight }} />
                );
                return (
                  <div
                    key={stage.id}
                    onDragOverCapture={(e) => {
                      if (!draggedStageId) return;
                      e.preventDefault(); e.stopPropagation();
                      e.dataTransfer.dropEffect = "move";
                      if (stageDragOverId !== stage.id) setStageDragOverId(stage.id);
                    }}
                    onDropCapture={(e) => {
                      if (!draggedStageId) return;
                      e.preventDefault(); e.stopPropagation();
                      const from = stages.findIndex((s) => s.id === draggedStageId);
                      setDraggedStageId(null); setStageDragOverId(null);
                      if (from < 0 || from === index) return;
                      const ids = stages.map((s) => s.id);
                      const [m] = ids.splice(from, 1);
                      ids.splice(index, 0, m);
                      reorderStages(ids);
                    }}
                    onDragOver={(e) => handleDragOver(e, stage.key)}
                    onDrop={(e) => handleColumnDrop(e, stage.key)}
                    onDragEnd={() => { setDraggedId(null); setDragOver(null); setDraggedStageId(null); setStageDragOverId(null); }}
                    className={cn(stageDragOverId === stage.id && draggedStageId !== stage.id && "rounded-xl ring-2 ring-primary/60", draggedStageId === stage.id && "opacity-50", collapsed ? "w-11" : "w-[290px]", "flex h-full min-h-0 flex-shrink-0 flex-col transition-[width] duration-200 snap-center md:snap-align-none")}
                  >
                    {collapsed ? (
                      <button
                        type="button"
                        onClick={() => toggleCollapsed(stage.id, collapsed)}
                        title={`Expandir ${stage.name}`}
                        aria-label={`Expandir coluna ${stage.name}`}
                        className={cn(
                          "flex min-h-[14rem] w-11 flex-col items-center gap-3 self-start rounded-xl border py-3 text-foreground transition-colors hover:brightness-95",
                          tokens.bg, tokens.border,
                          dragOver?.stageKey === stage.key && "ring-2 ring-primary/50"
                        )}
                      >
                        <ChevronsLeftRight className="h-4 w-4 text-muted-foreground" />
                        <span className={cn("text-xs font-semibold [writing-mode:vertical-rl]", tokens.text)}>{stage.name}</span>
                        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">{ops.length}</span>
                      </button>
                    ) : (
                    <div className={cn("flex w-full max-h-full min-h-0 min-w-0 flex-col self-start rounded-xl border p-3", tokens.bg, tokens.border)}>
                      <div
                        className={cn("min-w-0 shrink-0", (!isTeamMember || canEdit) && "cursor-grab active:cursor-grabbing")}
                        draggable={!isTeamMember || canEdit}
                        title="Arraste para mudar a ordem da coluna"
                        onDragStart={(e) => {
                          if ((e.target as HTMLElement).closest("input,button")) { e.preventDefault(); return; }
                          e.stopPropagation();
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", stage.id);
                          setDraggedStageId(stage.id);
                        }}
                      >
                        <OperationStageColumnHeader
                          stage={stage}
                          count={ops.length}
                          onRename={(name) => updateStage({ id: stage.id, name })}
                          onChangeColor={(color) => updateStage({ id: stage.id, color })}
                          onDuplicate={() => duplicateStage(stage.id)}
                          onRequestDelete={() => setDeleteStageTarget({ id: stage.id, name: stage.name })}
                          canEdit={stageCanEdit}
                          onQuickAdd={index === 0 && canCreate ? () => openCreate(null) : undefined}
                          onCollapse={() => {
                            if (highlightStage) {
                              const next = new URLSearchParams(searchParams);
                              next.delete(HIGHLIGHT_OPERATION_PARAM);
                              setSearchParams(next, { replace: true });
                            }
                            toggleCollapsed(stage.id, collapsed);
                          }}
                        />
                      </div>
                      <div className="kanban-column-scroll -mx-1 min-h-0 min-w-0 flex-initial space-y-2.5 overflow-y-auto overscroll-contain px-1 py-1">
                        {ops.map((op) => {
                          const isIndicator = !!draggedId && dragOver?.stageKey === stage.key && dragOver?.targetId === op.id;
                          return (
                            <div
                              key={op.id}
                              ref={op.id === highlightedId ? highlightCardRef : undefined}
                              onDragOver={(e) => handleCardDragOver(e, stage.key, op.id)}
                              onDrop={(e) => handleCardDrop(e, stage.key, op.id)}
                              className={cn("space-y-2.5", draggedId === op.id && "hidden", op.id === highlightedId && "rounded-xl ring-2 ring-primary")}
                            >
                              {isIndicator && dragOver?.before && placeholder}
                              {op.id === highlightedId && <p className="px-2 pt-2 text-xs font-semibold text-primary">Cartão desta venda</p>}
                              <OperationCard
                                operation={op}
                                onClick={() => { setSelectedTab("overview"); setSelected(op); }}
                                onDragStart={handleDragStart}
                                canEdit={canEdit}
                                moveTargets={moveTargets}
                                currentStageId={stage.key}
                                showGenerateWallet={operationStageShowsWallet(stages, stage.key)}
                                onMoveToStage={(toStageKey) => handleMoveToStage(op, toStageKey)}
                              />
                              {isIndicator && !dragOver?.before && placeholder}
                            </div>
                          );
                        })}
                        {!!draggedId && dragOver?.stageKey === stage.key && dragOver.targetId === null && placeholder}
                        {ops.length === 0 && !(draggedId && dragOver?.stageKey === stage.key) && (
                          <div className="space-y-1 rounded-lg border-2 border-dashed border-muted-foreground/15 px-3 py-8 text-center text-xs text-muted-foreground/70">
                            <p className="font-medium text-muted-foreground">Nenhuma operação nesta etapa</p>
                            <p>Arraste um cartão até aqui para movê-lo.</p>
                          </div>
                        )}
                      </div>
                      {canCreate && (
                        <div className="mt-2 flex shrink-0 items-center gap-1" data-no-kanban-drag>
                          <button
                            type="button"
                            onClick={() => openCreate(index === 0 ? null : stage.key)}
                            aria-label={`Adicionar operação em ${stage.name}`}
                            className="flex h-8 flex-1 items-center gap-1.5 rounded-md px-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
                          >
                            <Plus className="h-4 w-4" /> Adicionar
                          </button>
                        </div>
                      )}
                    </div>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  const name = prompt("Nome da nova coluna");
                  if (name && name.trim()) createStage({ name: name.trim() });
                }}
                className="w-[290px] min-h-[14rem] self-start flex-shrink-0 rounded-xl border-2 border-dashed border-muted-foreground/20 hover:border-primary/40 hover:bg-muted/30 transition-colors flex flex-col items-center justify-center text-muted-foreground hover:text-primary p-3"

              >
                <Plus className="h-5 w-5 mb-1" />
                <span className="text-sm font-medium">Adicionar coluna</span>
              </button>
            </div>
          </KanbanScrollArea>
        )}
      </div>

      <CreateOperationDialog open={createOpen} onOpenChange={(o) => { setCreateOpen(o); if (!o) setCreateStageKey(null); }} targetStageKey={createStageKey} />
      <OperationDetailDialog
        operation={selected}
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
        defaultTab={selectedTab}
      />

      <AlertDialog
        open={!!deleteStageTarget}
        onOpenChange={(o) => !o && setDeleteStageTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir coluna "{deleteStageTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              As operações desta coluna serão movidas para a primeira coluna do funil.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteStageTarget) return;
                const first = stages[0];
                await deleteStage({
                  id: deleteStageTarget.id,
                  moveToStageKey: first?.key,
                });
                setDeleteStageTarget(null);
              }}
              className="bg-destructive text-destructive-foreground"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
