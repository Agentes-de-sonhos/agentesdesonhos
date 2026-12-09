import type { CircuitTour } from "./types";
import { circuitNights } from "./presentation";

// Destination arrival/departure cities confirmed in the operator program/flights.
const ENDPOINTS: Record<string, [string, string]> = {
  "tailandia-2027": ["Bangkok", "Phuket"],
  "mendoza-vendimia-2027": ["Mendoza", "Mendoza"],
  "egito-nilo-2027": ["Cairo", "Cairo"],
  "tunisia-2027": ["Tunis", "Tunis"],
  "singapura-bali-2027": ["Singapura", "Nusa Dua"],
  "grupo-japao-2027": ["Tóquio", "Osaka"],
};

export function groupMapStops(circuit: CircuitTour) {
  const [start, end] = ENDPOINTS[circuit.slug] ?? [];
  return (circuit.groupContent?.map?.paradas ?? []).map(stop => ({
    ...stop, nights: circuitNights(circuit, stop.nome),
    start: stop.nome === start, end: stop.nome === end,
  }));
}