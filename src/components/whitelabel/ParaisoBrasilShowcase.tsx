import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { BRAZIL_STATE_PATHS, BRAZIL_VIEWBOX } from "@/components/resorts-brasil/brazilStatePaths";
import catalog from "./paraisoBrasilShowcase.json";

type Item = { slug: string; name: string; city: string; uf: string; cover: string };
const counts: Record<string, number> = catalog.counts;
const states: Record<string, string> = catalog.states;
const byState: Record<string, Item[]> = catalog.rows;
const finalOrigin = "https://brasil.paraisoviagens.com";
const catalogEnabled = import.meta.env.VITE_PARAISO_BRASIL_CATALOG_URL === finalOrigin;

/** Never display unverified outbound links on the production homepage. */
export function ParaisoBrasilShowcase({ preview = false }: { preview?: boolean }) {
  const [uf, setUf] = useState("");
  if (!preview && !catalogEnabled) return null;
  const items: Item[] = uf ? (byState[uf] ?? []) : catalog.picks;
  const origin = catalogEnabled ? finalOrigin : "https://id-preview--3a5bd0b3-d2c3-446b-b9ce-466b00f6db14.lovable.app";
  const link = catalogEnabled ? finalOrigin + "/" + (uf ? "?uf=" + encodeURIComponent(uf) : "") : null;
  return (
    <section id="brasil-sofisticado" aria-labelledby="brasil-sofisticado-titulo" className="scroll-mt-28 bg-[#faf8f4] py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Curadoria Paraíso</p>
        <h2 id="brasil-sofisticado-titulo" className="mt-3 font-display text-4xl text-[#2D3053] md:text-5xl">Brasil Sofisticado</h2>
        <p className="mt-4 max-w-2xl text-muted-foreground">152 hospedagens selecionadas pela Paraíso Viagens, do litoral nordestino à Amazônia, das serras ao Sul.</p>
        <div className="mt-9 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <svg viewBox={BRAZIL_VIEWBOX} className="mx-auto block h-auto w-full max-w-md" role="group" aria-label="Mapa do Brasil por estado">
              {Object.entries(BRAZIL_STATE_PATHS).map(([key, shape]) => {
                const total = counts[key] ?? 0, active = uf === key;
                const label = states[key] ?? key;
                const choose = () => setUf(active ? "" : key);
                return <g key={key} role={total ? "button" : undefined} tabIndex={total ? 0 : undefined}
                  aria-label={total ? label + ", " + total + " no catálogo" : label} aria-pressed={total ? active : undefined}
                  onClick={total ? choose : undefined}
                  onKeyDown={(e) => { if (total && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(); } }}
                  className={total ? "group cursor-pointer outline-none" : ""}>
                  <title>{label}{total ? " · " + total : ""}</title>
                  <path d={shape.d} strokeWidth={1.5} strokeLinejoin="round" className={"stroke-background transition-colors " + (!total ? "fill-[#eeece6]" : active ? "fill-[#2D3053]" : uf ? "fill-[#e6e3dc] group-hover:fill-[#aaa8b7] group-focus-visible:fill-[#aaa8b7]" : "fill-[#dedbd2] group-hover:fill-[#aaa8b7] group-focus-visible:fill-[#aaa8b7]")} />
                  {total > 0 && <g className="pointer-events-none"><circle cx={shape.cx} cy={shape.cy} r={17} className={active ? "fill-[#A8CC44]" : "fill-[#2D3053]"} />
                    <text x={shape.cx} y={shape.cy} dy=".35em" textAnchor="middle" fontSize={15} fontWeight={700} className={active ? "fill-[#22243b]" : "fill-white"}>{total}</text></g>}
                </g>;
              })}
            </svg>
            <p className="mt-3 text-center text-sm text-muted-foreground">
              {uf ? <><strong className="text-[#2D3053]">{states[uf]}</strong> · {counts[uf]} {counts[uf] === 1 ? "hospedagem" : "hospedagens"} ·{" "}
                <button type="button" onClick={() => setUf("")} className="text-[#2D3053] underline underline-offset-4">ver todos</button></> : "Os números indicam a quantidade de hospedagens por estado. Clique para filtrar."}
            </p>
            <div className="mt-5 flex gap-2 overflow-x-auto pb-3" role="group" aria-label="Filtrar por estado">
              {[["", "Todos"], ...Object.entries(states).sort((a, b) => counts[b[0]] - counts[a[0]])].map(([key, name]) =>
                <button key={key} type="button" aria-pressed={uf === key} onClick={() => setUf(uf === key ? "" : key)}
                  className={"shrink-0 rounded-full border px-4 py-1.5 text-sm focus-visible:outline focus-visible:outline-offset-2 " + (uf === key ? "border-[#2D3053] bg-[#2D3053] text-white" : "border-[#dedcd4] bg-white text-[#2D3053] hover:border-[#2D3053]")}>
                  {name}{key ? " " + counts[key] : ""}
                </button>)}
            </div>
          </div>
          <div className="min-w-0">
            <p aria-live="polite" className="mb-4 text-sm text-muted-foreground">{uf ? states[uf] + " · " + items.length + " em destaque" : "Destaques pelo Brasil"}</p>
            {items.length === 0 ? <p className="rounded-xl border border-border p-5 text-sm text-muted-foreground">Ainda não há hotéis em destaque para este estado.</p> :
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">{items.map(h => {
              const body = <><div className="aspect-[4/3] overflow-hidden bg-muted"><img src={origin + h.cover} alt="" loading="lazy" className="h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} /></div><div className="px-3 py-3"><h3 className="text-sm font-medium leading-snug text-foreground">{h.name}</h3><p className="mt-2 text-xs text-muted-foreground">{h.city} · {h.uf}</p></div></>;
              return <li key={h.slug} className="overflow-hidden rounded-xl border border-border bg-card">
                {link ? <a className="block h-full transition hover:bg-primary/5 focus-visible:outline-offset-[-2px]" href={finalOrigin + "/hotel/" + encodeURIComponent(h.slug)}>{body}</a> : body}
              </li>;
            })}</ul>}
            {link ? <a href={link} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2D3053] px-5 py-2.5 text-sm text-white">{uf ? "Ver todos os hotéis do estado" : "Explorar o catálogo completo"} <ArrowRight size={16} aria-hidden /></a> :
              <p className="mt-5 text-sm text-muted-foreground">Prévia: os links serão ativados quando o catálogo estiver no ar.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
