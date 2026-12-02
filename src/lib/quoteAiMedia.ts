import { supabase } from "@/integrations/supabase/client";
import { classifyMatches, normalizeText } from "@/lib/hotelPlaceMatch";
import { makeGplaceRef } from "@/lib/serviceImages";
import { fetchDestinationPhotos } from "@/components/quote/DestinationIntroEditor";
import type { PendingService } from "@/lib/quoteAiPending";

/** Fotos automáticas por hotel no "Criar com IA" (referências estáveis do Google, sem URL temporária). */
export const AI_HOTEL_PHOTOS = 5;

type Prediction = { place_id: string; name: string; secondary: string; is_hotel?: boolean };

/** Só aceita correspondência segura (mesma regra da busca automática do editor). */
export function pickSafeHotel(name: string, city: string, hotels: Prediction[]): Prediction | null {
  if (!name.trim() || !city.trim() || !hotels.length) return null;
  const match = classifyMatches({ hotelName: name.trim(), city: city.trim() }, hotels.map((h) => ({
    place_id: h.place_id, name: h.name, formatted_address: h.secondary, types: h.is_hotel === true ? ["lodging"] : [],
  })));
  const best = match.best;
  if (!best || best.nameScore < 0.9) return null;
  if (!normalizeText(best.candidate.formatted_address).includes(normalizeText(city))) return null;
  return hotels.find((h) => h.place_id === best.candidate.place_id) || null;
}

async function resolveHotel(name: string, city: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.functions.invoke("hotel-autocomplete", { body: { input: name.trim(), city: city.trim() } });
    if (error || data?.error) return null;
    const list: Prediction[] = (data?.predictions || []).filter((p: Prediction) => typeof p?.place_id === "string" && p.place_id && typeof p.name === "string");
    return pickSafeHotel(name, city, list)?.place_id ?? null;
  } catch { return null; }
}

/**
 * Vincula cada hospedagem ao hotel do Google (só com correspondência segura) e inclui as fotos.
 * Hotéis ambíguos ficam sem foto para o agente escolher no editor.
 */
export async function attachHotelPhotos(services: PendingService[], fallbackCity: string): Promise<{ services: PendingService[]; matched: number; hotels: number }> {
  let matched = 0, hotels = 0;
  const out = await Promise.all(services.map(async (s) => {
    if (s.service_type !== "hotel") return s;
    hotels++;
    const d = (s.service_data || {}) as Record<string, any>;
    if (d.place_id || (s.image_urls && s.image_urls.length)) return s;
    const name = String(d.hotel_name || d.name || d.nome_hotel || s.option_label || "");
    const city = String(d.city || d.cidade || fallbackCity || "").split(",")[0].trim();
    const placeId = await resolveHotel(name, city);
    if (!placeId) return s;
    matched++;
    return { ...s, service_data: { ...d, place_id: placeId }, image_urls: Array.from({ length: AI_HOTEL_PHOTOS }, (_, i) => makeGplaceRef(placeId, i)) };
  }));
  return { services: out, matched, hotels };
}

/** Foto de capa do destino principal (primeira cidade). Vazio quando não encontrar. */
export async function destinationCover(destination: string | null | undefined): Promise<string[]> {
  const main = (destination || "").split(",")[0]?.trim();
  if (!main) return [];
  try { return await fetchDestinationPhotos(main); } catch { return []; }
}
