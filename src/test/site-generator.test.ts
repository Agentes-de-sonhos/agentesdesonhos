import { describe, it, expect } from "vitest";
import { createGeneratorDraft, siteGeneratorSchema, saveGeneratorDraft, loadGeneratorDrafts, generatorStorageKey, moveGeneratorSection, newGeneratorItinerary, generatorReviewIssues } from "@/lib/siteGenerator";
import { buildGeneratorPreview } from "@/lib/siteGeneratorProfile";
import { generatorPreviewContext, registerGeneratorPreview, GENERATOR_PREVIEW_HOST } from "@/lib/siteGeneratorPreviewRegistry";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { cadasturCertificateFor } from "@/components/whitelabel/CadasturSeal";

describe("Gerador de sites — primeira entrega isolada", () => {
  it("exige exatamente três banners", () => {
    const d = createGeneratorDraft();
    expect(siteGeneratorSchema.safeParse(d).success).toBe(true);
    expect(d.hero).toHaveLength(3);
    expect(siteGeneratorSchema.safeParse({ ...d, hero: d.hero.slice(0, 2) }).success).toBe(false);
    expect(siteGeneratorSchema.safeParse({ ...d, hero: [...d.hero, d.hero[0]] }).success).toBe(false);
  });
  it("exige exatamente seis destaques", () => {
    const d = createGeneratorDraft();
    expect(d.highlights).toHaveLength(6);
    expect(siteGeneratorSchema.safeParse({ ...d, highlights: d.highlights.slice(0, 5) }).success).toBe(false);
  });
  it("aceita de um a cinco roteiros, nunca zero ou seis", () => {
    const d = createGeneratorDraft();
    expect(siteGeneratorSchema.safeParse({ ...d, itineraries: [] }).success).toBe(false);
    expect(siteGeneratorSchema.safeParse({ ...d, itineraries: Array.from({ length: 5 }, () => newGeneratorItinerary("italia")) }).success).toBe(true);
    expect(siteGeneratorSchema.safeParse({ ...d, itineraries: Array.from({ length: 6 }, () => newGeneratorItinerary("leste")) }).success).toBe(false);
  });
  it("telefone fixo é opcional", () => {
    const d = createGeneratorDraft();
    d.institutional.phone = "";
    expect(siteGeneratorSchema.safeParse(d).success).toBe(true);
  });
  it("separa rascunhos por administrador e preserva alterações na recarga", () => {
    const memory = new Map<string, string>();
    const storage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, v: string) => { memory.set(key, v); } };
    const a = createGeneratorDraft(); a.institutional.name = "Agência A";
    const b = createGeneratorDraft(); b.institutional.name = "Agência B";
    saveGeneratorDraft(storage, "admin-a", a); saveGeneratorDraft(storage, "admin-b", b);
    a.hero[0].title = "Orlando em família";
    saveGeneratorDraft(storage, "admin-a", a);
    expect(loadGeneratorDrafts(storage, "admin-a")).toHaveLength(1);
    expect(loadGeneratorDrafts(storage, "admin-a")[0].hero[0].title).toBe("Orlando em família");
    expect(loadGeneratorDrafts(storage, "admin-b")[0].institutional.name).toBe("Agência B");
    expect(generatorStorageKey("admin-a")).not.toBe(generatorStorageKey("admin-b"));
  });
  it("não perde uma seção ao reordenar e preserva sua desativação", () => {
    const d = createGeneratorDraft(); d.sections[0].enabled = false;
    const next = moveGeneratorSection(d.sections, 0, 1);
    expect(next[1].key).toBe("signature"); expect(next[1].enabled).toBe(false);
    expect(next.map((s) => s.key).sort()).toEqual(d.sections.map((s) => s.key).sort());
    expect(moveGeneratorSection(d.sections, 0, -1)).toBe(d.sections);
  });
  it("não aceita fotos remotas, SVG ativo ou endereços sem HTTPS", () => {
    const d = createGeneratorDraft();
    expect(siteGeneratorSchema.safeParse({ ...d, identity: { ...d.identity, logo: "data:image/svg+xml;base64,PHN2Zz4=" } }).success).toBe(false);
    expect(siteGeneratorSchema.safeParse({ ...d, institutional: { ...d.institutional, instagram: "javascript:alert(1)" } }).success).toBe(false);
    expect(siteGeneratorSchema.safeParse({ ...d, institutional: { ...d.institutional, instagram: "http://example.com" } }).success).toBe(false);
  });
  it("rascunho não muda os perfis oficiais nem funciona fora da rota restrita", () => {
    const official = resolveSiteProfile("www.curtiviagens.com.br");
    const d = createGeneratorDraft(); d.institutional.name = "Agência Piloto";
    const value = buildGeneratorPreview(d);
    window.history.replaceState({}, "", "/admin/gerar-sites/previa/teste");
    const cleanup = registerGeneratorPreview(value);
    expect(generatorPreviewContext(GENERATOR_PREVIEW_HOST)?.draft.institutional.name).toBe("Agência Piloto");
    expect(generatorPreviewContext("www.curtiviagens.com.br")).toBeNull();
    expect(resolveSiteProfile("www.curtiviagens.com.br")).toBe(official);
    window.history.replaceState({}, "", "/");
    expect(generatorPreviewContext(GENERATOR_PREVIEW_HOST)).toBeNull();
    cleanup();
  });
  it("sem certificado, selo autorizado não abre documento de outra agência", () => {
    const d = createGeneratorDraft(); d.institutional.cadastur = "Registro informado";
    window.history.replaceState({}, "", "/admin/gerar-sites/previa/teste");
    const cleanup = registerGeneratorPreview(buildGeneratorPreview(d));
    expect(cadasturCertificateFor(GENERATOR_PREVIEW_HOST)?.url).toBe("");
    cleanup(); window.history.replaceState({}, "", "/");
  });
  it("sem informação autorizada, não inventa credenciamento", () => {
    const d = createGeneratorDraft();
    window.history.replaceState({}, "", "/admin/gerar-sites/previa/teste");
    const cleanup = registerGeneratorPreview(buildGeneratorPreview(d));
    expect(cadasturCertificateFor(GENERATOR_PREVIEW_HOST)).toBeNull();
    cleanup(); window.history.replaceState({}, "", "/");
  });
  it("canonical de lançamento exige domínio sem protocolo ou caminho", () => {
    const d = createGeneratorDraft(); d.seo.domain = "https://www.agencia.com.br/sobre";
    expect(generatorReviewIssues(d).some((issue) => issue.step === 7 && issue.message.includes("domínio oficial"))).toBe(true);
    d.seo.domain = "www.agencia.com.br";
    expect(generatorReviewIssues(d).some((issue) => issue.step === 7 && issue.message.includes("domínio oficial"))).toBe(false);
  });
});