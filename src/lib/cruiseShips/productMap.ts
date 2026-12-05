import type { CruiseShipContent } from "./types";

type Product = NonNullable<CruiseShipContent["routes"]["products"]>[number];

/** An unordered example may display known points, never a suggested route line. */
export function cruiseProductMap(product: Product | null, coordinates: CruiseShipContent["routes"]["coordinates"]) {
  const ports = product?.unorderedPorts ?? product?.days.map(d => d.port).filter(p => p !== "Navegação") ?? [];
  const missing = [...new Set(ports.filter(p => !coordinates[p]))];
  return {
    ports: ports.filter(p => coordinates[p]),
    missing,
    drawLine: Boolean(product && !product.unorderedPorts && ports.length > 1 && missing.length === 0),
  };
}