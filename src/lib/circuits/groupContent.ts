/** GeoJSON source arrays are validated in the import regression tests. */
export type GroupMapCoordinate = number[];
export interface GroupCircuitMap {
  paradas: { ordem: number; nome: string; latitude: number; longitude: number; dias?: number[] }[];
  geojson: { features: { geometry: { type: string; coordinates: GroupMapCoordinate | GroupMapCoordinate[] }; properties: Record<string, unknown> }[] };
  nota: string;
  /** Opt-in detailed coastline for single-country zooms; absent = world layer. */
  detailGeography?: "japan";
}
export interface GroupCircuitPhoto {
  url: string; alt: string; autor: string; fonte: string; licenca: string; linkLicenca: string; transformacao: string;
}
export interface GroupCircuitContent {
  included: string;
  excluded: string;
  excludedList?: string[];
  hotelsText?: string;
  flightsText?: string;
  beforeDeparture?: string;
  pendingItinerary?: string;
  regions?: { titulo: string; itens: string[] }[];
  /** Absent for single-city groups: no route to draw. */
  map?: GroupCircuitMap;
  photos: GroupCircuitPhoto[];
}