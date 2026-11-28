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
    <section id="brasil-sofisticado" aria-labelledby="brasil-sofisticado-titulo" className="scroll-mt-28 bg-background py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Curadoria Paraíso</p>
        <h2 id="brasil-sofisticado-titulo" className="mt-3 font-display text-4xl text-foreground md:text-5xl">Brasil Sofisticado</h2>
        <p className="mt-4 max-w-2xl text-muted-foreground">Hotéis, pousadas e refúgios escolhidos pela Paraíso Viagens. Selecione um estado para explorar a nossa curadoria.</p>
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
                  <path d={shape.d} strokeWidth={1.5} strokeLinejoin="round" className={"stroke-background transition-colors " + (!total ? "fill-muted" : active ? "fill-primary" : "fill-primary/25 group-hover:fill-primary/50 group-focus-visible:fill-primary/60")} />
                  {total > 0 && <g className="pointer-events-none"><circle cx={shape.cx} cy={shape.cy} r={17} className={active ? "fill-background" : "fill-primary"} />
                    <text x={shape.cx} y={shape.cy} dy=".35em" textAnchor="middle" fontSize={15} fontWeight={700} className={active ? "fill-primary" : "fill-primary-foreground"}>{total}</text></g>}
                </g>;
              })}
            </svg>
            <label className="mx-auto mt-5 block max-w-xs text-sm text-foreground">Escolher estado
              <select value={uf} onChange={e => setUf(e.target.value)} className="mt-2 block w-full rounded-md border border-border bg-background p-2">
                <option value="">Todos os estados</option>
                {Object.keys(states).sort((a,b) => states[a].localeCompare(states[b], "pt-BR")).map(key => <option key={key} value={key}>{states[key]}</option>)}
              </select>
            </label>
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
            {link ? <a href={link} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm text-primary-foreground">{uf ? "Ver todos os hotéis do estado" : "Explorar o catálogo completo"} <ArrowRight size={16} aria-hidden /></a> :
              <p className="mt-5 text-sm text-muted-foreground">Prévia: os links serão ativados quando o catálogo estiver no ar.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
