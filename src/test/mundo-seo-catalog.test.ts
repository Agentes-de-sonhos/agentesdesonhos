import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { BRAZIL_RESORTS } from "@/components/resorts-brasil/resortsData";
import { DISNEY_HOTELS, DISNEY_FUTURE_HOTELS } from "@/components/landing/disney/disneyHotelsCatalog";
import { UNIVERSAL_HOTEL_TEXTS } from "@/components/landing/universal/universalHotelsCatalog";
import { CLUB_MED_SNOW } from "@/lib/clubMedSnow";
import { MUNDO_SEO_PAGES, mundoSeoPage, mundoPageJsonLd } from "@/lib/mundoSeo";
import { shouldNoindexAgencyPath } from "@/lib/agencySlugRouting";
import { isAgencySearchExcluded } from "@/lib/agencySearchExclusions";
import published from "@/lib/mundoSeoPublishedOffers.json";

const hotels = [...BRAZIL_RESORTS.map(h => `/resorts-brasil/${h.slug}`), ...DISNEY_HOTELS.map(h => `/disney/hoteis/${h.slug}`), ...Object.keys(UNIVERSAL_HOTEL_TEXTS).map(slug => `/universal/hoteis/${slug}`), ...CLUB_MED_SNOW.map(h => `/club-med-neve/${h.slug}`)];
describe("complete isolated Mundo pilot", () => {
  it.each(hotels)("indexes real hotel %s only on exact Mundo hosts", path => {
    for (const host of ["omundoemcores.com.br", "www.omundoemcores.com.br"]) {
      expect(shouldNoindexAgencyPath(host, path)).toBe(false);
      expect(mundoSeoPage(host, `${path}/?utm_source=test`)?.canonical).toBe(`https://www.omundoemcores.com.br${path}`);
      expect(mundoSeoPage(host, path)?.title).toContain("O Mundo em Cores");
    }
    for (const host of ["destinoscomaju.com.br", "kaributurismo.com.br", "100limites.tur.br", "omundoemcores.com.br.evil.test", "localhost"]) {
      expect(mundoSeoPage(host, path)).toBeNull();
      expect(shouldNoindexAgencyPath(host, path)).toBe(true);
    }
  });
  it("includes the three previously excluded resorts", () => {
    for (const slug of ["sofitel-jequitimar-guaruja", "cyan-resort", "blue-tree-thermas-de-lins-resort"]) {
      expect(isAgencySearchExcluded("omundoemcores.com.br", `/resorts-brasil/${slug}`)).toBe(false);
      expect(shouldNoindexAgencyPath("omundoemcores.com.br", `/resorts-brasil/${slug}`)).toBe(false);
    }
  });
  it("preserves shared discovery files and other agency sitemaps", () => {
    expect(readFileSync("public/robots.txt", "utf8")).toBe("User-agent: *\nAllow: /\n");
    expect(readFileSync("public/sitemap.xml", "utf8")).not.toContain("www.omundoemcores.com.br");
  });
  it("keeps unknown, future, legal and private pages blocked", () => {
    for (const path of ["/resorts-brasil/not-a-hotel", "/disney/hoteis/test", ...DISNEY_FUTURE_HOTELS.map(h => `/disney/hoteis/${h.slug}`), "/gestao", "/area-do-cliente", "/politicasdeprivacidade", "/termosdeuso", "/orcamento/private", "/carteira/private"]) {
      expect(mundoSeoPage("omundoemcores.com.br", path)).toBeNull();
      expect(shouldNoindexAgencyPath("omundoemcores.com.br", path)).toBe(true);
    }
  });
  it("sitemap matches the complete eligible registry without duplicate or private URLs", () => {
    const xml = readFileSync("public/sitemap-omundoemcores.xml", "utf8");
    const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.sort()).toEqual([...Object.entries(MUNDO_SEO_PAGES).filter(([, p]) => p.sitemap !== false).map(([path]) => path), ...published.paths].map(path => `https://www.omundoemcores.com.br${path}`).sort());
    expect(hotels).toHaveLength(153);
    for (const path of hotels) expect(urls).toContain(`https://www.omundoemcores.com.br${path}`);
  });
  it("structured data uses catalogue facts and the supplied agency phone, no invented offers or ratings", () => {
    const ld = mundoPageJsonLd("/disney/hoteis/pop-century", "11999954734")!;
    expect(ld["@graph"][0]).toMatchObject({ name: "O Mundo em Cores", telephone: "+5511999954734" });
    expect(JSON.stringify(ld)).toContain('"@type":"Hotel"');
    expect(JSON.stringify(ld)).not.toMatch(/Destinos com a Ju|destinoscomaju|aggregateRating|price|availability/);
    expect(mundoPageJsonLd("/", null)!["@graph"][0]).not.toHaveProperty("telephone");
  });
});