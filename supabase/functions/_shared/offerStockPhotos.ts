// Busca de fotos de destino para ofertas: até 5 do Unsplash e até 5 do Pexels, em grupos.
// Nunca usa Google Places. O filtro de pessoas é apenas textual (descrição do provedor);
// a conferência visual continua obrigatória para quem escolhe a foto.

export const UTM = "utm_source=agentes_de_sonhos&utm_medium=referral";
const MAX = 5;
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const PEOPLE = /\b(person|people|man|men|woman|women|girl|girls|boy|boys|child|children|kid|kids|crowd|tourists?|selfie|couple|portrait|family|bride|groom|lady|guy|someone|pessoas?|mulher|homem|crianca|turistas?|multidao|casal)\b/i;

export type ProviderStatus = "ok" | "empty" | "missing_key" | "error" | "skipped";
export interface StockPhoto {
  id: string; url: string; sourceUrl: string; alt: string; author: string; authorUrl: string;
  license: string; licenseUrl: string; source: "unsplash" | "pexels"; downloadLocation?: string;
}

export function landmarkQueries(destination: string): string[] {
  const city = destination.split(",")[0].trim() || destination;
  if (/^barcelona$/.test(fold(city))) {
    return ["Sagrada Familia Barcelona", "Park Guell Barcelona", "Barcelona coastline beach", "Barcelona skyline"];
  }
  return [`${city} landmark`, `${city} skyline`, `${city} old town architecture`, city];
}

const GENERIC = new Set(["landmark", "skyline", "coastline", "beach", "old", "town", "architecture", "city", "the", "de", "del", "do", "da"]);
/** Relevante = a descrição cita a cidade ou o ponto turístico buscado (palavras genéricas não contam). */
export function relevant(alt: string, query: string): boolean {
  const a = fold(alt);
  return (fold(query).match(/[a-z0-9]{3,}/g) ?? []).filter(t => !GENERIC.has(t)).some(t => a.includes(t));
}
const textOk = (s: string) => !PEOPLE.test(fold(s));
const withUtm = (u: string) => `${u}${u.includes("?") ? "&" : "?"}${UTM}`;
const httpsOn = (u: unknown, host: string, prefix = "/") => {
  if (typeof u !== "string") return false;
  try { const x = new URL(u); return x.protocol === "https:" && x.host === host && x.pathname.startsWith(prefix); } catch { return false; }
};

// deno-lint-ignore no-explicit-any
export function mapUnsplash(p: any): StockPhoto | null {
  const w = Number(p?.width), h = Number(p?.height);
  const alt = String(p?.alt_description || p?.description || "").trim();
  const raw = p?.urls?.raw;
  if (!p?.id || !alt || !(w / h >= 1.25) || !textOk(`${alt} ${p?.description ?? ""}`)) return null;
  if (!httpsOn(raw, "images.unsplash.com") || !httpsOn(p?.links?.html, "unsplash.com", "/photos/") ||
      !httpsOn(p?.links?.download_location, "api.unsplash.com", "/photos/") || !httpsOn(p?.user?.links?.html, "unsplash.com", "/@") || !p?.user?.name) return null;
  return {
    id: `unsplash:${p.id}`, url: `${raw}&w=1600&q=80&fm=jpg&fit=crop`, sourceUrl: withUtm(p.links.html),
    alt: alt.slice(0, 220), author: String(p.user.name).slice(0, 200), authorUrl: withUtm(p.user.links.html),
    license: "Unsplash License", licenseUrl: withUtm("https://unsplash.com/license"), source: "unsplash",
    downloadLocation: p.links.download_location,
  };
}

// deno-lint-ignore no-explicit-any
export function mapPexels(p: any): StockPhoto | null {
  const w = Number(p?.width), h = Number(p?.height);
  const alt = String(p?.alt || "").trim();
  const url = p?.src?.large2x;
  if (!p?.id || !alt || !(w / h >= 1.25) || !textOk(alt)) return null;
  if (!httpsOn(url, "images.pexels.com", "/photos/") || !httpsOn(p?.url, "www.pexels.com", "/photo/") ||
      !httpsOn(p?.photographer_url, "www.pexels.com", "/@") || !p?.photographer) return null;
  return {
    id: `pexels:${p.id}`, url, sourceUrl: p.url, alt: alt.slice(0, 220), author: String(p.photographer).slice(0, 200),
    authorUrl: p.photographer_url, license: "Pexels License", licenseUrl: "https://www.pexels.com/license/", source: "pexels",
  };
}

type Fetch = typeof fetch;
/** Quantos termos da consulta a descrição confirma (relevância real vem antes de popularidade). */
export function relevanceScore(alt: string, query: string): number {
  const a = fold(alt);
  return (fold(query).match(/[a-z0-9]{3,}/g) ?? []).filter(t => !GENERIC.has(t) && a.includes(t)).length;
}
// deno-lint-ignore no-explicit-any
const rawAlt = (p: any) => String(p?.alt_description || p?.description || p?.alt || "");
async function provider(
  key: string | undefined, queries: string[], call: (q: string) => Promise<unknown[]>, map: (p: unknown) => StockPhoto | null,
  tieBreak?: (p: unknown) => number,
): Promise<{ status: ProviderStatus; lists: StockPhoto[][] }> {
  if (!key) return { status: "missing_key", lists: [] };
  const settled = await Promise.allSettled(queries.map(call));
  if (settled.every(r => r.status === "rejected")) return { status: "error", lists: [] };
  const lists = settled.map((r, i) => {
    if (r.status !== "fulfilled") return [];
    // Ordenação estável: relevância textual; curtidas (só Unsplash, se vierem na busca) apenas como desempate.
    const ranked = r.value.map((raw, pos) => ({ raw, pos, score: relevanceScore(rawAlt(raw), queries[i]), tie: tieBreak?.(raw) ?? 0 }))
      .sort((a, b) => b.score - a.score || b.tie - a.tie || a.pos - b.pos).map(x => x.raw);
    return ranked.map(map).filter((x): x is StockPhoto => !!x && relevant(x.alt, queries[i]));
  });
  return { status: lists.some(l => l.length) ? "ok" : "empty", lists };
}

/** Round-robin entre consultas de pontos diferentes; elimina repetidas por id, URL, autor (preferencial) e descrição. */
export function pickVaried(lists: StockPhoto[][], taken: StockPhoto[] = [], limit = MAX): StockPhoto[] {
  const out = [...taken];
  const ids = new Set(out.map(p => p.id)), urls = new Set(out.map(p => p.url.split("?")[0]));
  const alts = new Set(out.map(p => fold(p.alt))), authors = new Set(out.map(p => p.author));
  for (const strictAuthor of [true, false]) {
    for (let i = 0; out.length < limit && lists.some(l => l.length > i); i++) {
      for (const list of lists) {
        const p = list[i];
        if (!p || out.length >= limit || ids.has(p.id) || urls.has(p.url.split("?")[0]) || alts.has(fold(p.alt))) continue;
        if (strictAuthor && authors.has(p.author)) continue;
        out.push(p); ids.add(p.id); urls.add(p.url.split("?")[0]); alts.add(fold(p.alt)); authors.add(p.author);
      }
    }
  }
  return out.slice(0, limit);
}

export async function searchStockPhotos(destination: string, keys: { unsplash?: string; pexels?: string }, f: Fetch = fetch) {
  const queries = landmarkQueries(destination);
  const get = async (url: string, headers: HeadersInit) => {
    const r = await f(url, { headers, redirect: "error", signal: AbortSignal.timeout(6500) });
    if (!r.ok) throw new Error(`status_${r.status}`);
    return r.json();
  };
  // Orçamento: no máximo 4 consultas por fonte (8 no total), sem chamada extra por foto; resultado fica em cache na função.
  const [unsplash, pexels] = await Promise.all([
    provider(keys.unsplash, queries, async q =>
      (await get(`https://api.unsplash.com/search/photos?per_page=10&orientation=landscape&content_filter=high&query=${encodeURIComponent(q)}`,
        { Authorization: `Client-ID ${keys.unsplash}`, "Accept-Version": "v1" })).results ?? [], mapUnsplash,
      // deno-lint-ignore no-explicit-any
      (p: any) => Number.isFinite(Number(p?.likes)) ? Number(p.likes) : 0),
    provider(keys.pexels, queries, async q =>
      (await get(`https://api.pexels.com/v1/search?per_page=10&orientation=landscape&query=${encodeURIComponent(q)}`,
        { Authorization: keys.pexels! })).photos ?? [], mapPexels),
  ]);
  // Até 5 por fonte, em grupos; nunca completa com fotos fracas.
  const fromUnsplash = pickVaried(unsplash.lists);
  const photos = [...fromUnsplash, ...pickVaried(pexels.lists, [], MAX).filter(p => !fromUnsplash.some(u => u.url === p.url))];
  return { photos, providers: { unsplash: unsplash.status, pexels: pexels.status } };
}

export function validUnsplashDownload(u: unknown): u is string {
  return httpsOn(u, "api.unsplash.com", "/photos/") && /^\/photos\/[A-Za-z0-9_-]+\/download$/.test(new URL(u as string).pathname);
}
