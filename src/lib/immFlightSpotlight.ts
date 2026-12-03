export const IMM_FLIGHT_HOME_PREVIEW_ID = "imm-passagens-v1";
export const IMM_FLIGHT_HOME_PREVIEW_HOST = "imm-passagens-v1.preview.local";
export const IMM_FLIGHT_HOME_PREVIEW_PATH = "/ads-briefing-preview/" + IMM_FLIGHT_HOME_PREVIEW_ID;
export const IMM_FLIGHT_RESULTS_PREVIEW_PATH = IMM_FLIGHT_HOME_PREVIEW_PATH + "/passagens-aereas";

// The editor can use a project preview URL or its embedded development runner.
const LOVABLE_IMM_PREVIEW_HOST = /^(?:id-)?preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9(?:\.lovable\.app|\.lovableproject(?:-dev)?\.com)$/;
const LOVABLE_EDITOR_RUNNER = /^(?:[a-z0-9-]+\.)+lovableproject(?:-dev)?\.com$/;
const IMM_OFFICIAL_HOSTS = ["immturismo.com.br", "www.immturismo.com.br"];

export function isImmFlightHomePreview(
  host: string, agencyHost: string, noindex: boolean, search = "", editorEmbed = false,
) {
  const projectPreview = LOVABLE_IMM_PREVIEW_HOST.test(host);
  const devRunner = LOVABLE_EDITOR_RUNNER.test(host);
  const local = ["localhost", "127.0.0.1"].includes(host);
  if (noindex && agencyHost === IMM_FLIGHT_HOME_PREVIEW_HOST) return projectPreview || devRunner || local;
  if (!IMM_OFFICIAL_HOSTS.includes(agencyHost)) return false;
  const target = new URLSearchParams(search).get("__agency_host");
  const inLovableFrame = editorEmbed && host.endsWith(".lovable.app");
  return projectPreview || ((devRunner || inLovableFrame || local) && IMM_OFFICIAL_HOSTS.includes(target || ""));
}

export type FlightMarket = "nacional" | "internacional";
export type FlightSpotlightRow = {
  id: string; market: FlightMarket; destination: string; airport: string; out: string;
  back: string; image: string; priceBrl?: number;
};

const br = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const monthLabel = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function flightSpotlightWindow(now = new Date()) {
  const parts = Object.fromEntries(br.formatToParts(now).map(p => [p.type, p.value]));
  const y = Number(parts.year), m = Number(parts.month) - 1;
  return {
    today: parts.year + "-" + parts.month + "-" + parts.day,
    months: Array.from({ length: 3 }, (_, i) => {
      const start = new Date(Date.UTC(y, m + i, 1));
      return { key: iso(start).slice(0, 7), label: monthLabel.format(start) };
    }),
    limit: iso(new Date(Date.UTC(y, m + 3, 1))),
  };
}

export function flightSpotlightRows(rows: readonly FlightSpotlightRow[], market: FlightMarket, now = new Date()) {
  const window = flightSpotlightWindow(now);
  return rows.filter(row => row.market === market && row.out >= window.today && row.out < window.limit)
    .sort((a, b) => a.out.localeCompare(b.out) || a.id.localeCompare(b.id));
}

export function pickFlightSpotlight(rows: readonly FlightSpotlightRow[], market: FlightMarket, now = new Date()) {
  const upcoming = flightSpotlightRows(rows, market, now);
  const picked = new Set<string>();
  for (const month of flightSpotlightWindow(now).months) {
    for (const row of upcoming.filter(r => r.out.startsWith(month.key)).slice(0, 2)) picked.add(row.id);
  }
  for (const row of upcoming) {
    if (picked.size >= 6) break;
    picked.add(row.id);
  }
  return upcoming.filter(row => picked.has(row.id)).slice(0, 6);
}

// Layout fixtures only; no RCA departures, stock, values or operational fields.
export function immSpotlightExamples(now = new Date()): FlightSpotlightRow[] {
  const local = [["Recife","rec"], ["Fortaleza","for"], ["Maceió","mcz"], ["Salvador","ssa"], ["Natal","nat"], ["Porto Seguro","bps"]];
  const abroad = [["Buenos Aires","aep"], ["Santiago","scl"], ["Cancún","cun"], ["Lisboa","lis"], ["Madri","mad"], ["Barcelona","bcn"]];
  const { months, today } = flightSpotlightWindow(now);
  return (["nacional","internacional"] as const).flatMap((market, mi) => (mi ? abroad : local).map(([destination, photo], i) => {
    const month = months[Math.floor(i / 2)].key;
    const day = i < 2 ? Math.max(Number(today.slice(-2)), 12 + (i % 2) * 8) : 12 + (i % 2) * 8;
    const out = month + "-" + String(day).padStart(2, "0");
    const backDate = new Date(out + "T12:00:00Z");
    backDate.setUTCDate(backDate.getUTCDate() + 7);
    return { id: "exemplo-" + mi + "-" + i, market, destination, airport: "GRU", out, back: iso(backDate), image: "/pilotos/voo-hotel/photos/" + photo + ".webp", priceBrl: mi ? 2350 + i * 160 : 890 + i * 75 };
  }));
}
