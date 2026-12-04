import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Minus, Plus, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BRAZIL_STATE_PATHS, BRAZIL_VIEWBOX } from "./brazilStatePaths";

const [, , width, height] = BRAZIL_VIEWBOX.split(" ").map(Number);
const levels = [1, 1.5, 2.25, 3];
const initial = { level: 0, x: 0, y: 0 };
type View = typeof initial;
type Drag = { id: number; px: number; py: number; width: number; height: number; from: View; moved: boolean };
const maxLevel = levels.length - 1;

function fit(level: number, x: number, y: number): View {
  const scale = levels[level];
  return { level, x: Math.max(0, Math.min(x, width - width / scale)), y: Math.max(0, Math.min(y, height - height / scale)) };
}

export function ResortsMapViewport({ enabled = false, compactControls = false, className, selected, states, onSelect, children }: {
  enabled?: boolean;
  compactControls?: boolean;
  className?: string;
  selected: string | null;
  states: readonly (readonly [string, string, ...unknown[]])[];
  onSelect: (state: string | null) => void;
  children: (viewBox: string) => ReactNode;
}) {
  const [view, setView] = useState(initial);
  const drag = useRef<Drag | null>(null);
  const zoomInButton = useRef<HTMLButtonElement>(null);
  const suppressClick = useRef(false);
  const selectId = useId();
  if (!enabled) return <>{children(BRAZIL_VIEWBOX)}</>;

  const scale = levels[view.level];
  const zoomed = view.level > 0;
  const changeZoom = (delta: number) => {
    drag.current = null;
    setView((from) => {
      const level = Math.min(maxLevel, Math.max(0, from.level + delta));
      if (level === 0) return initial;
      const target = from.level === 0 && selected ? BRAZIL_STATE_PATHS[selected] : null;
      const cx = target?.cx ?? from.x + width / (2 * levels[from.level]);
      const cy = target?.cy ?? from.y + height / (2 * levels[from.level]);
      return fit(level, cx - width / (2 * levels[level]), cy - height / (2 * levels[level]));
    });
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.isPrimary === false) return;
    suppressClick.current = false;
    if (!zoomed) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, width: box.width, height: box.height, from: view, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.px, dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      suppressClick.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    const s = levels[d.from.level];
    setView(fit(d.from.level, d.from.x - dx * width / (s * d.width), d.from.y - dy * height / (s * d.height)));
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  return (
    <div className={cn("mx-auto w-full min-w-0", compactControls && "relative", className)}>
      <div className={cn("mb-2 flex flex-wrap justify-end gap-2", compactControls ? "items-start lg:absolute lg:-left-2 lg:-bottom-5 lg:z-10 lg:mb-0 lg:w-11 lg:flex-col lg:flex-nowrap lg:items-center" : "items-center")} role="group" aria-label="Controles do mapa">
        {compactControls ? (
          <>
            {zoomed && (
              <Button type="button" variant="outline" size="icon" className="h-11 w-11 lg:absolute lg:bottom-full lg:mb-2" aria-label="Diminuir zoom" onClick={() => {
                if (view.level === 1) zoomInButton.current?.focus();
                changeZoom(-1);
              }}>
                <ZoomOut className="h-5 w-5" aria-hidden />
              </Button>
            )}
            <div className="flex flex-col items-center gap-1">
              <Button ref={zoomInButton} type="button" variant="outline" size="icon" className="h-11 w-11 aria-disabled:opacity-50" aria-label="Aumentar zoom"
                aria-disabled={view.level === maxLevel} onClick={() => { if (view.level < maxLevel) changeZoom(1); }}>
                <ZoomIn className="h-5 w-5" aria-hidden />
              </Button>
              <span aria-hidden="true" className="whitespace-nowrap text-[11px] font-medium leading-4 text-muted-foreground">Zoom no mapa</span>
            </div>
          </>
        ) : (
          <>
        <Button type="button" variant="outline" size="icon" className="h-11 w-11" aria-label="Diminuir zoom" disabled={!zoomed} onClick={() => changeZoom(-1)}>
          <Minus className="h-4 w-4" aria-hidden />
        </Button>
        <Button type="button" variant="outline" size="icon" className="h-11 w-11" aria-label="Aumentar zoom" disabled={view.level === maxLevel} onClick={() => changeZoom(1)}>
          <Plus className="h-4 w-4" aria-hidden />
        </Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={!zoomed} onClick={() => { drag.current = null; setView(initial); }}>
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
          Ver Brasil inteiro
        </Button>
          </>
        )}
      </div>
      <div className={cn("relative overflow-hidden [&_svg]:w-full [&_svg]:max-w-none", zoomed && "touch-pinch-zoom select-none cursor-grab active:cursor-grabbing")}
        style={{ aspectRatio: `${width} / ${height}` }}
        aria-label={zoomed ? "Mapa ampliado. Arraste ou use as setas para mover." : "Mapa completo"}
        role="group" tabIndex={zoomed ? 0 : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
        onPointerLeave={(e) => { if (!drag.current?.moved) end(e); }}
        onClickCapture={(e) => { if (suppressClick.current && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; } }}
        onKeyDown={(e) => {
          if (!zoomed) return;
          const stepX = width / scale * 0.2, stepY = height / scale * 0.2;
          const deltas: Record<string, [number, number]> = {
            ArrowLeft: [-stepX, 0], ArrowRight: [stepX, 0], ArrowUp: [0, -stepY], ArrowDown: [0, stepY],
          };
          if (Object.prototype.hasOwnProperty.call(deltas, e.key)) {
            e.preventDefault();
            const [dx, dy] = deltas[e.key];
            setView((from) => fit(from.level, from.x + dx, from.y + dy));
          }
        }}
        onFocusCapture={(e) => {
          if (!zoomed || !(e.target instanceof Element) || !e.target.matches(":focus-visible")) return;
          const uf = e.target.getAttribute("data-state-uf");
          const target = uf && BRAZIL_STATE_PATHS[uf];
          if (target && (target.cx < view.x || target.cx > view.x + width / scale || target.cy < view.y || target.cy > view.y + height / scale)) {
            setView(fit(view.level, target.cx - width / (2 * scale), target.cy - height / (2 * scale)));
          }
        }}
      >
        {children(zoomed ? `${view.x} ${view.y} ${width / scale} ${height / scale}` : BRAZIL_VIEWBOX)}
      </div>
      {states.length > 0 && (
        <div className="mt-3 lg:hidden">
          <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium">Selecionar estado</label>
          <select id={selectId} value={selected ?? ""} onChange={(e) => onSelect(e.target.value || null)}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <option value="">Todos os estados</option>
            {[...states].sort(([, a], [, b]) => a.localeCompare(b, "pt-BR")).map(([uf, name]) => <option key={uf} value={uf}>{name}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}
