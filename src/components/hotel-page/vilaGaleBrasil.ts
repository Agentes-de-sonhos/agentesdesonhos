import entries from "./vilaGaleBrasil.json";
import type { HotelPageData } from "./types";

/** Official Vila Galé photography and a dated Google snapshot; no guest photos. */
export const VILA_GALE_RESORTS = entries as { uf: string; website: string; hotel: HotelPageData }[];
export const getVilaGaleResort = (slug: string) => VILA_GALE_RESORTS.find(({ hotel }) => hotel.slug === slug)?.hotel;
