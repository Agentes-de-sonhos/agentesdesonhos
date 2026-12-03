import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plane, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  flightSpotlightRows, flightSpotlightWindow, immSpotlightExamples, pickFlightSpotlight,
  IMM_FLIGHT_HOME_PREVIEW_PATH, IMM_FLIGHT_RESULTS_PREVIEW_PATH,
  type FlightMarket, type FlightSpotlightRow,
} from "@/lib/immFlightSpotlight";
import { ImmFlightPhotoCredits } from "./ImmFlightPhotoCredits";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const day = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const fmt = (s: string) => day.format(new Date(s + "T12:00:00Z"));
const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#a94b00] px-5 py-2 text-sm font-semibold text-white hover:bg-[#813a00] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a94b00]";
const arrow = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/15 bg-white text-slate-800 hover:border-[#a94b00] hover:text-[#a94b00] disabled:opacity-30";
const select = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900";

function FlightCard({ row, href }: { row: FlightSpotlightRow; href?: string }) {
  const content = <>
    <img src={row.image} alt="" width={400} height={220} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
    <div className="p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600"><Plane size={14} aria-hidden /> Saída de São Paulo ({row.airport})</p>
      <h3 className="mt-1 text-lg font-semibold leading-snug text-slate-950">{row.destination}</h3>
      <p className="mt-1 text-sm text-slate-600">{fmt(row.out)} a {fmt(row.back)}</p>
      <p className="mt-2 text-base font-semibold text-slate-950">{row.priceBrl == null ? "Preço sob consulta" : money.format(row.priceBrl)}
        {row.priceBrl != null && <span className="ml-1 text-xs font-normal text-slate-600">por pessoa</span>}
      </p>
    </div>
  </>;
  return (
    <article className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {href ? <Link className="block h-full hover:bg-orange-50/40 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#a94b00]" to={href}>{content}</Link> : content}
    </article>
  );
}

export default function ImmFlightSpotlight({ full = false, container = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" }: { full?: boolean; container?: string }) {
  const [query] = useSearchParams();
  const [market, setMarket] = useState<FlightMarket>(full && query.get("tipo") === "internacional" ? "internacional" : "nacional");
  const [dest, setDest] = useState(full ? query.get("destino") || "" : "");
  const [month, setMonth] = useState(full ? query.get("mes") || "" : "");
  const [edges, setEdges] = useState({ start: true, end: false });
  const rail = useRef<HTMLUListElement>(null);
  const now = useMemo(() => new Date(), []);
  const examples = useMemo(() => immSpotlightExamples(now), [now]);
  const months = flightSpotlightWindow(now).months;
  const marketRows = flightSpotlightRows(examples, market, now);
  const destinations = [...new Set(marketRows.map(row => row.destination))].sort((a, b) => a.localeCompare(b,"pt-BR"));
  const rows = full ? marketRows.filter(r => (!dest || r.destination === dest) && (!month || r.out.startsWith(month)))
    : pickFlightSpotlight(examples, market, now);
  const resultsHref = (d = dest, m = month) => {
    const params = new URLSearchParams({ tipo: market });
    if (d) params.set("destino", d);
    if (m) params.set("mes", m);
    return IMM_FLIGHT_RESULTS_PREVIEW_PATH + "?" + params;
  };
  function updateEdges() {
    const el = rail.current;
    if (el) setEdges({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }
  function shift(direction: number) {
    const el = rail.current;
    const first = el?.firstElementChild;
    if (el && first) el.scrollBy({
      left: direction * (first.getBoundingClientRect().width + 16),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  return (
    <section id="passagens-aereas" aria-labelledby="imm-flights-title" className="scroll-mt-28 bg-white text-slate-950">
      <div className={container + " py-12 md:py-16"}>
        {full && <Link to={IMM_FLIGHT_HOME_PREVIEW_PATH + "#passagens-aereas"} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#864000]"><ArrowLeft size={16} aria-hidden /> Voltar para a página inicial</Link>}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#864000]">Voo + hospedagem</p>
            <h2 id="imm-flights-title" className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">Passagens aéreas</h2>
            <p className="mt-2 text-sm text-slate-600 md:text-base">Escolha o destino. A IMM cota o pacote com hospedagem e traslados.</p>
          </div>
          <div role="group" aria-label="Tipo de voo" className="inline-flex gap-1 rounded-full bg-orange-50 p-1 text-sm">
            {(["nacional", "internacional"] as const).map(type => <button type="button" key={type} aria-pressed={market === type}
              onClick={() => { if (type !== market) { setMarket(type); setDest(""); setMonth(""); rail.current?.scrollTo({ left: 0, behavior: "instant" }); setEdges({start:true,end:false}); } }}
              className={"rounded-full px-4 py-2.5 font-semibold " + (type === market ? "bg-[#a94b00] text-white" : "text-slate-800 hover:bg-orange-100")}>
              {type === "nacional" ? "Nacionais" : "Internacionais"}
            </button>)}
          </div>
        </div>
        <p className="mt-3 text-xs font-medium text-slate-600">Prévia com datas e preços ilustrativos. Não são ofertas disponíveis.</p>
        {full && <div aria-label="Filtrar saídas" className="mt-6 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Destino<select className={select + " mt-1"} value={dest} onChange={e => setDest(e.target.value)}><option value="">Todos os destinos</option>{destinations.map(d => <option key={d}>{d}</option>)}</select></label>
          <label className="text-sm font-medium">Mês da saída<select className={select + " mt-1"} value={month} onChange={e => setMonth(e.target.value)}><option value="">Próximos 3 meses</option>{months.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}</select></label>
        </div>}
        {!full && <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-600 sm:hidden">Deslize para ver mais saídas</p>
          <div className="ml-auto hidden gap-2 sm:flex">
            <button className={arrow} type="button" aria-label="Saídas anteriores" aria-controls="imm-flight-rail" disabled={edges.start} onClick={() => shift(-1)}><ArrowLeft size={18} aria-hidden /></button>
            <button className={arrow} type="button" aria-label="Próximas saídas" aria-controls="imm-flight-rail" disabled={edges.end} onClick={() => shift(1)}><ArrowRight size={18} aria-hidden /></button>
          </div>
        </div>}
        <ul key={market} ref={rail} id="imm-flight-rail" onScroll={updateEdges}
          className={full ? "mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" : "mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3"}>
          {rows.map(row => <li className={full ? "min-w-0" : "w-[76%] shrink-0 snap-start sm:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]"} key={row.id}>
            <FlightCard row={row} href={full ? undefined : resultsHref(row.destination, row.out.slice(0,7))} />
          </li>)}
        </ul>
        {!rows.length && <p className="rounded-xl bg-slate-50 p-4 text-sm" role="status">Nenhuma saída para esses filtros.</p>}
        {!full && <div aria-label="Busca rápida de passagens" className="mt-4 grid items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_1fr_auto]">
          <label className="text-sm font-medium">Destino<select className={select + " mt-1"} value={dest} onChange={e => setDest(e.target.value)}><option value="">Qualquer destino</option>{destinations.map(d => <option key={d}>{d}</option>)}</select></label>
          <label className="text-sm font-medium">Mês da saída<select className={select + " mt-1"} value={month} onChange={e => setMonth(e.target.value)}><option value="">Próximos 3 meses</option>{months.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}</select></label>
          <Link className={action} to={resultsHref()}><Search size={16} aria-hidden /> Buscar passagens</Link>
        </div>}
        <ImmFlightPhotoCredits images={rows.map(row => row.image)} />
      </div>
    </section>
  );
}
