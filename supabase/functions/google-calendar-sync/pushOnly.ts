// One-way sync: Agentes de Sonhos -> Google, into a dedicated secondary
// calendar ("Agentes de Sonhos") created by the app. Nothing is ever read
// from or written to the user's personal calendars; only events explicitly
// marked `sync_to_google` are sent, and only their own linked copy is updated
// or removed. Mappings created by the legacy two-way engine (origin='google')
// are never touched.

const API = "https://www.googleapis.com/calendar/v3";
export const APP_CALENDAR_NAME = "Agentes de Sonhos";
const DEFAULT_TZ = "America/Sao_Paulo";

type FetchGoogle = (url: string, init?: RequestInit) => Promise<Response>;

/** Deterministic Google event id (base32hex) so a retried insert never duplicates. */
export function deterministicGoogleEventId(agencyEventId: string): string {
  return `ads${agencyEventId.replace(/-/g, "").toLowerCase()}`;
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

function hhmmss(t: string): string {
  const [h = "00", mi = "00", s = "00"] = t.split(":");
  return `${h.padStart(2, "0")}:${mi.padStart(2, "0")}:${s.padStart(2, "0").slice(0, 2)}`;
}

/** Builds the minimal Google payload for a platform event. */
export function buildGoogleEventBody(ev: any): Record<string, unknown> {
  const tz = ev.time_zone || DEFAULT_TZ;
  const location = ev.location || [ev.location_address, ev.location_city].filter(Boolean).join(", ") || undefined;
  const description = [ev.description, ev.event_url].filter(Boolean).join("\n\n") || undefined;
  const base: Record<string, unknown> = {
    summary: ev.title || "Compromisso",
    description,
    location,
    extendedProperties: { private: { ads_event_id: ev.id } },
  };
  if (!ev.event_time || ev.all_day) {
    const endDay = ev.end_date && ev.end_date >= ev.event_date ? ev.end_date : ev.event_date;
    return { ...base, start: { date: ev.event_date }, end: { date: addDays(endDay, 1) } };
  }
  const start = `${ev.event_date}T${hhmmss(ev.event_time)}`;
  let end: string;
  if (ev.end_time) {
    end = `${ev.end_date || ev.event_date}T${hhmmss(ev.end_time)}`;
    if (end <= start) end = "";
  } else end = "";
  if (!end) {
    const [h, mi] = hhmmss(ev.event_time).split(":").map(Number);
    const total = h * 60 + mi + 60;
    const day = total >= 1440 ? addDays(ev.event_date, 1) : ev.event_date;
    const mm = total % 1440;
    end = `${day}T${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}:00`;
  }
  return { ...base, start: { dateTime: start, timeZone: tz }, end: { dateTime: end, timeZone: tz } };
}

async function resolveAppCalendar(supabase: any, userId: string, fetchGoogle: FetchGoogle): Promise<string | null> {
  const { data: row } = await supabase
    .from("google_calendar_app_calendars").select("calendar_id").eq("user_id", userId).maybeSingle();
  if (row?.calendar_id) {
    const res = await fetchGoogle(`${API}/calendars/${encodeURIComponent(row.calendar_id)}?fields=id`);
    await res.text().catch(() => "");
    if (res.ok) return row.calendar_id;
    if (res.status !== 404 && res.status !== 403) throw new Error(`app-calendar-check status=${res.status}`);
  }
  const res = await fetchGoogle(`${API}/calendars`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ summary: APP_CALENDAR_NAME, timeZone: DEFAULT_TZ, description: "Compromissos enviados pela plataforma Agentes de Sonhos." }),
  });
  if (!res.ok) {
    console.warn(`[calendar-push] app-calendar-create-failed status=${res.status} body=${(await res.text()).slice(0, 200)}`);
    return null;
  }
  const cal = await res.json();
  await supabase.from("google_calendar_app_calendars")
    .upsert({ user_id: userId, calendar_id: cal.id, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  console.log(`[calendar-push] app-calendar-created user=${userId}`);
  return cal.id as string;
}

export interface PushOnlyResult {
  calendar_id: string | null;
  pushed_created: number;
  pushed_updated: number;
  pushed_skipped: number;
  deleted_google: number;
  delete_errors: number;
  push_errors: Array<{ event_id: string; status?: number; error: string }>;
  skip_summary: Record<string, number>;
}

export async function runPushOnly(supabase: any, userId: string, fetchGoogle: FetchGoogle): Promise<PushOnlyResult> {
  const r: PushOnlyResult = {
    calendar_id: null, pushed_created: 0, pushed_updated: 0, pushed_skipped: 0,
    deleted_google: 0, delete_errors: 0, push_errors: [], skip_summary: {},
  };
  const skip = (reason: string) => { r.pushed_skipped++; r.skip_summary[reason] = (r.skip_summary[reason] || 0) + 1; };

  const appCal = await resolveAppCalendar(supabase, userId, fetchGoogle);
  r.calendar_id = appCal;

  const { data: mappings, error: mapErr } = await supabase
    .from("google_calendar_sync")
    .select("id, agency_event_id, google_event_id, google_calendar_id, last_synced_at")
    .eq("user_id", userId).eq("origin", "local").is("deleted_at", null).limit(2000);
  if (mapErr) throw new Error(`mapping-fetch-failed: ${mapErr.message}`);
  const byEvent = new Map<string, any>((mappings || []).map((m: any) => [m.agency_event_id, m]));

  const since = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
  const { data: marked, error: evErr } = await supabase
    .from("agency_events").select("*")
    .eq("user_id", userId).eq("sync_to_google", true).is("deleted_at", null)
    .gte("event_date", since).order("event_date").limit(500);
  if (evErr) throw new Error(`events-fetch-failed: ${evErr.message}`);
  const markedIds = new Set((marked || []).map((e: any) => e.id));

  const nowIso = () => new Date().toISOString();
  const saveMapping = async (ev: any, googleEventId: string, calId: string, existing?: any) => {
    const fields = {
      google_event_id: googleEventId, google_calendar_id: calId, last_synced_at: nowIso(),
      local_updated_at_at_sync: ev.updated_at, sync_direction: "push", origin: "local", deleted_at: null,
    };
    if (existing) await supabase.from("google_calendar_sync").update(fields).eq("id", existing.id);
    else await supabase.from("google_calendar_sync").insert({ user_id: userId, agency_event_id: ev.id, ...fields });
  };

  const insertInto = async (ev: any, calId: string, existing?: any) => {
    const gid = deterministicGoogleEventId(ev.id);
    const body = buildGoogleEventBody(ev);
    let res = await fetchGoogle(`${API}/calendars/${encodeURIComponent(calId)}/events`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, id: gid }),
    });
    if (res.status === 409) {
      // Already sent before (retry/reconnect): update the same copy instead of duplicating.
      await res.text().catch(() => "");
      res = await fetchGoogle(`${API}/calendars/${encodeURIComponent(calId)}/events/${gid}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, status: "confirmed" }),
      });
    }
    if (!res.ok) {
      r.push_errors.push({ event_id: ev.id, status: res.status, error: (await res.text()).slice(0, 200) });
      return;
    }
    await res.text().catch(() => "");
    await saveMapping(ev, gid, calId, existing);
    r.pushed_created++;
  };

  for (const ev of marked || []) {
    const m = byEvent.get(ev.id);
    if (!m) {
      if (!appCal) { skip("reconnect_required_for_app_calendar"); continue; }
      await insertInto(ev, appCal);
      continue;
    }
    const calId = m.google_calendar_id || "primary";
    if (m.last_synced_at && ev.updated_at && new Date(ev.updated_at) <= new Date(m.last_synced_at)) { skip("unchanged"); continue; }
    const res = await fetchGoogle(`${API}/calendars/${encodeURIComponent(calId)}/events/${encodeURIComponent(m.google_event_id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(buildGoogleEventBody(ev)),
    });
    if (res.ok) { await res.text().catch(() => ""); await saveMapping(ev, m.google_event_id, calId, m); r.pushed_updated++; continue; }
    const txt = (await res.text()).slice(0, 200);
    if ((res.status === 404 || res.status === 410 || res.status === 403) && appCal) {
      // Linked copy gone or in a calendar the new grant cannot reach: recreate it in the app calendar.
      await insertInto(ev, appCal, m);
      continue;
    }
    if (res.status === 403) { skip("legacy_calendar_copy"); continue; }
    r.push_errors.push({ event_id: ev.id, status: res.status, error: txt });
  }

  // Unmarked or deleted on the platform: remove only the linked copy.
  for (const m of mappings || []) {
    if (markedIds.has(m.agency_event_id)) continue;
    const { data: ev } = await supabase.from("agency_events")
      .select("id, deleted_at, sync_to_google, event_date").eq("id", m.agency_event_id).maybeSingle();
    if (ev && !ev.deleted_at && ev.sync_to_google) continue; // marked but outside window
    const calId = m.google_calendar_id || "primary";
    const res = await fetchGoogle(`${API}/calendars/${encodeURIComponent(calId)}/events/${encodeURIComponent(m.google_event_id)}`, { method: "DELETE" });
    await res.text().catch(() => "");
    if (res.ok || res.status === 404 || res.status === 410) {
      await supabase.from("google_calendar_sync").update({ deleted_at: nowIso(), last_synced_at: nowIso() }).eq("id", m.id);
      r.deleted_google++;
    } else if (res.status === 403) {
      skip("legacy_calendar_copy");
    } else {
      r.delete_errors++;
    }
  }
  return r;
}
