import { useMemo, useState } from "react";
import { VILA_GALE_BRAND_IMAGE, vilaGaleUnit } from "@/lib/vilaGaleResortBrand";
import { ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BRAZIL_RESORTS } from "./resortsData";
import { BrandedResortsMapSvg, type BrandedResortsMapPalette } from "./InnovatiResortsMapSvg";
import { BRAZIL_STATE_PATHS } from "./brazilStatePaths";
import { ResortsMapViewport } from "./ResortsMapViewport";
import { REGION_OF, STATES, STATE_NAME, logoFor, prettyName } from "./BrazilResortsMap";
import { EMPTY_CURATION, applyCuration, initialSelection, type ResortCuration } from "@/lib/resortCuration";

const MAX_CARDS = 6;

/**
 * Seção compacta para a home white-label: mapa à esquerda, resorts do estado
 * selecionado à direita (até 6 cards) e "Ver todos" para a página completa.
 */
export function AgencyResortsSection({
  allHref,
  resortHref,
  title = "Explore os resorts do Brasil",
  curation = EMPTY_CURATION,
  agencyName,
  mapPalette,
  enableMapZoom = false,
  compactZoomControls = false,
}: {
  allHref: string;
  resortHref: (slug: string) => string;
  title?: string;
  curation?: ResortCuration;
  agencyName?: string;
  mapPalette?: BrandedResortsMapPalette;
  enableMapZoom?: boolean;
  compactZoomControls?: boolean;
}) {
  const visible = useMemo(() => applyCuration(BRAZIL_RESORTS, curation), [curation]);
  const featured = useMemo(() => new Set(curation.featured), [curation]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    visible.forEach((r) => (c[r.uf] = (c[r.uf] ?? 0) + 1));
    return c;
  }, [visible]);
  const initial = useMemo(() => initialSelection(visible, curation, REGION_OF, MAX_CARDS), [visible, curation]);
  const [selected, setSelectedRaw] = useState<string | null>(null);
  const [hoveredMarker, setHoveredMarker] = useState<string | null>(null);
  const setSelected = (uf: string) => setSelectedRaw((cur) => (cur === uf ? null : uf));
  const all = selected ? visible.filter((r) => r.uf === selected) : initial.resorts;
  const shown = all.slice(0, MAX_CARDS);
  const ufs = STATES.filter(([uf]) => counts[uf]).sort((a, b) => counts[b[0]] - counts[a[0]]);
  const showCatalogCtaAfterCards = mapPalette === "bagagem";
  const catalogCta = (
      <Button asChild className="wl-resorts-btn rounded-full">
        <a href={allHref}>
          {selected && all.length > MAX_CARDS ? `Ver todos os ${all.length} resorts de ${STATE_NAME[selected!]}` : "Ver todos os resorts"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </a>
      </Button>
  );
  const renderMarker = (uf: string) => {
    const { cx, cy } = BRAZIL_STATE_PATHS[uf];
    const active = selected === uf;
    return (
      <g className={compactZoomControls ? undefined : "pointer-events-none"}>
        <circle cx={cx} cy={cy} r={17} className={active ? "fill-background" : "fill-primary"} />
        <text x={cx} y={cy} dy="0.35em" textAnchor="middle" fontSize={15} fontWeight={700}
          className={cn("pointer-events-none", active ? "fill-primary" : "fill-primary-foreground")}>{counts[uf]}</text>
      </g>
    );
  };


  return (
    <div className="w-full">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="wl-kicker text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Resorts no Brasil</p>
          <h2 className="mt-3 w-full break-words text-pretty text-3xl font-semibold leading-[1.12] text-foreground md:text-[clamp(2.25rem,3.25vw,2.75rem)] md:leading-[1.08]">{title}</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            {visible.length} resorts em {ufs.length} estados. Clique em um estado no mapa para ver as opções.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        {/* Mapa + botão único */}
        <div className="flex flex-col items-center gap-6">
        <ResortsMapViewport enabled={enableMapZoom} compactControls={compactZoomControls} className="max-w-sm lg:max-w-md" selected={selected} states={ufs} onSelect={setSelectedRaw}>
          {(viewBox) => mapPalette ? <BrandedResortsMapSvg viewBox={viewBox} palette={mapPalette} states={STATES} counts={counts} selected={selected} onToggle={setSelected}
          className="mx-auto block h-auto w-full max-w-sm lg:max-w-md" /> : (
        <svg viewBox={viewBox} className="mx-auto block h-auto w-full max-w-sm lg:max-w-md" role="group" aria-label="Mapa do Brasil por estado">
          {STATES.map(([uf, name]) => {
            const shape = BRAZIL_STATE_PATHS[uf];
            if (!shape) return null;
            const n = counts[uf] ?? 0;
            const active = selected === uf;
            return (
              <g
                key={uf}
                data-region={n ? REGION_OF[uf] : undefined}
                data-map-region={REGION_OF[uf]}
                data-marker-hover={hoveredMarker === uf || undefined}
                data-state-uf={enableMapZoom ? uf : undefined}
                data-active={active || undefined}
                role={n ? "button" : undefined}
                tabIndex={n ? 0 : -1}
                aria-label={n ? `${name}, ${n} resort${n > 1 ? "s" : ""}` : name}
                aria-pressed={n ? active : undefined}
                onClick={() => n && setSelected(uf)}
                onKeyDown={(e) => n && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelected(uf))}
                className={cn("group outline-none", n ? "cursor-pointer" : "cursor-default")}
              >
                <title>{n ? `${name} · ${n} resort${n > 1 ? "s" : ""}` : name}</title>
                <path
                  d={shape.d}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  className={cn(
                    "transition-colors duration-200",
                    "stroke-card", !n && "fill-muted",
                    n > 0 && !active && "fill-primary/20 group-hover:fill-primary/45 group-focus-visible:fill-primary/45",
                    active && "fill-primary",
                  )}
                />
                {n > 0 && !compactZoomControls && renderMarker(uf)}
              </g>
            );
          })}
          {compactZoomControls && (
            <g aria-hidden="true" data-resort-marker-layer>
              {ufs.filter(([uf]) => BRAZIL_STATE_PATHS[uf]).map(([uf, name]) => (
                <g key={uf} data-resort-marker={uf} data-map-region={REGION_OF[uf]} className="cursor-pointer"
                  onClick={() => setSelected(uf)}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoveredMarker(uf); }}
                  onPointerLeave={() => setHoveredMarker(null)}>
                  <title>{name} · {counts[uf]} {counts[uf] === 1 ? "resort" : "resorts"}</title>
                  {renderMarker(uf)}
                </g>
              ))}
            </g>
          )}
        </svg>)}
          </ResortsMapViewport>
          {!showCatalogCtaAfterCards && catalogCta}
        </div>

        {/* Estados (celular) */}
        {!enableMapZoom && <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Escolher estado">
          {ufs.map(([uf, name]) => (
            <button
              key={uf}
              type="button"
              data-region={REGION_OF[uf]}
              data-active={selected === uf || undefined}
              onClick={() => setSelected(uf)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors",
                selected === uf ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground",
              )}
            >
              {name} ({counts[uf]})
            </button>
          ))}
        </div>}

        <div className="min-w-0">
          <p className="mb-4 text-sm text-muted-foreground">
            {selected ? (
              <><span className="font-medium text-foreground">{STATE_NAME[selected]}</span> · mostrando {shown.length} de {all.length} resort{all.length > 1 ? "s" : ""}</>
            ) : (
              <span className="font-medium text-foreground">{initial.curated ? `Seleção ${agencyName ? `da ${agencyName}` : "da agência"}` : "Destaques pelo Brasil"}</span>
            )}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shown.map((r) => {
              const logo = logoFor(r.slug);
              const name = prettyName(r.name);
              return (
                <li key={r.slug} className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg">
                  <a href={resortHref(r.slug)} className="absolute inset-0 z-10" aria-label={`Ver página do ${name}`} />
                  {featured.has(r.slug) && (
                    <span className="absolute left-2 top-2 z-[5] rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">Destaque</span>
                  )}
                  <div className="wl-resort-logo-box flex h-32 items-center justify-center px-5">
                    {!logo && vilaGaleUnit(r.slug) ? (
                        <div className="flex flex-col items-center gap-2 text-center">
                          <img src={VILA_GALE_BRAND_IMAGE} alt="Vila Galé" loading="lazy" className="h-14 max-w-32 object-contain" />
                          <span className="text-sm font-semibold text-foreground">{vilaGaleUnit(r.slug)}</span>
                        </div>
                      ) : logo ? (
                      <img src={logo} alt={`Logotipo ${name}`} loading="lazy" className="wl-resort-logo max-h-24 w-full object-contain transition duration-300 group-hover:scale-105" />
                    ) : (
                      <span className="text-center font-display text-base text-foreground">{name}</span>
                    )}
                  </div>
                  <div className="border-t border-border px-3 py-2.5">
                    <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-foreground">{name}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" aria-hidden /> {STATE_NAME[r.uf]}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
          {showCatalogCtaAfterCards && <div className="mt-6 flex justify-center">{catalogCta}</div>}
        </div>
      </div>
    </div>
  );
}
