import { useId } from "react";
import { Archive, ChevronLeft, ChevronsLeftRight, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { ArchivedOpportunityRow } from "@/hooks/useOpportunityArchive";
import { firstArchiveOperation } from "@/lib/opportunityArchive";

type Props = {
  expanded: boolean;
  onToggle: () => void;
  rows: ArchivedOpportunityRow[];
  isLoading: boolean;
  hasError: boolean;
  hasNext: boolean;
  isLoadingMore: boolean;
  onMore: () => void;
  onRetry: () => void;
  onOpen: (opportunity: ArchivedOpportunityRow) => void;
  operationUrl: (operationId: string) => string;
};

export function ArchivedSalesColumn({
  expanded, onToggle, rows, isLoading, hasError, hasNext, isLoadingMore, onMore, onRetry, onOpen, operationUrl,
}: Props) {
  const bodyId = useId();
  return (
    <aside aria-label="Vendas arquivadas" className={expanded
      ? "h-full min-h-0 w-[290px] shrink-0 snap-center md:snap-align-none"
      : "h-full w-11 shrink-0 snap-center md:snap-align-none"}>
      <div className={expanded ? "flex max-h-full min-h-0 flex-col rounded-xl border bg-muted/35 p-3" : ""}>
        <button type="button" onClick={onToggle} aria-controls={bodyId} aria-expanded={expanded}
          aria-label={expanded ? "Recolher coluna Vendas arquivadas" : "Expandir coluna Vendas arquivadas"}
          className={expanded
            ? "flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-1 text-left text-sm font-semibold hover:bg-background/70"
            : "flex min-h-[14rem] w-11 flex-col items-center gap-3 rounded-xl border bg-muted/35 py-3 hover:bg-muted"}>
          {expanded ? <ChevronLeft aria-hidden className="h-4 w-4" /> : <ChevronsLeftRight aria-hidden className="h-4 w-4" />}
          <span className={expanded ? "" : "text-xs font-semibold [writing-mode:vertical-rl]"}>Vendas arquivadas</span>
        </button>
        <div id={bodyId} hidden={!expanded} className="min-h-0 overflow-y-auto overscroll-contain px-1 pb-1">
          {expanded && (
            <>
              <p className="my-2 text-xs text-muted-foreground">Vendas fechadas que já estão em Operações.</p>
              {isLoading && <p role="status" className="py-4 text-sm text-muted-foreground">Carregando vendas arquivadas…</p>}
              {hasError && (
                <div className="space-y-2 py-2">
                  <p role="status" className="text-xs text-muted-foreground">Não foi possível carregar o arquivo. Nenhuma venda foi alterada.</p>
                  <Button size="sm" variant="outline" onClick={onRetry}>Tentar novamente</Button>
                </div>
              )}
              {!isLoading && !hasError && !rows.length && (
                <p className="py-4 text-xs text-muted-foreground">Nenhuma venda arquivada nesta página.</p>
              )}
              <ul className="space-y-2">
                {rows.map((row) => {
                  const op = firstArchiveOperation(row);
                  if (!op) return null;
                  const name = row.client?.name || "Cliente";
                  return (
                    <li key={row.id} className="min-w-0 rounded-lg border bg-card p-2.5">
                      <button type="button" onClick={() => onOpen(row)} aria-label={`Ver oportunidade de ${name}`}
                        className="block w-full break-words rounded-sm text-left text-sm font-medium hover:underline">
                        {name}
                        <span className="block break-words text-xs font-normal text-muted-foreground">{row.destination}</span>
                      </button>
                      <Link to={operationUrl(op.id)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                        <ExternalLink className="h-3 w-3" aria-hidden /> Abrir operação
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {hasNext && (
                <Button type="button" size="sm" variant="outline" className="mt-3 w-full"
                  onClick={onMore} disabled={isLoadingMore}>{isLoadingMore ? "Carregando…" : "Ver mais vendas"}</Button>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
