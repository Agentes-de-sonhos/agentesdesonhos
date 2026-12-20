import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronDown, CreditCard, MapPin, Plane, Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  flightAgencyName, flightSearchMonths, flightSpotlightWindow, futureFlightRows, immSpotlightExamples, pickFlightSpotlight,
  matchesFlightOrigin, pickRioFlightSpotlight, RIO_FLIGHT_ORIGIN, RIO_AIRPORTS,
  lookupImmPtAX, parseImmLocalCatalog, immFlightPaths, IMM_FLIGHT_HOME_PREVIEW_PATH, IMM_FLIGHT_RESULTS_PREVIEW_PATH,
  type FlightMarket, type FlightSpotlightRow,
} from "@/lib/immFlightSpotlight";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { ImmFlightPhotoCredits, InlineFlightPhotoCredit } from "./ImmFlightPhotoCredits";
import type { FlightAgency } from "@/lib/immFlightSpotlight";
import ImmFlightRequestDialog from "./ImmFlightRequestDialog";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const day = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const fmt = (s: string) => day.format(new Date(s + "T12:00:00Z"));
const cardDate = (iso: string, showFullYear = false) => {
  const [year, month, day] = iso.split("-");
  return [day, month, showFullYear ? year : year.slice(-2)].join("/");
};
const action = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
const arrow = "absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white text-slate-950 shadow-md hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const select = "min-h-12 w-full min-w-0 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm [&>option]:text-slate-950";
function FlightSearchSelect({ label, icon, value, onChange, allLabel, children }: {
  label: string; icon: ReactNode; value: string; onChange: (value: string) => void; allLabel: string; children: ReactNode;
}) {
  return (
    <div className="relative min-w-0">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-primary">{icon}</span>
      <select aria-label={label} className={select + (value ? " text-slate-950" : " text-transparent")} value={value} onChange={e=>onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {children}
      </select>
      {!value && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-9 flex items-center font-medium text-slate-950 sm:text-sm">{label}</span>}
      <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-600" />
    </div>
  );
}
let previewCatalog: FlightSpotlightRow[] | null = null;
let publicCatalog: Promise<FlightSpotlightRow[]> | null = null;

function loadRcaPublicCatalog() {
  if (!publicCatalog) {
    publicCatalog = (async () => {
      const { default: raw } = await import("@/data/imm/rca-current-public.json");
      const next = parseImmLocalCatalog(raw);
      const rate = next.some(row => row.market === "internacional")
        ? await lookupImmPtAX().catch(() => undefined) : undefined;
      return rate ? parseImmLocalCatalog(raw, rate) : next;
    })().catch(error => {
      publicCatalog = null;
      throw error;
    });
  }
  return publicCatalog;
}

export function FlightCard({ row, full, onRequest }: { row: FlightSpotlightRow; full: boolean; onRequest: (row: FlightSpotlightRow, trigger: HTMLButtonElement) => void }) {
  const showInstallments = !full && !row.sample && row.priceBrl != null && Number.isFinite(row.priceBrl) && row.priceBrl > 0;
  const content = <>
    <div className="relative aspect-[16/9] shrink-0 overflow-hidden bg-slate-50">
      {row.image ? <img src={row.image} alt="" width={400} height={220} loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" /> : <div aria-hidden className="grid h-full place-items-center bg-primary/10 text-primary"><Plane size={32} /></div>}
      {full && row.image && <ImmFlightPhotoCredits images={[row.image]} onPhoto />}
    </div>
    <div className={"flex flex-1 flex-col " + (full ? "p-5" : "p-4")}>
      <h3 className="text-lg font-semibold leading-snug text-slate-950">{row.destination}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600"><Plane size={14} aria-hidden /> Saída de {row.origin || "Guarulhos"} ({row.airport})</p>
      {row.airline && <p className="mt-1 text-xs text-slate-600">Companhia: {row.airline}</p>}
      <div className="my-3 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
        <div><span className="block">Ida</span>{row.sample ? <span className="font-semibold">Sob consulta</span> : <time dateTime={row.out} className="whitespace-nowrap font-semibold tabular-nums">{cardDate(row.out)}</time>}</div>
        <div><span className="block">Volta</span>{row.sample ? <span className="font-semibold">Sob consulta</span> : <time dateTime={row.back} className="whitespace-nowrap font-semibold tabular-nums">{cardDate(row.back, row.out.slice(0, 4) !== row.back.slice(0, 4))}</time>}</div>
      </div>
      {(row.returnDeparture || row.returnArrival) && <p className="mb-2 text-xs text-slate-600">Volta: {row.returnDeparture || row.destinationAirport} → {row.returnArrival || row.airport}</p>}
      {showInstallments ? <>
        {row.estimated && <p className="text-xs font-medium text-slate-600">Parcela estimada</p>}
        <p className="text-lg font-semibold text-slate-950">10x de {money.format(row.priceBrl! / 10)}</p>
        <p className="text-xs text-slate-600">{row.estimated ? "Total estimado" : "Total"}: {money.format(row.priceBrl!)} por pessoa, com taxas.</p>
      </> : <>
        <p className="text-base font-semibold text-slate-950">{row.priceBrl == null ? "Aéreo sob consulta" : money.format(row.priceBrl)}</p>
        <p className="text-xs text-slate-600">{row.priceBrl == null ? "Consulte valores e disponibilidade" : row.estimated ? "Estimativa do aéreo por pessoa, com taxas" : "Aéreo por pessoa, com taxas"}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><CreditCard size={14} aria-hidden /> Consulte pagamento em até 10×</p>
      </>}
      {full && <p className="mt-2 text-xs leading-relaxed text-slate-600"><strong>Tarifa exclusiva em pacote.</strong> Hospedagem e traslados cotados à parte.</p>}
      <div className="relative z-20 mt-2 empty:hidden [&>p]:border-0 [&>p]:p-0">
        <InlineFlightPhotoCredit image={row.image} />
      </div>
      <div className="mt-auto pt-4">
        <span aria-hidden="true" className="flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-2 py-2 text-center text-xs font-semibold text-primary-foreground">Solicitar cotação de voo + hotel <ArrowRight size={14} aria-hidden /></span>
      </div>
    </div>
  </>;
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative flex flex-1 flex-col">
        {content}
        <button type="button" aria-haspopup="dialog" aria-label={`Solicitar cotação para ${row.destination}${row.sample ? "" : `, ida ${fmt(row.out)}`}`} draggable={false}
          className="absolute inset-0 z-10 w-full cursor-pointer rounded-2xl bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          onClick={event => onRequest(row, event.currentTarget)} />
      </div>
    </article>
  );
}

export default function ImmFlightSpotlight({ agency = "imm", full = false, container = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", searchTarget, ownedCatalog }: { ownedCatalog?: FlightSpotlightRow[]; agency?: FlightAgency; full?: boolean; container?: string; searchTarget?: HTMLElement | null }) {
  const imm = agency === "imm";
  const rioDefault = agency === "bagagem";
  const defaultOrigin = rioDefault ? RIO_FLIGHT_ORIGIN : "";
  const agencyName = flightAgencyName(agency);
  const [query] = useSearchParams();
  const { key: navigationKey } = useLocation();
  // Reset the full route after it mounts, not just when its link is clicked:
  // the lazy route can otherwise inherit the homepage scroll under the sticky header.
  useLayoutEffect(() => {
    if (!full) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [full, navigationKey]);
  const [request, setRequest] = useState<FlightSpotlightRow | null>(null);
  const requestTrigger = useRef<HTMLButtonElement | null>(null);
  function openRequest(row: FlightSpotlightRow, trigger: HTMLButtonElement) {
    requestTrigger.current = trigger;
    setRequest(row);
  }
  // Undefined retains the inline search for unrelated sites and full results.
  // Busca destacada em um bloco próprio da home sempre que o site fornece o alvo.
  const splitSearch = !full && searchTarget !== undefined;
  const bardelliSearchPilot = splitSearch && agency === "bardelli";
  const SearchTitle = splitSearch ? "h2" : "h3";
  const SearchHeadingIcon = bardelliSearchPilot ? Plane : Search;
  const FlightTitle = full ? "h1" : "h2";
  const technicalPreview = imm && [IMM_FLIGHT_HOME_PREVIEW_PATH, IMM_FLIGHT_RESULTS_PREVIEW_PATH].includes(
      window.location.pathname.replace(/\/$/, ""),
    );
  const canLoadReferenceCatalog = technicalPreview && query.get("catalogo") === "local";
  const paths = immFlightPaths(window.location.pathname);
  const [market, setMarket] = useState<FlightMarket>(full && query.get("tipo") === "internacional" ? "internacional" : "nacional");
  const [origin, setOrigin] = useState(() => full ? (query.get("origem") ?? defaultOrigin) : defaultOrigin);
  const [dest, setDest] = useState(full ? query.get("destino") || "" : "");
  const [month, setMonth] = useState(full ? query.get("mes") || "" : "");
  const [catalog, setCatalog] = useState<FlightSpotlightRow[] | null>(() => technicalPreview ? previewCatalog : null);
  const [importStatus, setImportStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(24);
  useEffect(() => { setShown(24); }, [full, market, origin, dest, month]);
  const [edges, setEdges] = useState({ start: true, end: true });
  const rail = useRef<HTMLUListElement>(null);
  const drag = useRef<{id:number; x:number; scroll:number; moved:boolean} | null>(null);
  const swallowClick = useRef(false);
  const now = useMemo(() => new Date(), []);
  const examples = useMemo(() => immSpotlightExamples(now), [now]);
  const source = ownedCatalog ?? catalog ?? (technicalPreview ? examples : []);
  const marketRows = futureFlightRows(source, market, now);
  const origins = [...new Map(marketRows.map(row => [row.airport, row.origin || "Guarulhos"]))]
    .sort((a,b) => a[1].localeCompare(b[1],"pt-BR"));
  const fromOrigin = marketRows.filter(row => rioDefault ? matchesFlightOrigin(row, origin) : !origin || row.airport === origin);
  const destinations = [...new Set(fromOrigin.map(row => row.destination))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const months = (ownedCatalog ?? catalog) ? flightSearchMonths(fromOrigin.filter(row => !dest || row.destination === dest)) : [];
  const filtered = fromOrigin.filter(r => (!dest || r.destination === dest) && (!month || r.out.startsWith(month)));
  const rows = full ? filtered.slice(0,shown) : rioDefault
    ? pickRioFlightSpotlight(source, market, now)
    : pickFlightSpotlight(source, market, now);
  const laterRioDepartures = !full && rioDefault && rows.some(row => row.out >= flightSpotlightWindow(now).limit);
  const resultsHref = (d = dest, m = month, from = origin) => {
    const params = new URLSearchParams({ tipo: market });
    // Preserve an explicit “Qualquer origem” when the agency has a default origin.
    if (from || rioDefault) params.set("origem", from);
    if (d) params.set("destino", d);
    if (m) params.set("mes", m);
    const href = paths.results + "?" + params;
    return paths.results === IMM_FLIGHT_RESULTS_PREVIEW_PATH ? href : agencySiteHref(href);
  };
  function updateEdges() {
    const el = rail.current;
    if (el) setEdges({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }
  useEffect(() => {
    const el=rail.current;
    if (!el || full) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [full, market, rows.length]);
  function shift(direction: number) {
    const el = rail.current;
    const first = el?.firstElementChild;
    if (el && first) el.scrollBy({
      left: direction * (first.getBoundingClientRect().width + 16),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  function startDrag(e: PointerEvent<HTMLUListElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    swallowClick.current=false;
    drag.current={id:e.pointerId,x:e.clientX,scroll:e.currentTarget.scrollLeft,moved:false};
  }
  function moveDrag(e: PointerEvent<HTMLUListElement>) {
    const d=drag.current;
    if (!d || e.pointerId!==d.id || e.buttons!==1) return;
    const delta=e.clientX-d.x;
    if (!d.moved && Math.abs(delta)<7) return;
    if (!d.moved) {
      d.moved=true;
      swallowClick.current=true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.currentTarget.style.scrollSnapType="none";
    }
    e.currentTarget.scrollLeft=d.scroll-delta;
  }
  function endDrag(e: PointerEvent<HTMLUListElement>) {
    if (drag.current?.id!==e.pointerId) return;
    drag.current=null;
    e.currentTarget.style.scrollSnapType="";
    window.setTimeout(()=>{swallowClick.current=false;},0);
  }
  // All enabled public agency hosts use the same current supplier snapshot.
  // The manual preview import stays isolated from production navigation.
  useEffect(() => {
    if (ownedCatalog !== undefined) return;
    let alive = true;
    if (technicalPreview && previewCatalog) {
      setCatalog(previewCatalog);
    } else {
      setCatalog(null);
      void loadRcaPublicCatalog().then(loaded => {
        if (alive && !(technicalPreview && previewCatalog)) setCatalog(loaded);
      }).catch(() => {
        if (alive && !technicalPreview) setCatalog([]);
      });
    }
    return () => { alive = false; };
  }, [technicalPreview, ownedCatalog]);
  async function importFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 1_500_000) throw new Error("Arquivo muito grande.");
      const raw: unknown = JSON.parse(await file.text());
      const next = parseImmLocalCatalog(raw);
      const rate = next.some(r => r.market === "internacional") ? await lookupImmPtAX() : undefined;
      previewCatalog = rate ? parseImmLocalCatalog(raw, rate) : next;
      setCatalog(previewCatalog);
      setOrigin(""); setDest(""); setMonth("");
      setImportStatus(previewCatalog.length+" saídas da planilha carregadas nesta sessão. Disponibilidade sob consulta.");
    } catch {
      setImportStatus("Não consegui ler esse arquivo. Use o catálogo de referência em JSON.");
    } finally { setBusy(false); }
  }
  function selectMarket(type: FlightMarket) {
    if (type === market) return;
    setMarket(type);
    if (!rioDefault) setOrigin("");
    else if (origin && origin !== RIO_FLIGHT_ORIGIN && !RIO_AIRPORTS.includes(origin) && !futureFlightRows(source, type, now).some(row => row.airport === origin)) setOrigin(defaultOrigin);
    setDest(""); setMonth("");
    rail.current?.scrollTo?.({ left: 0, behavior: "instant" });
    setEdges({start:true,end:rows.length<2});
  }

  const marketToggle = (
    <div role="group" aria-label="Tipo de voo" className={`inline-flex max-w-full shrink-0 gap-1 rounded-full border border-slate-200 bg-white p-1 text-sm ${full ? "" : "mx-auto md:ml-auto md:mr-0"}`}>
      {(["nacional", "internacional"] as const).map(type => <button type="button" key={type} aria-pressed={market === type}
        onClick={()=>selectMarket(type)}
        className={"rounded-full px-4 py-2.5 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " + (type === market ? "!bg-primary !text-primary-foreground" : "!bg-white !text-slate-800 hover:!bg-slate-100")}>
        {type === "nacional" ? "Nacionais" : "Internacionais"}
      </button>)}
    </div>
  );
  const searchBox = (
    <div aria-label="Busca de passagens" className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${splitSearch ? "" : "mt-7"}`}>
      <div className={`mb-4 flex flex-wrap items-center gap-3 ${full ? "justify-start sm:gap-5" : "justify-between"}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><SearchHeadingIcon size={19} aria-hidden /></span>
          <SearchTitle id={splitSearch ? "bagagem-flight-search-title" : undefined} className="text-lg font-semibold tracking-tight sm:text-xl">{splitSearch && agency === "karibu" ? "Seu próximo voo começa aqui" : (rioDefault || splitSearch) && !full ? "Encontre seu próximo voo" : "Encontre voos com bons preços"}</SearchTitle>
        </div>
        {(full || splitSearch) && marketToggle}
      </div>
      <div className={"grid items-end gap-3 " + (full ? "md:grid-cols-3" : "md:grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]")}>
        <FlightSearchSelect label="Origem" icon={<Plane size={15} />} allLabel="Qualquer origem" value={origin} onChange={value=>{setOrigin(value);setDest("");setMonth("");}}>
          {rioDefault && <option value={RIO_FLIGHT_ORIGIN}>Rio de Janeiro (Galeão e Santos Dumont)</option>}
          {rioDefault && RIO_AIRPORTS.map(code => <option key={code} value={code}>{code === "GIG" ? "Galeão" : "Santos Dumont"} ({code})</option>)}
          {origins.filter(([code]) => !rioDefault || !RIO_AIRPORTS.includes(code)).map(([code,name])=><option key={code} value={code}>{name} ({code})</option>)}
        </FlightSearchSelect>
        <FlightSearchSelect label="Destino" icon={<MapPin size={15} />} allLabel="Qualquer destino" value={dest} onChange={value=>{setDest(value);setMonth("");}}>
          {destinations.map(d=><option key={d}>{d}</option>)}
        </FlightSearchSelect>
        <FlightSearchSelect label="Mês da saída" icon={<CalendarDays size={15} />} allLabel="Todos os meses" value={month} onChange={setMonth}>
          {months.map(m=><option key={m.key} value={m.key}>{m.label}</option>)}
        </FlightSearchSelect>
        {!full && (
          <div className="grid gap-2 sm:grid-cols-2 md:col-span-3 lg:col-span-1 lg:flex">
            <Link className={action + " whitespace-nowrap"} to={resultsHref()}><Search size={16} aria-hidden /> Buscar passagens</Link>
            <Link to={resultsHref("", "", defaultOrigin)} className="wl-bagagem-flight-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[color:var(--flight-blocks)] bg-[color:var(--flight-blocks)] px-4 py-2 text-sm font-semibold text-white [--flight-blocks:color-mix(in_srgb,hsl(var(--primary))_66%,black)] hover:[--flight-blocks:color-mix(in_srgb,hsl(var(--primary))_53%,black)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
              Ver todos os bloqueios <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section id="passagens-aereas" aria-labelledby="imm-flights-title" className="scroll-mt-28 bg-white text-slate-950">
      <div className={container + " py-12 md:py-16"}>
        {!full && <p className="text-xs font-semibold uppercase tracking-widest text-primary">Bloqueios aéreos</p>}
        <FlightTitle id="imm-flights-title" className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">Passagens aéreas</FlightTitle>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:flex-nowrap">
          <p className="min-w-0 basis-full text-sm text-slate-600 md:basis-auto md:text-base">Aéreo por pessoa, com taxas. Hospedagem e traslados são obrigatórios e cotados à parte pela {agencyName}.</p>
          {!full && marketToggle}
        </div>
        {!full && <p className="mt-2 text-xs text-slate-600">Valores e disponibilidade sujeitos à confirmação. As parcelas podem variar alguns centavos por arredondamento.</p>}
        {!full && rioDefault && <p className="mt-3 text-sm font-medium text-slate-700">{laterRioDepartures ? "Próximas saídas disponíveis do Rio de Janeiro" : "Saídas do Rio de Janeiro"}</p>}
        {full && searchBox}
        {full && <p className="mt-5 text-sm font-medium text-slate-600" aria-live="polite">{filtered.length === 1 ? "1 saída nesta seleção" : `${filtered.length} saídas nesta seleção`}</p>}
        {canLoadReferenceCatalog && <details open className="mt-4 text-xs text-slate-600">
          <summary className="w-fit cursor-pointer underline">Carregar catálogo nesta prévia</summary>
          <label className="mt-2 block">Arquivo JSON de referência <input className="mt-1 block max-w-full" type="file" accept=".json,application/json" disabled={busy} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value="";}} /></label>
          <p className="mt-1">O arquivo fica só nesta sessão do navegador. Não é enviado nem publicado.</p>
          {(importStatus || busy || catalog) && <p role="status" className="mt-1 font-medium">{busy ? "Carregando saídas…" : importStatus || "Catálogo local carregado. Disponibilidade sob consulta."}</p>}
        </details>}
        <div className="relative mt-5">
          <ul key={market} ref={rail} id="imm-flight-rail" onScroll={updateEdges}
            onPointerDown={full ? undefined : startDrag} onPointerMove={full ? undefined : moveDrag}
            onPointerUp={full ? undefined : endDrag} onPointerCancel={full ? undefined : endDrag} onLostPointerCapture={full ? undefined : endDrag}
            onPointerLeave={e=>{if(!drag.current?.moved)endDrag(e);}}
            onClickCapture={e=>{if(swallowClick.current){e.preventDefault();e.stopPropagation();}}}
            className={full ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" : "flex cursor-grab select-none snap-x snap-mandatory gap-4 overflow-x-auto pb-1 [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"}>
            {rows.map(row => <li className={full ? "min-w-0" : "w-[80%] shrink-0 snap-start sm:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]"} key={row.id}>
              <FlightCard row={row} full={full} onRequest={openRequest} />
            </li>)}
          </ul>
          {!full && !edges.start && <button className={arrow+" left-1"} type="button" aria-label="Saídas anteriores" aria-controls="imm-flight-rail" onClick={()=>shift(-1)}><ArrowLeft size={18} aria-hidden /></button>}
          {!full && !edges.end && <button className={arrow+" right-1"} type="button" aria-label="Próximas saídas" aria-controls="imm-flight-rail" onClick={()=>shift(1)}><ArrowRight size={18} aria-hidden /></button>}
        </div>
        {!rows.length && <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm" role="status">{(ownedCatalog ?? catalog) ? "Nenhuma saída para esses filtros." : "Carregando saídas…"}</p>}
        <ImmFlightPhotoCredits images={rows.map(row=>row.image)} />
        {full && filtered.length > rows.length && <div className="mt-6 flex justify-center">
          <button type="button" className={action} onClick={()=>setShown(n=>n+24)}>Mostrar mais bloqueios</button>
        </div>}
        {!full && !splitSearch && searchBox}
        {splitSearch && searchTarget && createPortal(
          <section id="encontre-seu-proximo-voo" aria-labelledby="bagagem-flight-search-title" className={`scroll-mt-28 text-slate-950${agency === "karibu" ? " bg-blue-50" : bardelliSearchPilot ? " bg-primary/[0.06]" : ""}`}>
            <div className={`${container} ${agency === "karibu" ? "py-5 md:py-7" : bardelliSearchPilot ? "py-7 md:py-10" : "pb-10 md:pb-14"}`}>{searchBox}</div>
          </section>,
          searchTarget,
        )}
      </div>
      {request && <ImmFlightRequestDialog key={request.id} row={request} agency={agency} onClose={() => setRequest(null)} returnFocus={() => requestTrigger.current?.focus()} />}
    </section>
  );
}
