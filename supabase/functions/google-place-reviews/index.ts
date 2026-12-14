/**
 * Avaliações públicas do Google (Places API New) para sites white-label.
 * O navegador envia SOMENTE o hostname; o Place ID vem desta allowlist
 * administrativa. Nada é persistido nem cacheado; a chave nunca sai do servidor.
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Google Maps profile /g/11y3n13dkp, verified against both Innovati share links.
const INNOVATI_PLACE_ID = "ChIJmzbYqxXlzpQRmpgyRNSgH-c";
const PLACE_BY_HOSTNAME: Record<string, string> = {
  "innovati.tur.br": INNOVATI_PLACE_ID,
  "www.innovati.tur.br": INNOVATI_PLACE_ID,
  "omundoemcores.com.br": "ChIJTZfsEsVfzpQRxxTEgPrUi30",
  "www.omundoemcores.com.br": "ChIJTZfsEsVfzpQRxxTEgPrUi30",
  "destinoscomaju.com.br": "ChIJhTnCndr3zpQRyRaMIZaR7Kw",
  "www.destinoscomaju.com.br": "ChIJhTnCndr3zpQRyRaMIZaR7Kw",
  "100limites.tur.br": "ChIJja6jcMrwnUYR1bK8iqexXQg",
  "www.100limites.tur.br": "ChIJja6jcMrwnUYR1bK8iqexXQg",
  "dricaviagens.rio": "ChIJtcpG9uG2W48RfGhKmSu3ImM",
  "www.dricaviagens.rio": "ChIJtcpG9uG2W48RfGhKmSu3ImM",
  "dricaviagens.com.br": "ChIJtcpG9uG2W48RfGhKmSu3ImM",
  "www.dricaviagens.com.br": "ChIJtcpG9uG2W48RfGhKmSu3ImM",
  "drica-presentation.preview.local": "ChIJtcpG9uG2W48RfGhKmSu3ImM",
  "briefing-20-v1.preview.local": "ChIJIayUCNDvyJQRPPvUIISIZbg",
  "curtiviagens.com.br": "ChIJIayUCNDvyJQRPPvUIISIZbg",
  "www.curtiviagens.com.br": "ChIJIayUCNDvyJQRPPvUIISIZbg",
};

/** Places que exibem as avaliações mais recentes em vez das "mais relevantes". */
const NEWEST_PLACES = new Set(["ChIJIayUCNDvyJQRPPvUIISIZbg"]);

async function fetchNewest(placeId: string, key: string) {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(placeId)}&fields=reviews&reviews_sort=newest&reviews_no_translations=true&language=pt-BR&key=${key}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const d = await resp.json().catch(() => null);
    if (!resp.ok || d?.status !== "OK") {
      console.error("google-place-reviews: newest indisponível", resp.status, d?.status ?? "");
      return null;
    }
    const list = (Array.isArray(d.result?.reviews) ? d.result.reviews : []).slice(0, 5);
    // Ordem sorteada a cada visita entre as 5 mais recentes.
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list.map((x: any) => ({
      authorAttribution: { displayName: x?.author_name ?? null, uri: x?.author_url ?? null, photoUri: x?.profile_photo_url ?? null },
      rating: x?.rating ?? null,
      text: x?.text ?? null,
      relativePublishTimeDescription: x?.relative_time_description ?? null,
      publishTime: typeof x?.time === "number" ? new Date(x.time * 1000).toISOString() : null,
      googleMapsUri: null,
      flagContentUri: null,
    }));
  } catch {
    return null;
  }
}

const FIELD_MASK = "id,displayName,rating,userRatingCount,googleMapsUri,reviews,attributions";
const TIMEOUT_MS = 8000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...corsHeaders, "Cache-Control": "no-store" } });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  let hostname = "";
  try {
    const body = await req.json();
    hostname = String(body?.hostname ?? "").trim().toLowerCase().replace(/\.$/, "").slice(0, 253);
  } catch {
    return json({ error: "Requisição inválida." }, 400);
  }
  if (!/^[a-z0-9.-]+$/.test(hostname)) return json({ error: "Requisição inválida." }, 400);

  const placeId = PLACE_BY_HOSTNAME[hostname];
  if (!placeId) return json({ enabled: false }, 404);

  const KEY = Deno.env.get("GOOGLE_PLACES_API_KEY");
  if (!KEY) {
    console.error("google-place-reviews: chave não configurada");
    return json({ error: "Avaliações indisponíveis no momento." }, 503);
  }

  const innovati = placeId === INNOVATI_PLACE_ID;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const resp = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=pt-BR`,
      { signal: ctrl.signal, headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": innovati ? `${FIELD_MASK},googleMapsLinks.reviewsUri` : FIELD_MASK } },
    );
    const r = await resp.json().catch(() => null);
    if (!resp.ok || !r?.id || (innovati && r.id !== placeId)) {
      console.error("google-place-reviews: falha", resp.status, r?.error?.status ?? "");
      return json({ error: "Avaliações indisponíveis no momento." }, 502);
    }
    // Opt-in: avaliações mais recentes (endpoint clássico com reviews_sort=newest).
    if (NEWEST_PLACES.has(placeId)) {
      const newest = await fetchNewest(placeId, KEY);
      if (newest?.length) {
        return json({
          enabled: true, id: r.id, displayName: r.displayName?.text ?? null,
          rating: r.rating ?? null, userRatingCount: r.userRatingCount ?? null,
          googleMapsUri: r.googleMapsUri ?? null,
          attributions: [], reviews: newest, sort: "newest",
        });
      }
    }
    const reviews = (Array.isArray(r.reviews) ? r.reviews : []).slice(0, 5).map((x: any) => ({
      authorAttribution: {
        displayName: x?.authorAttribution?.displayName ?? null,
        uri: x?.authorAttribution?.uri ?? null,
        photoUri: x?.authorAttribution?.photoUri ?? null,
      },
      rating: x?.rating ?? null,
      text: innovati ? (x?.originalText?.text ?? x?.text?.text ?? null) : (x?.text?.text ?? x?.originalText?.text ?? null),
      relativePublishTimeDescription: x?.relativePublishTimeDescription ?? null,
      publishTime: x?.publishTime ?? null,
      googleMapsUri: x?.googleMapsUri ?? null,
      flagContentUri: x?.flagContentUri ?? null,
    }));
    const attributions = (Array.isArray(r.attributions) ? r.attributions : []).map((a: any) => ({
      provider: a?.provider ?? null,
      providerUri: a?.providerUri ?? null,
    }));
    return json({
      enabled: true,
      id: r.id,
      displayName: r.displayName?.text ?? null,
      rating: r.rating ?? null,
      userRatingCount: r.userRatingCount ?? null,
      googleMapsUri: (innovati ? r.googleMapsLinks?.reviewsUri : null) ?? r.googleMapsUri ?? null,
      attributions,
      reviews,
    });
  } catch (e) {
    const aborted = e instanceof DOMException && e.name === "AbortError";
    console.error("google-place-reviews:", aborted ? "timeout" : "erro de rede");
    return json({ error: "Avaliações indisponíveis no momento." }, aborted ? 504 : 502);
  } finally {
    clearTimeout(timer);
  }
});
