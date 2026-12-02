import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const sql = readdirSync("drizzle/migrations")
  .filter((f) => f.includes("calendar_sync_trips_followups"))
  .map((f) => readFileSync(`drizzle/migrations/${f}`, "utf8"))
  .join("\n");

describe("automatic Google sync for trips and follow-ups", () => {
  it("marks follow-ups and trips for Google by default", () => {
    expect(sql).toMatch(/followup_id IS NOT NULL OR NEW\.trip_id IS NOT NULL[\s\S]*sync_to_google := true/);
  });
  it("removes the Google copy when a trip is deleted or loses its date", () => {
    expect(sql).toMatch(/TG_OP = 'DELETE'[\s\S]*SET deleted_at = now\(\)/);
    expect(sql).toMatch(/NEW\.start_date IS NULL[\s\S]*SET deleted_at = now\(\)/);
  });
  it("does not show mirrored trips twice in the Agenda", () => {
    expect(readFileSync("src/hooks/useAgenda.ts", "utf8")).toContain('.is("trip_id", null)');
  });
});
