import { firstArchiveOperation, opportunityArchiveReadyAt, type ArchiveEvidence } from "@/lib/opportunityArchive";

/** While the local confirmation is open, the same card can't appear in both columns. */
export function visibleArchivedSaleIds(rows: ArchiveEvidence[], heldId?: string | null): Set<string> {
  return new Set(rows.filter((row) => row.id !== heldId && opportunityArchiveReadyAt(row) !== null)
    .map((row) => row.id));
}

export const HIGHLIGHT_OPERATION_PARAM = "highlightOperation";
type ClosedEvidence = ArchiveEvidence & { stage?: string | null };

/** Do not celebrate a new operations card until the closing actually persisted. */
export function getConfirmedOperation(evidence: ClosedEvidence | null, expectedId?: string | null): string | null {
  if (!evidence || evidence.stage !== "closed") return null;
  const operation = firstArchiveOperation(expectedId ? {
    ...evidence, linked_ops: evidence.linked_ops?.filter((row) => row.id === expectedId) ?? [],
  } : evidence);
  return operation?.id ?? null;
}

/** The Operations board recognizes this as a visual highlight, never a detail deep link. */
export function operationsBoardFocusUrl(base: string, id: string): string {
  const [path, query = ""] = base.split("?", 2);
  const params = new URLSearchParams(query);
  params.delete("operation");
  params.delete("new");
  params.set(HIGHLIGHT_OPERATION_PARAM, id);
  return path + "?" + params.toString();
}
