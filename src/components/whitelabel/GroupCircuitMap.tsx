import { useState } from "react";
import { Maximize2 } from "lucide-react";
import worldRaw from "../../../public/maps/cruise-world.geojson?raw";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { GroupCircuitMap, GroupMapCoordinate } from "@/lib/circuits/groupContent";

type Feature = { properties: { NAME?: string }; geometry: { type: string; coordinates: GroupMapCoordinate[][] | GroupMapCoordinate[][][] } };
const world = JSON.parse(worldRaw) as { features: Feature[] };
const PT: Record<string, string> = {
  Thailand: "Tailândia", Myanmar: "Mianmar", Laos: "Laos", Cambodia: "Camboja", Vietnam: "Vietnã", Malaysia: "Malásia", Indonesia: "Indonésia", Singapore: "Singapura",
  Argentina: "Argentina", Chile: "Chile", Egypt: "Egito", Sudan: "Sudão", Libya: "Líbia", "Saudi Arabia": "Arábia Saudita", Israel: "Israel", Jordan: "Jordânia",
  Tunisia: "Tunísia", Algeria: "Argélia", Italy: "Itália", China: "China", India: "Índia",
};
const brand = "var(--brand-primary, hsl(var(--primary)))";

function MapDrawing({ map, large }: { map: GroupCircuitMap; large?: boolean }) {
  const stops = map.paradas;
  if (!stops.length) return null;
  const W = 800, H = large ? 560 : 420, PAD = 70;
  const xs = stops.map(p => p.longitude), ys = stops.map(p => p.latitude);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = Math.cos((minY + maxY) / 2 * Math.PI / 180);
  const scale = Math.min((W - 2 * PAD) / Math.max((maxX - minX) * k, 1.2), (H - 2 * PAD) / Math.max(maxY - minY, 1.2));
  const project = ([lng, lat]: GroupMapCoordinate) => [W / 2 + (lng - (minX + maxX) / 2) * k * scale, H / 2 - (lat - (minY + maxY) / 2) * scale];
  const path = (points: GroupMapCoordinate[]) => points.map((p, i) => `${i ? "L" : "M"}${project(p).map(v => v.toFixed(1)).join(",")}`).join(" ");
  const placed: { x: number; y: number }[] = [];
  const markers = stops.map(p => {
    const [ox, oy] = project([p.longitude, p.latitude]);
    let x = ox, y = oy;
    for (let a = 0; a < 100 && placed.some(q => Math.hypot(x - q.x, y - q.y) < 30); a++) { const ang = a * 2.4, rad = 20 + Math.sqrt(a) * 6; x = ox + Math.cos(ang) * rad; y = oy + Math.sin(ang) * rad; }
    placed.push({ x, y });
    return { ...p, x, y, ox, oy };
  });
  const countries = world.features.map((f, i) => {
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates as GroupMapCoordinate[][]] : f.geometry.coordinates as GroupMapCoordinate[][][];
    const main = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a));
    const ring = main[0].map(project);
    const lx = ring.reduce((a, p) => a + p[0], 0) / ring.length, ly = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    return { i, d: polys.map(poly => poly.map(r => path(r) + "Z").join(" ")).join(" "), name: f.properties.NAME ? PT[f.properties.NAME] ?? "" : "", lx, ly };
  });
  const fs = large ? 1 : 1.15;
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mapa do roteiro: ${stops.map(s => s.nome).join(", ")}`} className="block h-auto w-full">
    <rect width={W} height={H} fill="#cfe3ee" />
    {countries.map(c => <path key={c.i} d={c.d} fill="#f7f6f1" stroke="#bac7c9" strokeWidth="1" />)}
    {countries.filter(c => c.name && c.lx > 40 && c.lx < W - 40 && c.ly > 20 && c.ly < H - 20).map(c => <text key={"n" + c.i} x={c.lx} y={c.ly} textAnchor="middle" fontSize={12 * fs} fill="#8a9aa0" letterSpacing={2} style={{ textTransform: "uppercase" }}>{c.name}</text>)}
    {map.geojson.features.filter(f => f.geometry.type === "LineString").map((f, i) => <path key={i} d={path(f.geometry.coordinates as GroupMapCoordinate[])} fill="none" stroke={brand} strokeWidth="3" strokeDasharray="8 7" strokeLinecap="round" />)}
    {markers.map(p => { const right = p.x < W * 0.62; const lx = right ? p.x + 16 : p.x - 16; return <g key={p.ordem}>
      {(p.x !== p.ox || p.y !== p.oy) && <line x1={p.ox} y1={p.oy} x2={p.x} y2={p.y} stroke={brand} strokeWidth="1" />}
      <circle cx={p.x} cy={p.y} r="11" fill={brand} stroke="white" strokeWidth="2" />
      <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="white">{p.ordem}</text>
      <text x={lx} y={p.y + 5} textAnchor={right ? "start" : "end"} fontSize={14 * fs} fontWeight="700" fill="#16262b" stroke="white" strokeWidth="4" paintOrder="stroke">{p.nome}</text>
    </g>; })}
    <text x="8" y={H - 8} fontSize="10" fill="#52636b">Geografia: Natural Earth · Ligações esquemáticas</text>
  </svg>;
}
export function GroupCircuitMapView({ map }: { map: GroupCircuitMap }) {
  const [open, setOpen] = useState(false);
  return <>
    <figure className="relative mx-auto mt-6 max-w-xl overflow-hidden rounded-2xl border border-border">
      <button type="button" onClick={() => setOpen(true)} className="block w-full cursor-zoom-in" aria-label="Ampliar mapa do roteiro"><MapDrawing map={map} /></button>
      <button type="button" onClick={() => setOpen(true)} className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-border bg-background/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm"><Maximize2 className="h-3.5 w-3.5" /> Ampliar mapa</button>
    </figure>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-5xl p-3 sm:p-4"><DialogTitle className="px-1 text-base">Mapa do roteiro</DialogTitle><div className="overflow-hidden rounded-xl border border-border"><MapDrawing map={map} large /></div><p className="text-xs text-muted-foreground">{map.nota}</p></DialogContent></Dialog>
  </>;
}
