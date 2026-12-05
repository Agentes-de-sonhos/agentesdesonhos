import { useState } from "react";
import { Maximize2 } from "lucide-react";
import worldRaw from "../../../public/maps/cruise-world.geojson?raw";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { GroupCircuitMap, GroupMapCoordinate } from "@/lib/circuits/groupContent";

const world = JSON.parse(worldRaw) as { features: { geometry: { type: string; coordinates: GroupMapCoordinate[][] | GroupMapCoordinate[][][] } }[] };
function MapDrawing({ map }: { map: GroupCircuitMap }) {
  const stops = map.paradas;
  if (!stops.length) return null;
  const xs = stops.map(p => p.longitude), ys = stops.map(p => p.latitude);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = Math.cos((minY + maxY) / 2 * Math.PI / 180);
  const scale = Math.min(600 / Math.max((maxX - minX) * k, .3), 330 / Math.max(maxY - minY, .3));
  const project = ([lng, lat]: GroupMapCoordinate) => [400 + (lng - (minX + maxX) / 2) * k * scale, 230 - (lat - (minY + maxY) / 2) * scale];
  const path = (points: GroupMapCoordinate[]) => points.map((p, i) => `${i ? "L" : "M"}${project(p).join(",")}`).join(" ");
  const placed: { x: number; y: number }[] = [];
  const markers = stops.map(p => {
    const [originX, originY] = project([p.longitude, p.latitude]);
    let x = originX, y = originY;
    for (let attempt = 0; attempt < 100 && placed.some(q => Math.hypot(x - q.x, y - q.y) < 28); attempt++) {
      const angle = attempt * 2.4, radius = 18 + Math.sqrt(attempt) * 6;
      x = originX + Math.cos(angle) * radius; y = originY + Math.sin(angle) * radius;
    }
    placed.push({ x, y });
    return { ...p, x, y, originX, originY };
  });
  return <svg viewBox="0 0 800 460" role="img" aria-label="Mapa esquemático das paradas do roteiro" className="w-full bg-muted">
    {world.features.map((f, i) => {
      const polygons = f.geometry.type === "Polygon" ? [f.geometry.coordinates as GroupMapCoordinate[][]] : f.geometry.coordinates as GroupMapCoordinate[][][];
      return <path key={i} d={polygons.map(poly => poly.map(ring => path(ring) + "Z").join(" ")).join(" ")} fill="hsl(var(--background))" stroke="hsl(var(--border))" strokeWidth="1" />;
    })}
    {map.geojson.features.filter(f => f.geometry.type === "LineString").map((f, i) => <path key={i} d={path(f.geometry.coordinates as GroupMapCoordinate[])} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeDasharray="7 6" />)}
    {markers.map(p => <g key={p.ordem}><line x1={p.originX} y1={p.originY} x2={p.x} y2={p.y} stroke="hsl(var(--primary))" strokeWidth="1" /><circle cx={p.x} cy={p.y} r="12" fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth="2" /><text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill="hsl(var(--primary-foreground))">{p.ordem}</text></g>)}
    <text x="12" y="445" fontSize="12" fill="hsl(var(--muted-foreground))">Natural Earth · Ligações esquemáticas, não trajetos reais</text>
  </svg>;
}
export function GroupCircuitMapView({ map }: { map: GroupCircuitMap }) {
  const [open,setOpen] = useState(false);
  return <figure className="mt-6">
    <div className="relative overflow-hidden rounded-lg border border-border"><MapDrawing map={map} /><Button variant="outline" size="sm" className="absolute right-3 top-3 bg-background" onClick={() => setOpen(true)}><Maximize2 className="mr-2 h-4 w-4" />Ampliar mapa</Button></div>
    <figcaption className="mt-3 text-xs leading-5 text-muted-foreground">{map.nota}</figcaption>
    <ol className="mt-4 grid gap-x-5 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">{map.paradas.map(p => <li key={p.ordem}><strong className="mr-2 text-primary">{p.ordem}.</strong>{p.nome}</li>)}</ol>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90dvh] max-w-5xl overflow-y-auto"><DialogTitle>Mapa do roteiro</DialogTitle><MapDrawing map={map} /><p className="text-xs text-muted-foreground">{map.nota}</p><ol className="grid gap-2 text-sm sm:grid-cols-3">{map.paradas.map(p => <li key={p.ordem}>{p.ordem}. {p.nome}</li>)}</ol></DialogContent></Dialog>
  </figure>;
}