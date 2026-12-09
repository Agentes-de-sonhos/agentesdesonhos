import { useState } from "react";
import { Maximize2, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import worldRaw from "../../../public/maps/cruise-world.geojson?raw";
import japanRaw from "../../../public/maps/circuit-japan.geojson?raw";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { groupMapStops } from "@/lib/circuits/groupMapPresentation";
import type { CircuitTour } from "@/lib/circuits";
import type { GroupCircuitMap, GroupMapCoordinate } from "@/lib/circuits/groupContent";

type Feature = { properties: { NAME?: string }; geometry: { type: string; coordinates: GroupMapCoordinate[][] | GroupMapCoordinate[][][] } };
const world = JSON.parse(worldRaw) as { features: Feature[] };
/** Opt-in detailed coastlines: the world layer is too coarse for a single-country zoom. */
const DETAIL: Record<string, { name: string; features: Feature[] }> = { japan: { name: "Japan", features: (JSON.parse(japanRaw) as { features: Feature[] }).features } };
const PT: Record<string, string> = {
  Thailand: "Tailândia", Myanmar: "Mianmar", Laos: "Laos", Cambodia: "Camboja", Vietnam: "Vietnã", Malaysia: "Malásia", Indonesia: "Indonésia", Singapore: "Singapura",
  Argentina: "Argentina", Chile: "Chile", Egypt: "Egito", Sudan: "Sudão", Libya: "Líbia", "Saudi Arabia": "Arábia Saudita", Israel: "Israel", Jordan: "Jordânia",
  Tunisia: "Tunísia", Algeria: "Argélia", Italy: "Itália", China: "China", India: "Índia", Japan: "Japão", "South Korea": "Coreia do Sul",
};
const brand = "var(--brand-primary, hsl(var(--primary)))";

function MapDrawing({ map, circuit, large }: { map: GroupCircuitMap; circuit: CircuitTour; large?: boolean }) {
  const stops = groupMapStops(circuit);
  if (!stops.length) return null;
  const W = 800, H = large ? 560 : 420, PAD = 95;
  const xs = stops.map(p => p.longitude), ys = stops.map(p => p.latitude);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = Math.cos((minY + maxY) / 2 * Math.PI / 180);
  const scale = Math.min((W - 2 * PAD) / Math.max((maxX - minX) * k, 1.2), (H - 2 * PAD) / Math.max(maxY - minY, 1.2));
  const project = ([lng, lat]: GroupMapCoordinate) => [W / 2 + (lng - (minX + maxX) / 2) * k * scale, H / 2 - (lat - (minY + maxY) / 2) * scale];
  const path = (points: GroupMapCoordinate[]) => points.map((p, i) => `${i ? "L" : "M"}${project(p).map(v => v.toFixed(1)).join(",")}`).join(" ");
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const markers = stops.map(p => {
    const [ox, oy] = project([p.longitude, p.latitude]);
    const sub = [p.start && p.end ? "Início / Término" : p.start ? "Início" : p.end ? "Término" : "", p.nights ? `${p.nights} ${p.nights === 1 ? "noite" : "noites"}` : ""].filter(Boolean).join(" • ");
    const w = Math.max(p.nome.length * 9.5, sub.length * 7.2), h = sub ? 40 : 23;
    let box = { x: ox + 16, y: oy - 18, w, h }, right = true;
    const candidates = [0, -45, 45, -90, 90, -135, 135, -180, 180];
    outer: for (const dy of candidates) for (const side of [ox < W / 2, ox >= W / 2]) {
      const next = { x: side ? ox + 16 : ox - 16 - w, y: oy - 18 + dy, w, h };
      if (next.x < 8 || next.x + w > W - 8 || next.y < 8 || next.y + h > H - 25) continue;
      if (placed.some(q => next.x < q.x + q.w + 8 && next.x + w + 8 > q.x && next.y < q.y + q.h + 6 && next.y + h + 6 > q.y)) continue;
      box = next; right = side; break outer;
    }
    placed.push(box);
    return { ...p, x: ox, y: oy, lx: right ? box.x : box.x + w, ly: box.y + 17, right, sub };
  });
  const detail = map.detailGeography ? DETAIL[map.detailGeography] : undefined;
  const features = detail ? [...world.features.filter(f => f.properties.NAME !== detail.name), ...detail.features] : world.features;
  const countries = features.map((f, i) => {
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates as GroupMapCoordinate[][]] : f.geometry.coordinates as GroupMapCoordinate[][][];
    const main = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a));
    const ring = main[0].map(project);
    const anchors: Record<string, GroupMapCoordinate> = { Argentina: [-68, -33.3], Indonesia: [111, -6.3], Malaysia: [102, 3.5], Japan: [137.6, 36.35] };
    const [lx, ly] = f.properties.NAME && anchors[f.properties.NAME] ? project(anchors[f.properties.NAME]) : [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
    return { i, d: polys.map(poly => poly.map(r => path(r) + "Z").join(" ")).join(" "), name: f.properties.NAME ? PT[f.properties.NAME] ?? "" : "", lx, ly };
  });
  const fs = large ? 1 : 1.15;
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mapa do roteiro: ${stops.map(s => s.nome).join(", ")}`} className="block h-auto w-full">
    <rect width={W} height={H} fill="var(--route-map-water)" />
    {countries.map(c => <path key={c.i} d={c.d} fill="var(--route-map-land)" stroke="var(--route-map-boundary)" strokeWidth="1" />)}
    {countries.filter(c => c.name && c.lx > 40 && c.lx < W - 40 && c.ly > 20 && c.ly < H - 20).map(c => <text key={"n" + c.i} x={c.lx} y={c.ly} textAnchor="middle" fontSize={12 * fs} fill="var(--route-map-country)">{c.name.toLocaleUpperCase("pt-BR")}</text>)}
    {map.geojson.features.filter(f => f.geometry.type === "LineString").map((f, i) => <path key={i} d={path(f.geometry.coordinates as GroupMapCoordinate[])} fill="none" stroke={brand} strokeWidth="3" strokeDasharray="8 7" strokeLinecap="round" />)}
    {markers.map(p => { const edge = p.start || p.end; return <g key={p.ordem}>
      {Math.abs(p.ly - p.y) > 25 && <line x1={p.x} y1={p.y} x2={p.lx} y2={p.ly - 5} stroke="var(--route-map-boundary)" strokeWidth="1" />}
      <circle cx={p.x} cy={p.y} r={edge ? 9 : 6} fill={edge ? brand : "var(--route-map-marker)"} stroke={brand} strokeWidth="3" />
      <text x={p.lx} y={p.ly} textAnchor={p.right ? "start" : "end"} fontSize="18" fontWeight="700" fill="var(--route-map-ink)" stroke="var(--route-map-marker)" strokeWidth="4" paintOrder="stroke">{p.nome}</text>
      {p.sub && <text x={p.lx} y={p.ly + 18} textAnchor={p.right ? "start" : "end"} fontSize="14" fontWeight="600" fill="var(--route-map-detail)" stroke="var(--route-map-marker)" strokeWidth="3" paintOrder="stroke">{p.sub}</text>}
    </g>; })}
    <text x="8" y={H - 8} fontSize="10" fill="var(--route-map-detail)">Geografia: Natural Earth · Ligações esquemáticas</text>
  </svg>;
}
export function GroupCircuitMapView({ map, circuit }: { map: GroupCircuitMap; circuit: CircuitTour }) {
  const [open, setOpen] = useState(false);
  return <>
    <figure className="relative mx-auto mt-6 w-full max-w-3xl overflow-hidden rounded-lg border border-border">
      <button type="button" onClick={() => setOpen(true)} className="block w-full cursor-zoom-in" aria-label="Ampliar mapa do roteiro"><MapDrawing map={map} circuit={circuit} /></button>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="absolute right-2 top-2 text-xs"><Maximize2 /> Ampliar mapa</Button>
    </figure>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[94dvh] max-w-5xl overflow-y-auto p-3 sm:p-4"><DialogTitle className="pr-8 text-base leading-6">Mapa do roteiro · {map.paradas.map(p => p.nome).join(" → ")}</DialogTitle>
      <TransformWrapper minScale={1} maxScale={6} wheel={{ step: 0.15 }} doubleClick={{ mode: "zoomIn" }}>
        {({ zoomIn, zoomOut, resetTransform }) => <div className="relative overflow-hidden rounded-lg border border-border">
          <TransformComponent wrapperClass="!w-full" contentClass="!w-full"><MapDrawing map={map} circuit={circuit} large /></TransformComponent>
          <div className="absolute right-2 top-2 flex gap-1">
            <Button variant="outline" size="icon" aria-label="Aumentar zoom" title="Aumentar zoom" onClick={() => zoomIn()}><ZoomIn /></Button>
            <Button variant="outline" size="icon" aria-label="Diminuir zoom" title="Diminuir zoom" onClick={() => zoomOut()}><ZoomOut /></Button>
            <Button variant="outline" size="icon" aria-label="Restaurar mapa" title="Restaurar mapa" onClick={() => resetTransform()}><RotateCcw /></Button>
          </div>
        </div>}
      </TransformWrapper><p className="text-xs text-muted-foreground">{map.nota}</p></DialogContent></Dialog>
  </>;
}
