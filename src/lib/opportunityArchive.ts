export const ARCHIVE_SETTLE_MS = 3000;
export type ArchiveOperationLink = { id: string; created_at: string | null };
export type ArchiveEvidence = {
  id: string;
  stage_entered_at: string | null;
  linked_ops: ArchiveOperationLink[] | null;
};

export function firstArchiveOperation(row: ArchiveEvidence): ArchiveOperationLink | null {
  return [...(row.linked_ops ?? [])]
    .filter((op) => !!op.id && !!op.created_at && Number.isFinite(Date.parse(op.created_at)))
    .sort((a, b) => Date.parse(a.created_at!) - Date.parse(b.created_at!) || a.id.localeCompare(b.id))[0] ?? null;
}

export function opportunityArchiveReadyAt(row: ArchiveEvidence): number | null {
  const op = firstArchiveOperation(row);
  if (!op) return null;
  const closedAt = row.stage_entered_at ? Date.parse(row.stage_entered_at) : NaN;
  if (!Number.isFinite(closedAt)) return null;
  return Math.max(closedAt, Date.parse(op.created_at!)) + ARCHIVE_SETTLE_MS;
}

export function archivedOpportunityIds(rows: ArchiveEvidence[], now: number): Set<string> {
  return new Set(rows.flatMap((row) => {
    const date = opportunityArchiveReadyAt(row);
    return date !== null && date <= now ? [row.id] : [];
  }));
}

/** Quote punctuation for PostgREST's .or grammar, not just SQL's pattern. */
export function archiveSearchValue(raw: string): string | null {
  const term = raw.trim().replace(/[\u0000-\u001f\u007f]/g, "").replace(/[\\%_*]/g, "").slice(0, 100);
  return term ? `"*${term.replace(/"/g, '\\"')}*"` : null;
}
