import { useState } from "react";
import { cn } from "@/lib/utils";
import { usesSiteStandard } from "@/lib/siteStandard";
import { BRAZIL_STATE_PATHS, BRAZIL_VIEWBOX } from "./brazilStatePaths";

export type BrandedResortsMapPalette = "innovati" | "shopping" | "bagagem";

const PALETTES = {
  innovati: {
    available: "fill-[#C7DCF1] [@media(hover:hover)]:group-hover:fill-[#8DB5DF] group-focus-visible:fill-[#8DB5DF]",
    hover: "fill-[#8DB5DF]",
    active: "fill-[#FFBE85]",
    marker: "fill-[#254F87]",
  },
  bagagem: {
    available: "fill-[var(--std-map,#D4F4F2)] [@media(hover:hover)]:group-hover:fill-[var(--std-map-hover,#99E8E3)] group-focus-visible:fill-[var(--std-map-hover,#99E8E3)]",
    hover: "fill-[var(--std-map-hover,#99E8E3)]",
    active: "fill-[var(--bagagem-turquoise,#27C7C3)]",
    marker: "fill-[var(--std-deep,#19615F)]",
  },
  shopping: {
    available: "fill-[var(--shopping-map-tint,#F1D5D6)] [@media(hover:hover)]:group-hover:fill-[var(--shopping-brand-red,#B91C24)] group-focus-visible:fill-[var(--shopping-brand-red,#B91C24)]",
    hover: "fill-[var(--shopping-brand-red,#B91C24)]",
    active: "fill-[var(--shopping-brand-red,#B91C24)]",
    marker: "fill-black",
  },
} as const;

export function resortsMapPaletteForProfile(profile: string): BrandedResortsMapPalette | undefined {
  if (usesSiteStandard(profile)) return "bagagem";
  return profile === "shoppingOfficial" ? "shopping" : profile === "innovatiOfficial" ? "innovati" : undefined;
}

/** Same state paths and interactions in compact home and full catalog maps. */
export function BrandedResortsMapSvg({ states, counts, selected, onToggle, className, palette, viewBox = BRAZIL_VIEWBOX }: {
  states: readonly (readonly [string, string, ...unknown[]])[];
  counts: Record<string, number>;
  selected: string | null;
  onToggle: (uf: string) => void;
  className: string;
  palette: BrandedResortsMapPalette;
  viewBox?: string;
}) {
  const colors = PALETTES[palette];
  const [hoveredMarker, setHoveredMarker] = useState<string | null>(null);
  const label = (name: string, n: number) => `${name}, ${n} resort${n > 1 ? "s" : ""}`;
  return (
    <svg viewBox={viewBox} data-map-palette={palette} className={className} role="group" aria-label="Mapa do Brasil por estado">
      {states.map(([uf, name]) => {
        const shape = BRAZIL_STATE_PATHS[uf];
        if (!shape) return null;
        const n = counts[uf] ?? 0;
        const active = n > 0 && selected === uf;
        return (
          <g key={uf} data-active={active || undefined} data-state-uf={uf} role={n ? "button" : undefined}
            tabIndex={n ? 0 : -1} aria-label={n ? label(name, n) : name} aria-pressed={n ? active : undefined}
            onClick={() => n && onToggle(uf)}
            onKeyDown={(e) => { if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onToggle(uf); } }}
            className={cn("group outline-none", n ? "cursor-pointer" : "cursor-default")}>
            <title>{n ? label(name, n) : name}</title>
            <path d={shape.d} strokeWidth={1.5} strokeLinejoin="round" className={cn(
              "stroke-white transition-colors duration-200",
              !n ? "fill-[#F0F2F5]" : active ? colors.active : hoveredMarker === uf ? colors.hover : colors.available,
            )} />
          </g>
        );
      })}
      {/* Keep counters above every state's path, with the same hit area on both maps. */}
      <g aria-hidden="true">
        {[...states].sort(([a], [b]) => (counts[b] ?? 0) - (counts[a] ?? 0)).map(([uf, name]) => {
          const shape = BRAZIL_STATE_PATHS[uf];
          const n = counts[uf];
          if (!shape || !n) return null;
          return (
            <g key={uf} data-state-marker={uf} className="cursor-pointer" onClick={() => onToggle(uf)}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoveredMarker(uf); }}
              onPointerLeave={() => setHoveredMarker(null)}>
              <title>{label(name, n)}</title>
              <circle cx={shape.cx} cy={shape.cy} r={18} strokeWidth={2} className={cn(colors.marker, "stroke-white")} />
              <text x={shape.cx} y={shape.cy} dy="0.35em" textAnchor="middle" fontSize={23} fontWeight={700}
                className="pointer-events-none fill-white">{n}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
