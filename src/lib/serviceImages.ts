import { supabase } from "@/integrations/supabase/client";

/**
 * Estabilidade de imagens de serviços (hospedagem, atrações, etc.)
 *
 * Problema histórico: fotos do Google Places eram persistidas como a URL final
 * resolvida (`lh3.googleusercontent.com/place-photos/...`). Essas URLs são
 * temporárias — a geração de tokens `AJRVUZ…` foi revogada pelo Google e passou
 * a responder 403, quebrando orçamentos publicados.
 *
 * Arquitetura atual:
 * - Imagens próprias/licenciadas → URL estável do Storage (persistida).
 * - Imagens do Google Places → persistimos APENAS uma referência estável
 *   `gplace://{place_id}/{index}` e resolvemos a foto em tempo de execução pela
 *   API oficial (Edge Function `hotel-photos`). Nada é copiado para o Storage.
 */

export const GPLACE_PREFIX = "gplace://";

export type ServiceImageOrigin = "uploaded" | "licensed_external" | "google_places" | "fallback";

export interface ResolvedServiceImage {
  /** URL utilizável em <img src>. `null` quando não foi possível resolver. */
  src: string | null;
  origin: ServiceImageOrigin;
  /** Valor persistido (URL do Storage ou referência gplace://). */
  ref: string;
  /** Atribuições obrigatórias retornadas pela API do Google. */
  attributions: string[];
}

export function makeGplaceRef(placeId: string, index: number): string {
  return `${GPLACE_PREFIX}${placeId}/${index}`;
}

export function parseGplaceRef(ref: string): { placeId: string; index: number } | null {
  if (!ref?.startsWith(GPLACE_PREFIX)) return null;
  const rest = ref.slice(GPLACE_PREFIX.length);
  const slash = rest.lastIndexOf("/");
  if (slash <= 0) return null;
  const placeId = rest.slice(0, slash);
  const index = Number(rest.slice(slash + 1));
  if (!placeId || !Number.isFinite(index) || index < 0) return null;
  return { placeId, index };
}

/** URLs temporárias do Google que nunca deveriam ter sido persistidas. */
export function isGooglePhotoUrl(url: string): boolean {
  return /googleusercontent\.com\/place-photos|maps\.googleapis\.com\/maps\/api\/place\/photo/i.test(url || "");
}

export function isGoogleImageRef(ref: string): boolean {
  return !!parseGplaceRef(ref) || isGooglePhotoUrl(ref);
}

export interface PlacePhoto {
  url: string;
  thumb_url: string;
  attributions?: string[];
}

// Cache apenas em memória (sessão), sem persistência — conforme termos do Google.
// Chave: place_id + índice + tamanho, para nunca repetir uma chamada cobrada.
const placePhotoCache = new Map<string, Promise<PlacePhoto | null>>();
/** Espelho síncrono do cache: permite entregar a foto já resolvida no primeiro render. */
const resolvedPhotoCache = new Map<string, PlacePhoto | null>();

const DISPLAY_WIDTH = 1600;

function photoCacheKey(placeId: string, index: number, size: number) {
  return `${placeId}|${index}|${size}`;
}

/** Foto já resolvida nesta sessão (`undefined` = ainda não resolvida). */
export function getCachedPlacePhoto(
  placeId: string,
  index: number,
  size: number = DISPLAY_WIDTH,
): PlacePhoto | null | undefined {
  return resolvedPhotoCache.get(photoCacheKey(placeId, index, size));
}

/**
 * Resolve UMA foto persistida (`gplace://place/index`) com no máximo uma
 * chamada cobrada de Places Photo — nunca o lote inteiro do lugar.
 */
export function fetchPlacePhoto(
  placeId: string,
  index: number,
  size: number = DISPLAY_WIDTH,
): Promise<PlacePhoto | null> {
  const key = photoCacheKey(placeId, index, size);
  const cached = placePhotoCache.get(key);
  if (cached) return cached;
  const p = supabase.functions
    .invoke("hotel-photos", { body: { place_id: placeId, photo_index: index, size } })
    .then(({ data, error }) => {
      if (error) throw error;
      const photo = (data?.photo ?? data?.photos?.[0] ?? null) as PlacePhoto | null;
      resolvedPhotoCache.set(key, photo);
      return photo;
    })
    .catch((e) => {
      console.warn("[serviceImages] falha ao resolver foto do Google Places", placeId, index, e?.message || e);
      placePhotoCache.delete(key);
      resolvedPhotoCache.set(key, null);
      return null;
    });
  placePhotoCache.set(key, p);
  return p;
}

/**
 * Snapshot SÍNCRONO das imagens: URLs diretas são utilizáveis imediatamente e
 * referências do Google já resolvidas nesta sessão vêm do cache em memória.
 * Referências ainda não resolvidas ficam com `src: null` e são completadas pelo
 * `resolveServiceImages`.
 */
export function buildSyncServiceImages(
  refs: string[],
  placeId?: string | null,
): ResolvedServiceImage[] {
  const list = (refs || []).filter(Boolean);
  let legacyCursor = 0;
  return list.map((ref) => {
    const gp = parseGplaceRef(ref);
    if (gp) {
      const photo = getCachedPlacePhoto(gp.placeId, gp.index);
      return {
        ref,
        origin: "google_places" as const,
        src: photo?.url ?? null,
        attributions: photo?.attributions ?? [],
      };
    }
    if (isGooglePhotoUrl(ref)) {
      const photo = placeId ? getCachedPlacePhoto(placeId, legacyCursor) : null;
      legacyCursor += 1;
      return {
        ref,
        origin: "google_places" as const,
        src: photo?.url ?? (placeId ? null : ref),
        attributions: photo?.attributions ?? [],
      };
    }
    return { ref, origin: "uploaded" as const, src: ref, attributions: [] };
  });
}

/** Há referências do Google que ainda dependem de resolução assíncrona? */
export function hasPendingGoogleRefs(refs: string[], placeId?: string | null): boolean {
  const list = (refs || []).filter(Boolean);
  let legacyCursor = 0;
  return list.some((ref) => {
    const gp = parseGplaceRef(ref);
    if (gp) return getCachedPlacePhoto(gp.placeId, gp.index) === undefined;
    if (isGooglePhotoUrl(ref)) {
      const idx = legacyCursor;
      legacyCursor += 1;
      if (!placeId) return false;
      return getCachedPlacePhoto(placeId, idx) === undefined;
    }
    return false;
  });
}


/**
 * Resolve uma lista persistida de imagens para URLs utilizáveis.
 * Referências `gplace://` e URLs legadas do Google são substituídas pelas fotos
 * atuais do lugar; imagens próprias são mantidas como estão.
 */
export async function resolveServiceImages(
  refs: string[],
  placeId?: string | null,
): Promise<ResolvedServiceImage[]> {
  const list = (refs || []).filter(Boolean);

  let legacyCursor = 0;
  const out: ResolvedServiceImage[] = [];
  for (const ref of list) {
    const gp = parseGplaceRef(ref);
    if (gp) {
      const photo = await fetchPlacePhoto(gp.placeId, gp.index);
      out.push({
        ref,
        origin: "google_places",
        src: photo?.url ?? null,
        attributions: photo?.attributions ?? [],
      });
      continue;
    }
    if (isGooglePhotoUrl(ref)) {
      // Legado: tenta re-resolver pela mesma posição; sem place_id, mantém a URL
      // antiga (o componente aplica fallback caso ela falhe).
      const photo = placeId ? await fetchPlacePhoto(placeId, legacyCursor) : null;
      legacyCursor += 1;
      out.push({
        ref,
        origin: "google_places",
        src: photo?.url ?? (placeId ? null : ref),
        attributions: photo?.attributions ?? [],
      });
      continue;
    }
    out.push({ ref, origin: "uploaded", src: ref, attributions: [] });
  }
  return out;
}

/**
 * Deriva o place_id de um serviço de viagem/orçamento, considerando a coluna de
 * primeira classe e os campos legados dentro de `service_data`.
 */
export function resolveServicePlaceId(service: any): string | null {
  return (
    service?.place_id ??
    service?.service_data?.place_id ??
    service?.service_data?.google_place_id ??
    null
  );
}

// Trip services keep photos in a list (`image_urls`) plus a legacy single cover
// (`image_url`). The editor shows the list and falls back to the cover, so a
// removal must update both or the removed photo comes back.
export function removeServiceImage(imageUrl: string | null | undefined, imageUrls: string[] | null | undefined, url: string) {
  const next = (imageUrls || []).filter(u => u !== url);
  const cover = next.length === 0 ? null : !imageUrl || imageUrl === url ? next[0] : imageUrl;
  return { image_url: cover, image_urls: next };
}
