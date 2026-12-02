import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { searchStockPhotos } from "../_shared/offerStockPhotos.ts";

const un = (id: string, alt: string, author = id) => ({ id, width: 3000, height: 2000, alt_description: alt,
  urls: { raw: `https://images.unsplash.com/photo-${id}?ixid=x` }, links: { html: `https://unsplash.com/photos/${id}`,
  download_location: `https://api.unsplash.com/photos/${id}/download?ixid=x` }, user: { name: author, links: { html: `https://unsplash.com/@${author}` } } });
const px = (id: number, alt: string) => ({ id, width: 3000, height: 2000, alt, src: { large2x: `https://images.pexels.com/photos/${id}/a.jpeg` },
  url: `https://www.pexels.com/photo/${id}/`, photographer: `P${id}`, photographer_url: `https://www.pexels.com/@p${id}` });
const res = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

Deno.test("Unsplash primeiro; Pexels completa; filtra pessoas, retratos e repetidas", async () => {
  const f = ((url: string) => url.includes("unsplash")
    ? res({ results: [un("a", "Sagrada Familia towers"), un("a", "Sagrada Familia towers"), un("d", "aerial view of buildings"), un("b", "woman at Park Guell"), { ...un("c", "tall"), width: 1000, height: 2000 }] })
    : res({ photos: [px(1, "Barcelona beach coastline"), px(2, "Park Guell mosaic"), px(3, "crowd on beach")] })) as typeof fetch;
  const r = await searchStockPhotos("Barcelona", { unsplash: "k", pexels: "k" }, f);
  assertEquals(r.providers, { unsplash: "ok", pexels: "ok" });
  assertEquals(r.photos.map(p => p.id), ["unsplash:a", "pexels:1", "pexels:2"]);
  assert(r.photos[0].sourceUrl.includes("utm_source=") && r.photos[0].authorUrl.includes("utm_medium=referral"));
});

Deno.test("Queda do Unsplash usa Pexels; sem chaves não consulta nada", async () => {
  let calls = 0;
  const f = ((url: string) => { calls++; return url.includes("unsplash") ? res({}, 503) : res({ photos: [px(9, "Barcelona skyline")] }); }) as typeof fetch;
  const down = await searchStockPhotos("Barcelona", { unsplash: "k", pexels: "k" }, f);
  assertEquals(down.providers.unsplash, "error");
  assertEquals(down.photos.map(p => p.source), ["pexels"]);
  calls = 0;
  const none = await searchStockPhotos("Barcelona", {}, f);
  assertEquals(none, { photos: [], providers: { unsplash: "missing_key", pexels: "missing_key" } });
  assertEquals(calls, 0);
});

Deno.test("Busca as duas fontes: até 5 de cada, sem completar com fotos fracas; curtidas só desempatam", async () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ ...un(`u${i}`, `Sagrada Familia view ${i}`), likes: i }));
  const f = ((url: string) => url.includes("unsplash")
    ? res({ results: [...many, un("weak", "blue sky")] })
    : res({ photos: Array.from({ length: 8 }, (_, i) => px(i + 1, `Barcelona skyline ${i}`)) })) as typeof fetch;
  const r = await searchStockPhotos("Barcelona", { unsplash: "k", pexels: "k" }, f);
  assertEquals(r.photos.filter(p => p.source === "unsplash").length, 5);
  assertEquals(r.photos.filter(p => p.source === "pexels").length, 5);
  assertEquals(r.photos[0].id, "unsplash:u7");
  assert(!r.photos.some(p => p.id === "unsplash:weak"));
});
