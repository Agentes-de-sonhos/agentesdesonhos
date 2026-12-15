import { useEffect, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Opportunity } from "@/types/crm";
import { archiveSearchValue, opportunityArchiveReadyAt, type ArchiveEvidence } from "@/lib/opportunityArchive";

const ARCHIVE_PAGE_SIZE = 30;
const RELATION = "linked_ops:operations!operations_opportunity_id_fkey!inner(id,created_at)";
export type ArchivedOpportunityRow = Opportunity & ArchiveEvidence;

export function useArchiveEvidence({ ownerId, userId, currentClosedIds, enabled }: {
  ownerId: string | null; userId: string | undefined; currentClosedIds: string[]; enabled: boolean;
}) {
  return useQuery({
    queryKey: ["operations", "opportunity-archive-evidence", ownerId, userId, currentClosedIds],
    enabled: enabled && !!ownerId && !!userId && currentClosedIds.length > 0,
    staleTime: 15_000,
    queryFn: async (): Promise<ArchiveEvidence[]> => {
      // Use the persisted status and existence of a real, agency-scoped operation.
      // Optimistic moves and opportunities without an operation must stay in Fechado.
      const chunks = Array.from({ length: Math.ceil(currentClosedIds.length / 100) },
        (_, i) => currentClosedIds.slice(i * 100, i * 100 + 100));
      const out = await Promise.all(chunks.map(async (ids) => {
        const { data, error } = await supabase.from("opportunities")
          .select(`id,stage_entered_at,${RELATION}`)
          .eq("user_id", ownerId!).eq("linked_ops.user_id", ownerId!)
          .eq("stage", "closed").in("id", ids);
        if (error) throw error;
        return (data ?? []) as unknown as ArchiveEvidence[];
      }));
      return out.flat();
    },
  });
}

export function useArchiveClock(rows: ArchiveEvidence[]) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const actual = Date.now();
    if (now !== actual && rows.some((row) => {
      const ready = opportunityArchiveReadyAt(row);
      return ready !== null && ready > now && ready <= actual;
    })) { setNow(actual); return; }
    const future = rows.map(opportunityArchiveReadyAt).filter((value): value is number => value !== null && value > actual);
    if (future.length === 0) return;
    const timeout = window.setTimeout(() => setNow(Date.now()), Math.min(...future) - actual + 20);
    return () => window.clearTimeout(timeout);
  }, [now, rows]);
  return now;
}

export function useArchivedOpportunities({ ownerId, userId, closedStageIds, open, search }: {
  ownerId: string | null; userId: string | undefined; closedStageIds: string[]; open: boolean; search: string;
}) {
  const preparedSearch = archiveSearchValue(search);
  return useInfiniteQuery({
    queryKey: ["operations", "opportunity-archive-pages", ownerId, userId, closedStageIds, preparedSearch],
    initialPageParam: 0,
    enabled: open && !!ownerId && !!userId && closedStageIds.length > 0,
    staleTime: 15_000,
    queryFn: async ({ pageParam }): Promise<ArchivedOpportunityRow[]> => {
      let query = supabase.from("opportunities")
        .select(`*,client:clients(*),${RELATION},matched_client:clients()`)
        .eq("user_id", ownerId!).eq("linked_ops.user_id", ownerId!)
        .eq("stage", "closed")
        .or(`stage_id.is.null,stage_id.in.(${closedStageIds.join(",")})`);
      if (preparedSearch) {
        query = query.ilike("matched_client.name", preparedSearch.slice(1, -1))
          .or(`destination.ilike.${preparedSearch},matched_client.not.is.null`);
      }
      // Fetch recent candidates too. The time-based projection also covers
      // confirmations already returned while the column is expanded.
      const { data, error } = await query
        .order("stage_entered_at", { ascending: false }).order("id", { ascending: false })
        .range(pageParam, pageParam + ARCHIVE_PAGE_SIZE - 1);
      if (error) throw error;
      return (data ?? []) as unknown as ArchivedOpportunityRow[];
    },
    getNextPageParam: (lastPage, _all, lastOffset) =>
      lastPage.length === ARCHIVE_PAGE_SIZE ? lastOffset + ARCHIVE_PAGE_SIZE : undefined,
  });
}
