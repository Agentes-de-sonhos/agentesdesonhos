import { describe, it, expect } from "vitest";
import { buildGoogleEventBody, deterministicGoogleEventId } from "../../supabase/functions/google-calendar-sync/pushOnly";
import { buildReturnUrl, normalizeOrigin } from "../../supabase/functions/_shared/googleOAuthReturn";
import { safeReturnPath, parseReturnStatus } from "@/lib/googleCalendarReturn";
import { readFileSync } from "node:fs";

describe("one-way Google sync", () => {
  it("uses a stable Google id per event so retries never duplicate", () => {
    const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
    expect(deterministicGoogleEventId(id)).toBe(deterministicGoogleEventId(id));
    expect(deterministicGoogleEventId(id)).toMatch(/^[a-v0-9]{5,1024}$/);
  });

  it("sends all-day events with an exclusive end date", () => {
    const body: any = buildGoogleEventBody({ id: "x", title: "Feira", event_date: "2026-12-10", event_time: null });
    expect(body.start).toEqual({ date: "2026-12-10" });
    expect(body.end).toEqual({ date: "2026-12-11" });
  });

  it("defaults timed events to one hour", () => {
    const body: any = buildGoogleEventBody({ id: "x", title: "Reunião", event_date: "2026-12-10", event_time: "23:30" });
    expect(body.start.dateTime).toBe("2026-12-10T23:30:00");
    expect(body.end.dateTime).toBe("2026-12-11T00:30:00");
  });

  it("never lists or imports Google events", () => {
    const src = readFileSync("supabase/functions/google-calendar-sync/pushOnly.ts", "utf8");
    expect(src).not.toMatch(/method:\s*"GET"[^\n]*\/events\?/);
    expect(src).not.toContain("calendars/primary");
    expect(src).not.toMatch(/from\("agency_events"\)\s*\.insert/);
  });
});

describe("OAuth return", () => {
  it("redirects to the return page and never to http hosts", () => {
    expect(buildReturnUrl("https://www.curtiviagens.com.br", "success")).toBe(
      "https://www.curtiviagens.com.br/google-calendar/retorno?status=success",
    );
    expect(normalizeOrigin("http://evil.com")).toBeNull();
    expect(normalizeOrigin("javascript:alert(1)")).toBeNull();
  });

  it("only accepts same-app relative return paths", () => {
    expect(safeReturnPath("//evil.com")).toBe("/agenda");
    expect(safeReturnPath("https://evil.com")).toBe("/agenda");
    expect(safeReturnPath("/agenda?x=1")).toBe("/agenda?x=1");
    expect(parseReturnStatus("weird")).toBe("error");
  });
});
