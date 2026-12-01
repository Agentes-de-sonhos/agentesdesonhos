import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolveAgencySharePreview, canonicalAgencyHost } from "@/lib/agencySharePreview";

const SITES: [string, string][] = [
  ["dricaviagens.com.br", "www.dricaviagens.com.br"],
  ["essyatur.com.br", "www.essyatur.com.br"],
  ["arenatravelgroup.com.br", "www.arenatravelgroup.com.br"],
  ["pristur.com.br", "www.pristur.com.br"],
  ["100limites.tur.br", "www.100limites.tur.br"],
  ["destinoscomaju.com.br", "www.destinoscomaju.com.br"],
  ["omundoemcores.com.br", "www.omundoemcores.com.br"],
  ["www.paraisoviagens.com", "paraisoviagens.com"],
  ["innovati.tur.br", "www.innovati.tur.br"],
  ["www.innovati.tur.br", "www.innovati.tur.br"],
  ["shoppingviagens.com.br", "www.shoppingviagens.com.br"],
  ["www.shoppingviagens.com.br", "www.shoppingviagens.com.br"],
  ["immturismo.com.br", "www.immturismo.com.br"],
  ["www.immturismo.com.br", "www.immturismo.com.br"],
];

describe("SEO das agências no ar", () => {
  it.each(SITES)("%s tem cartão do WhatsApp e canônica no próprio domínio", (host, canon) => {
    expect(canonicalAgencyHost(host)).toBe(canon);
    expect(resolveAgencySharePreview(host)?.canonical).toBe(`https://${canon}/`);
  });
  it("robots.txt compartilhado não declara domínios ou sitemaps de agências", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots).not.toMatch(/^Sitemap:/im);
    expect(robots).not.toMatch(/https?:\/\//i);
  });
  it("robots.txt mantém apenas a liberação de rastreamento, sem menção a plataformas", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).not.toMatch(/lovable/i);
    expect(robots).not.toMatch(/^Disallow:/im);
    expect(robots.trim().split("\n")).toEqual(["User-agent: *", "Allow: /"]);
  });
});

it("IMM lista apenas as páginas principais no host canônico e usa seu próprio cartão", () => {
  const canonical = "https://www.immturismo.com.br/";
  const xml = readFileSync("public/sitemap-imm.xml", "utf8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(urls).toEqual([
    "", "ingressos-orlando", "disney", "universal", "resorts-brasil",
    "cruzeiros/temporada-brasileira-2026-2027", "circuitos/leste-europeu-premium-2027",
    "locacao-de-carro", "seguro-viagem",
  ].map((path) => canonical + path));
  expect(resolveAgencySharePreview("immturismo.com.br")?.image).toBe(`${canonical}og/share-imm.jpg`);
  expect(readFileSync("public/og/share-imm.jpg").subarray(0, 3).toString("hex")).toBe("ffd8ff");
});
