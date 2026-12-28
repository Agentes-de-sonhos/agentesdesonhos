export const IMM_FLIGHT_HOME_PREVIEW_ID = "imm-passagens-v1";
export const IMM_FLIGHT_HOME_PREVIEW_HOST = "imm-passagens-v1.preview.local";
export const IMM_FLIGHT_HOME_PREVIEW_PATH = "/ads-briefing-preview/" + IMM_FLIGHT_HOME_PREVIEW_ID;
export const IMM_FLIGHT_RESULTS_PREVIEW_PATH = IMM_FLIGHT_HOME_PREVIEW_PATH + "/passagens-aereas";

// The editor can use a project preview URL or its embedded development runner.
const LOVABLE_IMM_PREVIEW_HOST = /^(?:id-)?preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9(?:\.lovable\.app|\.lovableproject(?:-dev)?\.com)$/;
const LOVABLE_EDITOR_RUNNER = /^(?:[a-z0-9-]+\.)+lovableproject(?:-dev)?\.com$/;
const IMM_OFFICIAL_HOSTS = ["immturismo.com.br", "www.immturismo.com.br"];
const JU_OFFICIAL_HOSTS = ["destinoscomaju.com.br", "www.destinoscomaju.com.br"];
const NEW_FLIGHT_AGENCIES = {
  mundo: { name: "O Mundo em Cores", hosts: ["omundoemcores.com.br", "www.omundoemcores.com.br"] },
  dreamTrip: { name: "Dream Trip Viagens", hosts: [] },
  blessing: { name: "Blessingtravel", hosts: [] },
  viajeNaMagia: { name: "Viaje na Magia Turismo", hosts: ["viajenamagia.com.br", "www.viajenamagia.com.br"] },
  requinte: { name: "Requinte Turismo", hosts: ["requinteturismo.com.br", "www.requinteturismo.com.br"] },
  je: { name: "JE VIAGENS", hosts: ["jeviagens.tur.br", "www.jeviagens.tur.br"] },
  curti: { name: "Curti Viagens", hosts: ["curtiviagens.com.br", "www.curtiviagens.com.br"] },
  innovati: { name: "Innovati Travel", hosts: ["innovati.tur.br", "www.innovati.tur.br"] },
  bagagem: { name: "Bagagem na Mão", hosts: ["bagagemnamao.com.br", "www.bagagemnamao.com.br"] },
  pristur: { name: "Pristur", hosts: ["pristur.com.br", "www.pristur.com.br"] },
  karibu: { name: "Karibu Viagens", hosts: ["kaributurismo.com.br", "www.kaributurismo.com.br"] },
  bardelli: { name: "Bardelli Viagens", hosts: ["bardelliviagens.com.br", "www.bardelliviagens.com.br"] },
} as const;

export type AdditionalFlightAgency = keyof typeof NEW_FLIGHT_AGENCIES;
export type FlightAgency = "imm" | "ju" | AdditionalFlightAgency;

export function additionalFlightAgencyForHost(host?: string | null): AdditionalFlightAgency | undefined {
  const hostname = host?.toLowerCase() ?? "";
  return (Object.keys(NEW_FLIGHT_AGENCIES) as AdditionalFlightAgency[]).find(key =>
    (NEW_FLIGHT_AGENCIES[key].hosts as readonly string[]).includes(hostname));
}

export function flightAgencyName(agency: FlightAgency) {
  if (agency === "imm") return "IMM Turismo";
  if (agency === "ju") return "Destinos com a Ju";
  return NEW_FLIGHT_AGENCIES[agency].name;
}

export function isDestinosJuFlightHost(host?: string | null) {
  return JU_OFFICIAL_HOSTS.includes(host?.toLowerCase() ?? "");
}

export function canSubmitFlightForAgency(agency: FlightAgency, host: string, sample?: boolean) {
  if (sample) return false;
  if (agency === "imm") return IMM_OFFICIAL_HOSTS.includes(host.toLowerCase());
  if (agency === "ju") return JU_OFFICIAL_HOSTS.includes(host.toLowerCase());
  return additionalFlightAgencyForHost(host) === agency;
}


export function isImmFlightHomePreview(
  host: string, agencyHost: string, noindex: boolean, search = "", editorEmbed = false,
) {
  const projectPreview = LOVABLE_IMM_PREVIEW_HOST.test(host);
  const devRunner = LOVABLE_EDITOR_RUNNER.test(host);
  const local = ["localhost", "127.0.0.1"].includes(host);
  if (noindex && agencyHost === IMM_FLIGHT_HOME_PREVIEW_HOST) return projectPreview || devRunner || local;
  // Official IMM site: the flight showcase is live for every visitor.
  return IMM_OFFICIAL_HOSTS.includes(agencyHost);
}

/** Home and results paths: preview fixture paths inside the technical preview, root paths on the official site. */
export function immFlightPaths(pathname: string) {
  const preview = pathname.startsWith(IMM_FLIGHT_HOME_PREVIEW_PATH);
  return preview
    ? { home: IMM_FLIGHT_HOME_PREVIEW_PATH, results: IMM_FLIGHT_RESULTS_PREVIEW_PATH }
    : { home: "/", results: "/passagens-aereas" };
}

export type FlightMarket = "nacional" | "internacional";
export type FlightSpotlightRow = {
  id: string; market: FlightMarket; destination: string; destinationAirport?: string; airport: string; origin?: string; airline?: string; out: string;
  back: string; returnDeparture?: string; returnArrival?: string; image: string; priceBrl?: number; estimated?: boolean; sample?: boolean;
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

export const RIO_FLIGHT_ORIGIN = "RIO";
export const RIO_AIRPORTS: readonly string[] = ["GIG", "SDU"];

export function matchesFlightOrigin(row: Pick<FlightSpotlightRow, "airport">, origin: string) {
  if (!origin) return true;
  return origin === RIO_FLIGHT_ORIGIN ? RIO_AIRPORTS.includes(row.airport) : row.airport === origin;
}

export function pickRioFlightSpotlight(rows: readonly FlightSpotlightRow[], market: FlightMarket, now = new Date()) {
  const rioRows = rows.filter(row => matchesFlightOrigin(row, RIO_FLIGHT_ORIGIN));
  const spotlight = pickFlightSpotlight(rioRows, market, now);
  // If the next three months have no flights, show the next available Rio flights.
  // Never substitute another city just to fill the homepage gallery.
  return spotlight.length ? spotlight : futureFlightRows(rioRows, market, now).slice(0, 6);
}

const airports: Record<string, string> = {"GRU":"Guarulhos","CGH":"Congonhas","VCP":"Campinas","SJP":"São José do Rio Preto","RAO":"Ribeirão Preto","GIG":"Galeão","SDU":"Santos Dumont","SSA":"Salvador","FOR":"Fortaleza","BSB":"Brasília","VIX":"Vitória","GYN":"Goiânia","CNF":"Belo Horizonte","REC":"Recife","CWB":"Curitiba","POA":"Porto Alegre"};
const cities: Record<string, string> = {"REC":"Recife","FOR":"Fortaleza","BPS":"Porto Seguro","SSA":"Salvador","NAT":"Natal","MCZ":"Maceió","SCL":"Santiago","BCN":"Barcelona","MAD":"Madri","CUN":"Cancún","PUJ":"Punta Cana","IGU":"Foz do Iguaçu","POA":"Porto Alegre","AJU":"Aracaju","AEP":"Buenos Aires","EZE":"Buenos Aires","NVT":"Navegantes","JPA":"João Pessoa","JJD":"Jericoacoara","CLV":"Caldas Novas","USH":"Ushuaia","PMW":"Palmas","BRC":"Bariloche","SDU":"Rio de Janeiro","GIG":"Rio de Janeiro","IOS":"Ilhéus","MDZ":"Mendoza","FLN":"Florianópolis","BYO":"Bonito","MCO":"Orlando","MAO":"Manaus","AUA":"Aruba","LAX":"Los Angeles","LIS":"Lisboa","CFB":"Cabo Frio","CMN":"Casablanca","FCO":"Roma","LIM":"Lima","FEN":"Fernando de Noronha"};

export function futureFlightRows(rows: readonly FlightSpotlightRow[], market: FlightMarket, now = new Date()) {
  const { today } = flightSpotlightWindow(now);
  return rows.filter(r => r.market === market && r.out >= today)
    .sort((a,b) => a.out.localeCompare(b.out) || a.id.localeCompare(b.id));
}
export function flightSearchMonths(rows: readonly FlightSpotlightRow[]) {
  return [...new Set(rows.map(row => row.out.slice(0,7)))].sort().map(key => ({
    key, label: monthLabel.format(new Date(key + "-01T12:00:00Z")),
  }));
}
function realDate(s: unknown): s is string {
  if(typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = new Date(s+"T12:00:00Z");
  return Number.isFinite(t.valueOf()) && iso(t) === s;
}
export function parseImmLocalCatalog(input: unknown, fxRate?: number): FlightSpotlightRow[] {
  if (!Array.isArray(input) || !input.length || input.length > 10000) throw new Error("Catálogo inválido.");
  const ratesOk = typeof fxRate === "number" && fxRate > 0 && fxRate < 100;
  const ids = new Set<string>();
  const rows: FlightSpotlightRow[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") throw new Error("Saída inválida.");
    const {id, o, d, out, back, market, total, currency, air, returnDeparture, returnArrival} = item;
    if (!Number.isSafeInteger(id) || id < 0 || ids.has(String(id)) || typeof o !== "string" || typeof d !== "string" || !Object.prototype.hasOwnProperty.call(airports,o) || !Object.prototype.hasOwnProperty.call(cities,d)
     || (returnDeparture !== undefined && (typeof returnDeparture !== "string" || !Object.prototype.hasOwnProperty.call(cities, returnDeparture)))
     || (returnArrival !== undefined && (typeof returnArrival !== "string" || !Object.prototype.hasOwnProperty.call(airports, returnArrival)))
     || !realDate(out) || !realDate(back) || out > back || !["BRL","USD"].includes(market)
     || (currency === null ? total !== null : currency !== market || !Number.isFinite(total) || total <= 0 || total > 1000000)) {
      throw new Error("Saída inválida.");
    }
    ids.add(String(id));
    if (item.seats === 0 || item.available === false) continue;
    const key = ({ EZE:"AEP", GIG:"SDU" } as Record<string,string>)[d] ?? d;
    const converted = currency === "USD" && ratesOk && typeof total === "number"
      ? Number((BigInt(Math.round(total * 100)) * BigInt(Math.round(fxRate * 1e6)) * 10350n + 5_000_000_000n) / 10_000_000_000n) / 100
      : undefined;
    rows.push({id:String(id),market:market === "BRL" ? "nacional" : "internacional",
      airport:o, origin:airports[o], destination:cities[d], destinationAirport:d, out, back, returnDeparture, returnArrival,
      airline: typeof air === "string" && /^[\p{L}\p{N} .+&'()-]{1,40}$/u.test(air) ? air : undefined,
      image: key === "FEN" ? "" : "/pilotos/voo-hotel/photos/" + (key === "POA" ? "poa-orla-32635584" : key === "CLV" ? "clv-lago-corumba" : key.toLowerCase()) + ".webp",
      priceBrl: currency === "BRL" ? total : converted, estimated: converted != null});
  }
  return rows;
}
// Latest verified official closing rate available for the preview; never use it after seven days.
const IMM_VERIFIED_PTAX = { date: "2026-12-03", rate: 5.6065 };
export async function lookupImmPtAX(now = new Date()): Promise<number | undefined> {
  const { today } = flightSpotlightWindow(now);
  const oldest = iso(new Date(Date.parse(today + "T12:00:00Z") - 7 * 864e5));
  const isFresh = (row: { date: string; rate: number }) =>
    realDate(row.date) && row.date >= oldest && row.date <= today && row.rate > 0 && row.rate < 100;
  const candidates = [IMM_VERIFIED_PTAX];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const resp = await fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/10?formato=json", { signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (resp.ok) {
      const raw: unknown = await resp.json();
      if (Array.isArray(raw)) {
        candidates.unshift(...raw.map(x => ({ date: String(x?.data).split("/").reverse().join("-"), rate: Number(x?.valor) })));
      }
    }
  } catch {
    // The reference snapshot covers brief outages, but is never a live quote.
  } finally {
    clearTimeout(timeout);
  }
  return candidates.filter(isFresh).sort((a,b) => b.date.localeCompare(a.date))[0]?.rate;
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
    return { id: "exemplo-" + mi + "-" + i, market, destination, airport: "GRU", out, back: iso(backDate), image: "/pilotos/voo-hotel/photos/" + photo + ".webp", sample: true };
  }));
}
