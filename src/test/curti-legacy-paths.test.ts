import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CURTI_DISCONTINUED_PATHS, curtiLegacyPathKind } from "@/lib/curtiLegacyPaths";

const hosts = ["curtiviagens.com.br", "www.curtiviagens.com.br"];

describe("Curti Viagens legacy URLs", () => {
  it("lists exactly the 25 discontinued addresses", () => {
    expect(CURTI_DISCONTINUED_PATHS).toHaveLength(25);
    expect(new Set(CURTI_DISCONTINUED_PATHS).size).toBe(25);
  });

  it("redirects /orlando with and without trailing slash on both hosts", () => {
    for (const host of hosts) {
      expect(curtiLegacyPathKind(host, "/orlando")).toBe("redirect");
      expect(curtiLegacyPathKind(host, "/orlando/")).toBe("redirect");
      expect(curtiLegacyPathKind(host, "/orlando/?utm=x")).toBe("redirect");
    }
  });

  it.each(CURTI_DISCONTINUED_PATHS)("marks %s as discontinued with and without trailing slash", (path) => {
    for (const host of hosts) {
      expect(curtiLegacyPathKind(host, path)).toBe("discontinued");
      expect(curtiLegacyPathKind(host, `${path}/`)).toBe("discontinued");
    }
  });

  it("leaves valid Curti pages untouched", () => {
    for (const path of ["/", "/ingressos-orlando", "/resorts-brasil/almenat", "/cruzeiros/msc/msc-musica", "/tag/outra", "/tag", "/ofertas", "/orlando/hoteis"]) {
      expect(curtiLegacyPathKind("www.curtiviagens.com.br", path)).toBeNull();
    }
  });

  it("never applies to other agencies or look-alike hosts", () => {
    for (const host of ["omundoemcores.com.br", "kaributurismo.com.br", "100limites.tur.br", "app.agentesdesonhos.com.br", "curtiviagens.com.br.evil.test", ""]) {
      expect(curtiLegacyPathKind(host, "/orlando")).toBeNull();
      for (const path of CURTI_DISCONTINUED_PATHS) expect(curtiLegacyPathKind(host, path)).toBeNull();
    }
  });

  it("keeps legacy addresses out of the sitemap and crawlable in robots.txt", () => {
    const sitemap = readFileSync("public/sitemap-curtiviagens.xml", "utf8");
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/+$/, "") || "/");
    expect(locs).not.toContain("/orlando");
    for (const path of CURTI_DISCONTINUED_PATHS) expect(locs).not.toContain(path);
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots).not.toMatch(/Disallow:\s*\/(tag|orlando)/i);
  });
});
