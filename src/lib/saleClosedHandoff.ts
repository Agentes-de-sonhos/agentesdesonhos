import { firstArchiveOperation, type ArchiveEvidence } from "@/lib/opportunityArchive";

export const SALE_CLOSED_HANDOFF_MS = 4500;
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
