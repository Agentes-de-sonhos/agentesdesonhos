import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { commonsImageResults, commonsLocation, normalizeDestination } from "../_shared/offerDestinationCommons.ts";
import { searchStockPhotos, validUnsplashDownload } from "../_shared/offerStockPhotos.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
// deno-lint-ignore no-explicit-any
type Result = { photos: any[]; providers?: Record<string, string> };
const cache = new Map<string, { until: number; result: Result }>();
const pending = new Map<string, Promise<Result>>();
const lastRequest = new Map<string, number>();

async function search(destination: string) {
  const place = commonsLocation(destination);
  const country = destination.split(",").slice(1).join(" ").trim();
  const common = {
    action: "query", format: "json", formatversion: "2", prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata|sha1", iiurlwidth: "1280",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Restrictions",
  };
  async function get(useCategory: boolean) {
    const params = new URLSearchParams({ ...common, ...(useCategory ? {
      generator:"categorymembers", gcmtitle:place.category, gcmtype:"file", gcmlimit:"42",
    } : { generator:"search", gsrsearch:`intitle:"${place.query}" ${country ? `"${country}" ` : ""}filetype:bitmap`, gsrnamespace:"6", gsrlimit:"28" }) });
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": "AgentesDeSonhosOfferPhotos/1.0 (https://agentesdesonhos.com.br/)", "Accept": "application/json" },
      redirect: "error", signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) throw new Error("commons_unavailable");
    const data = await response.json();
    if (data.error) throw new Error("commons_unavailable");
    return commonsImageResults(data.query?.pages ?? [], place.label, useCategory, place.query);
  }
  const curated = place.category ? await get(true) : [];
  if (curated.length >= 5) return curated;
  const rest = await get(false).catch(error => { if (curated.length) return []; throw error; });
  return [...curated, ...rest.filter(photo => !curated.some(x => x.id === photo.id || x.url === photo.url))].slice(0,5);
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ error: "Entre na gestão da agência para buscar fotos." }, 401);
  const declaredSize = Number(req.headers.get("content-length") || "0");
  if (declaredSize > 1024) return json({ error: "Busca muito longa." }, 413);
  try {
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } });
    const { data: user, error } = await client.auth.getUser();
    if (error || !user.user?.id) return json({ error: "Entre na gestão da agência para buscar fotos." }, 401);
    const permitted = await client.from("agency_offer_settings").select("agency_owner_id").eq("enabled",true).limit(1);
    if (permitted.error || !permitted.data?.length) return json({ error: "Busca disponível para agências com o módulo de ofertas." }, 403);
    const raw = await req.text();
    if (raw.length > 1024) return json({ error: "Busca muito longa." }, 413);
    let body; try { body = JSON.parse(raw); } catch { return json({ error: "Busca inválida." }, 400); }
    if (body?.action === "unsplash_download") {
      // Registro de uso exigido pelo Unsplash: só quando a foto é efetivamente escolhida.
      const key = Deno.env.get("UNSPLASH_ACCESS_KEY");
      if (!validUnsplashDownload(body?.downloadLocation)) return json({ error: "Foto inválida." }, 400);
      if (!key) return json({ tracked: false });
      const r = await fetch(body.downloadLocation, { headers: { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" },
        redirect: "error", signal: AbortSignal.timeout(6500) }).catch(() => null);
      return json({ tracked: !!r?.ok });
    }
    const stock = body?.sources === "stock";
    const destination = normalizeDestination(body?.destination);
    if (destination.length < 3) return json({ error: "Informe a cidade e, se possível, o país." }, 400);
    const key = `${stock ? "stock" : "commons"}:${destination.toLowerCase()}`;
    const now = Date.now();
    const found = cache.get(key);
    if (found && found.until > now) return json(found.result);
    if (now - (lastRequest.get(user.user.id) ?? 0) < 2500) return json({ error: "Aguarde um instante e tente novamente." }, 429);
    if (lastRequest.size >= 512) lastRequest.delete(lastRequest.keys().next().value!);
    lastRequest.set(user.user.id, now);
    let request = pending.get(key);
    if (!request) {
      if (pending.size >= 3) return json({ error: "Busca ocupada. Tente novamente em instantes." }, 429);
      request = (stock
        ? searchStockPhotos(destination, { unsplash: Deno.env.get("UNSPLASH_ACCESS_KEY") ?? undefined, pexels: Deno.env.get("PEXELS_API_KEY") ?? undefined })
        : search(destination).then(photos => ({ photos }))).finally(() => pending.delete(key));
      pending.set(key, request);
    }
    const result = await request;
    if (cache.size >= 256) cache.delete(cache.keys().next().value!);
    if (result.photos.length) cache.set(key, { until: now + 30 * 60_000, result });
    return json(result);
  } catch {
    return json({ error: "Não foi possível buscar fotos agora. Você ainda pode inserir o link de uma imagem." }, 502);
  }
});
