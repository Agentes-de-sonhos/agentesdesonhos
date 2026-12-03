import { useMemo, useState } from "react";
import { BRAZIL_STATE_PATHS, BRAZIL_VIEWBOX } from "@/components/resorts-brasil/brazilStatePaths";

export type VitrineHotel = {
  slug: string;
  name: string;
  city: string;
  uf: string;
  cover: string | null;
};

const STATE_NAME: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal",
  ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais",
  PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

const MAX_CARDS = 6;
const plural = (n: number) => `${n} ${n === 1 ? "hospedagem" : "hospedagens"}`;

/** Vitrine exclusiva da Paraíso; as fichas completas continuam no catálogo dedicado. */
export function ParaisoBrasilMapSection({ hotels, baseUrl }: { hotels: VitrineHotel[]; baseUrl: string }) {
  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const hotel of hotels) result[hotel.uf] = (result[hotel.uf] ?? 0) + 1;
    return result;
  }, [hotels]);
  const topUf = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] ?? "";
  const [uf, setUf] = useState(topUf);
  const list = hotels.filter((hotel) => hotel.uf === uf);

  return (
    <div className="w-full">
      <p className="wl-kicker text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Coleção exclusiva</p>
      <h2 id="brasil-sofisticado-titulo" className="mt-3 text-pretty text-3xl font-semibold leading-[1.12] text-foreground md:text-[clamp(2.25rem,3.25vw,2.75rem)] md:leading-[1.08]">
        Brasil Sofisticado
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        {hotels.length} hospedagens selecionadas pela Paraíso Viagens, do litoral nordestino à Amazônia, das serras ao Sul. Escolha um estado no mapa.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <div className="flex flex-col items-center gap-6">
          <svg viewBox={BRAZIL_VIEWBOX} className="mx-auto block h-auto w-full max-w-sm lg:max-w-md" role="group" aria-label="Mapa do Brasil por estado">
            {Object.entries(BRAZIL_STATE_PATHS).map(([state, shape]) => {
              const count = counts[state] ?? 0;
              const active = state === uf;
              const name = STATE_NAME[state] ?? state;
              return (
                <g
                  key={state}
                  role={count ? "button" : undefined}
                  tabIndex={count ? 0 : -1}
                  aria-label={count ? `${name}, ${plural(count)}` : name}
                  aria-pressed={count ? active : undefined}
                  onClick={() => count && setUf(state)}
                  onKeyDown={(event) => {
                    if (count && (event.key === "Enter" || event.key === " ")) {
                      event.preventDefault();
                      setUf(state);
                    }
                  }}
                  className={`group outline-none ${count ? "cursor-pointer" : "cursor-default"}`}
                >
                  <title>{count ? `${name} · ${plural(count)}` : name}</title>
                  <path
                    d={shape.d}
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    className={`stroke-card transition-colors duration-200 ${!count ? "fill-muted" : active ? "fill-primary" : "fill-primary/20 group-hover:fill-primary/45 group-focus-visible:fill-primary/45"}`}
                  />
                  {count > 0 && (
                    <g className="pointer-events-none">
                      <circle cx={shape.cx} cy={shape.cy} r={17} className={active ? "fill-background" : "fill-primary"} />
                      <text x={shape.cx} y={shape.cy} dy="0.35em" textAnchor="middle" fontSize={15} fontWeight={700} className={active ? "fill-primary" : "fill-primary-foreground"}>{count}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
          <a href={`${baseUrl}/?uf=${uf}`} className="wl-resorts-btn inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            {list.length > MAX_CARDS ? `Ver todas as ${list.length} hospedagens de ${STATE_NAME[uf]}` : "Ver no catálogo completo"} ↗
          </a>
        </div>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-2xl text-primary">{STATE_NAME[uf] ?? uf}</h3>
            <span className="text-sm text-muted-foreground">mostrando {Math.min(list.length, MAX_CARDS)} de {plural(list.length)}</span>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {list.slice(0, MAX_CARDS).map((hotel) => (
              <li key={hotel.slug} className="h-full">
                <a href={`${baseUrl}/hotel/${hotel.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg">
                  <div className="aspect-[4/3] overflow-hidden bg-muted">
                    {hotel.cover && (
                      <img src={hotel.cover} alt={hotel.name} loading="lazy" width={400} height={300} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col border-t border-border p-3">
                    <p className="line-clamp-3 min-h-[3.75rem] text-sm font-medium leading-5 text-foreground">{hotel.name}</p>
                    <p className="mt-auto pt-1 text-xs text-muted-foreground">{hotel.city} · {hotel.uf}</p>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
