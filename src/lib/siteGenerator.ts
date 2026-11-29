import { z } from "zod";
import { DEFAULT_SECTIONS, type AgencySectionKey } from "@/lib/agencySiteConfig";

export const GENERATOR_STORAGE_VERSION = 1;
export const GENERATOR_STEPS = ["Institucional", "Identidade", "Navegação", "Capa", "Página inicial", "Internas e roteiros", "Rodapé", "Revisão"];
export const GENERATOR_NAV = [
  { key: "home", label: "Início", to: "/" },
  { key: "highlights", label: "Destaques", to: "/#destinos" },
  { key: "specialties", label: "Especialidades", to: "/#campanhas" },
  { key: "disney", label: "Disney", to: "/disney", parent: "specialties" },
  { key: "universal", label: "Universal", to: "/universal", parent: "specialties" },
  { key: "orlando", label: "Parques e ingressos", to: "/#ingressos-orlando", parent: "specialties" },
  { key: "xcaret", label: "Xcaret", to: "/xcaret", parent: "specialties" },
  { key: "visa", label: "Visto americano", to: "/visto-americano", parent: "specialties" },
  { key: "cruises", label: "Cruzeiros 2026/2027", to: "/cruzeiros/temporada-brasileira-2026-2027", parent: "specialties" },
  { key: "resorts", label: "Resorts Brasil", to: "/resorts-brasil", parent: "specialties" },
  { key: "snow", label: "Club Med na neve", to: "/club-med-neve", parent: "specialties" },
  { key: "itineraries", label: "Roteiros especiais", to: "/roteiros", parent: "specialties" },
  { key: "dmc", label: "Portugal", to: "/dmc-portugal", parent: "specialties" },
  { key: "blog", label: "Blog", to: "/blog" },
  { key: "about", label: "Sobre", to: "/#sobre" },
  { key: "team", label: "Quem somos", to: "/#equipe", parent: "about" },
  { key: "reviews", label: "Avaliações do Google", to: "/#avaliacoes", parent: "about" },
  { key: "faq", label: "Dúvidas frequentes", to: "/#faq", parent: "about" },
  { key: "news", label: "Novidades", to: "/#novidades" },
  { key: "client", label: "Área do Cliente", to: "/area-do-cliente" },
  { key: "cadastur", label: "Cadastur", to: "#cadastur" },
];

const text = z.string().max(12000);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const media = z.string().max(1500000).refine((v) => !v || /^data:(image\/(png|jpeg|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(v), "Arquivo local inválido");
const url = z.string().max(1000).refine((v) => !v || /^https:\/\//.test(v) && (() => { try { return new URL(v).protocol === "https:"; } catch { return false; } })(), "Use um endereço HTTPS válido");
const styleSchema = z.object({ kicker: color, title: color, subtitle: color, description: color, button: color });
export const generatorSectionSchema = z.object({
  key: z.string().max(50), enabled: z.boolean(), background: z.enum(["white", "soft", "primary", "secondary"]),
  kicker: text, title: text, subtitle: text, content: text,
  style: styleSchema.optional(),
});
export const generatorItinerarySchema = z.object({
  id: z.string(), template: z.enum(["italia", "leste"]), title: text,
  days: z.array(z.object({ title: text, description: text })).min(1).max(60),
  inclusions: text, gallery: z.array(media).max(10),
});
export const siteGeneratorSchema = z.object({
  schemaVersion: z.literal(1), id: z.string(), updatedAt: z.string(),
  institutional: z.object({ name: text, legalName: text, cnpj: text, cadastur: text, certificate: media, location: text, city: text, state: text, hours: text, timezone: text, whatsapp: text, phone: text, email: text, clientUrl: url, googleUrl: url, groupUrl: url, instagram: url, facebook: url, tiktok: url, youtube: url }),
  identity: z.object({ logo: media, favicon: media, primary: color, secondary: color, cruiseColor: z.enum(["primary", "secondary"]), intro: z.boolean(), preset: z.enum(["modern", "luxury"]), headingFont: z.enum(["Plus Jakarta Sans", "Cormorant Garamond", "Cinzel", "Inter"]), bodyFont: z.enum(["Manrope", "Plus Jakarta Sans", "Inter", "Cinzel"]), style: styleSchema }),
  navigation: z.record(z.boolean()),
  hero: z.array(z.object({ kicker: text, title: text, subtitle: text, imageSlot: z.enum(["orlandoMagicKingdom", "cruzeiro", "europa", "praia", "resort"]), image: media })).length(3, "São necessários três banners"),
  sections: z.array(generatorSectionSchema).max(40).refine((items) => new Set(items.map((s) => s.key)).size === items.length, "Seções repetidas"),
  highlights: z.array(z.object({ title: text, text: text, image: media })).length(6, "São necessários seis destaques"),
  faq: z.array(z.object({ q: text, a: text })).max(20),
  consultants: z.object({ disney: z.object({ name: text, photo: media }), universal: z.object({ name: text, photo: media }), teamPhoto: media }),
  itineraries: z.array(generatorItinerarySchema).min(1).max(5, "Máximo de cinco roteiros"),
  footer: z.object({ privacy: text, terms: text }),
  seo: z.object({ domain: z.string().max(253), dnsReady: z.boolean(), title: text, description: text }),
});
export type SiteGeneratorDraft = z.infer<typeof siteGeneratorSchema>;
export type GeneratorSection = z.infer<typeof generatorSectionSchema>;
export type GeneratorItinerary = z.infer<typeof generatorItinerarySchema>;

export const GENERATOR_SECTION_LABELS: Record<string, string> = {
  ...Object.fromEntries(DEFAULT_SECTIONS.map((s) => [s.key, s.label])),
  signature: "Consultoria completa", authority: "Cruzeiros", modules: "Xcaret e experiências", concierge: "Sua viagem realmente importa", about: "Quem cuida da sua viagem", visa: "Visto americano", social: "Redes sociais",
};
export const GENERATOR_SECTION_IDS: Record<string, string> = {
  signature: "assinatura", blog: "blog", offers: "ofertas", highlights: "destaques", orlando: "ingressos-orlando", visa: "visto-americano", authority: "autoridade", resorts: "resorts", about: "sobre", differentials: "diferenciais", concierge: "concierge", faq: "faq", newsletter: "novidades", social: "redes-sociais", modules: "campanhas", destinations: "destinos", dmc: "dmc", credentials: "credenciais", team: "equipe", avaliacoes: "avaliacoes", testimonials: "depoimentos", sports: "esportes",
};
export function newGeneratorItinerary(template: "italia" | "leste"): GeneratorItinerary {
  return { id: crypto.randomUUID(), template, title: "", days: [{ title: "Chegada", description: "" }], inclusions: "", gallery: [] };
}
export function createGeneratorDraft(): SiteGeneratorDraft {
  const primary = "#165C70", secondary = "#E4B965";
  const style = { kicker: primary, title: "#1B252B", subtitle: "#46565E", description: "#46565E", button: primary };
  const ordered = ["signature", "blog", "offers", "highlights", "orlando", "visa", "authority", "resorts", "about", "differentials", "concierge", "faq", "newsletter", "social", "modules", "destinations", "dmc", "credentials", "team", "avaliacoes"];
  return {
    schemaVersion: 1, id: crypto.randomUUID(), updatedAt: new Date().toISOString(),
    institutional: { name: "", legalName: "", cnpj: "", cadastur: "", certificate: "", location: "", city: "", state: "", hours: "", timezone: "America/Sao_Paulo", whatsapp: "", phone: "", email: "", clientUrl: "", googleUrl: "", groupUrl: "", instagram: "", facebook: "", tiktok: "", youtube: "" },
    identity: { logo: "", favicon: "", primary, secondary, cruiseColor: "primary", intro: true, preset: "modern", headingFont: "Plus Jakarta Sans", bodyFont: "Manrope", style },
    navigation: Object.fromEntries(GENERATOR_NAV.map((n) => [n.key, true])),
    hero: [
      { kicker: "PLANEJE A SUA VIAGEM", title: "Orlando", subtitle: "Parques e experiências para descobrir no seu ritmo.", imageSlot: "orlandoMagicKingdom", image: "" },
      { kicker: "DESCUBRA NOVOS HORIZONTES", title: "Cruzeiros", subtitle: "Encontre o roteiro que combina com a sua viagem.", imageSlot: "cruzeiro", image: "" },
      { kicker: "INSPIRAÇÕES PARA VIAJAR", title: "Europa", subtitle: "Cidades, paisagens e experiências para o seu próximo roteiro.", imageSlot: "europa", image: "" },
    ],
    sections: ordered.map((key, i) => ({ key, enabled: true, background: key === "authority" ? "primary" : ["newsletter", "social", "resorts"].includes(key) ? "white" : i % 2 ? "soft" : "white", kicker: "", title: "", subtitle: "", content: "" })),
    highlights: ["Orlando", "Resorts no Brasil", "Cruzeiros", "Europa", "Caribe", "Viagens em família"].map((title) => ({ title, text: "Conheça as possibilidades para a sua próxima viagem.", image: "" })),
    faq: [{ q: "Como solicito uma proposta?", a: "Conte o destino, as datas e o perfil de quem vai viajar para iniciar o planejamento." }, { q: "Posso solicitar apenas um serviço?", a: "Informe o serviço desejado; as possibilidades e condições serão confirmadas na proposta." }],
    consultants: { disney: { name: "", photo: "" }, universal: { name: "", photo: "" }, teamPhoto: "" },
    itineraries: [newGeneratorItinerary("italia")], footer: { privacy: "", terms: "" },
    seo: { domain: "", dnsReady: false, title: "", description: "" },
  };
}

export function moveGeneratorSection(items: GeneratorSection[], index: number, delta: number) {
  const next = index + delta;
  if (index < 0 || index >= items.length || next < 0 || next >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[next]] = [copy[next], copy[index]];
  return copy;
}
export function generatorStorageKey(userId: string) { return `ads-site-generator:v1:${userId}`; }
export function loadGeneratorDrafts(storage: Pick<Storage, "getItem">, userId: string): SiteGeneratorDraft[] {
  try { return z.array(siteGeneratorSchema).parse(JSON.parse(storage.getItem(generatorStorageKey(userId)) ?? "[]")); } catch { return []; }
}
export function saveGeneratorDraft(storage: Pick<Storage, "getItem" | "setItem">, userId: string, draft: SiteGeneratorDraft): SiteGeneratorDraft[] {
  const checked = siteGeneratorSchema.parse({ ...draft, updatedAt: new Date().toISOString() });
  const drafts = [checked, ...loadGeneratorDrafts(storage, userId).filter((d) => d.id !== checked.id)];
  storage.setItem(generatorStorageKey(userId), JSON.stringify(drafts));
  return drafts;
}
export function removeGeneratorDraft(storage: Pick<Storage, "getItem" | "setItem">, userId: string, id: string) {
  const drafts = loadGeneratorDrafts(storage, userId).filter((d) => d.id !== id);
  storage.setItem(generatorStorageKey(userId), JSON.stringify(drafts));
  return drafts;
}
export function generatorReviewIssues(d: SiteGeneratorDraft): { step: number; message: string }[] {
  const issues: { step: number; message: string }[] = [];
  if (!d.institutional.name.trim()) issues.push({ step: 0, message: "Informe o nome da agência." });
  if (!/^\+?\d[\d\s()-]{9,18}$/.test(d.institutional.whatsapp)) issues.push({ step: 0, message: "Informe o WhatsApp com DDI e DDD." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.institutional.email)) issues.push({ step: 0, message: "Informe o e-mail de atendimento." });
  if (!d.identity.logo) issues.push({ step: 1, message: "Inclua o logotipo oficial." });
  if (!d.institutional.certificate) issues.push({ step: 0, message: "Certificado Cadastur não enviado; nenhum documento será aberto." });
  if (!d.institutional.googleUrl) issues.push({ step: 2, message: "Perfil do Google não vinculado; sem avaliações reais." });
  if (d.hero.some((s) => !s.title.trim())) issues.push({ step: 3, message: "Preencha os títulos dos três banners." });
  if (d.highlights.some((s) => !s.title.trim())) issues.push({ step: 4, message: "Preencha os seis destaques." });
  if (d.navigation.itineraries && d.itineraries.some((it) => !it.title.trim() || it.days.some((day) => !day.description.trim()))) issues.push({ step: 5, message: "Conclua os nomes e os dias dos roteiros." });
  if (!d.footer.privacy.trim() || !d.footer.terms.trim()) issues.push({ step: 6, message: "Revise os textos de privacidade e termos de uso." });
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(d.seo.domain)) issues.push({ step: 7, message: "Informe apenas o domínio oficial, sem https ou caminhos." });
  if (!d.seo.dnsReady) issues.push({ step: 7, message: "Apontamento do domínio ainda não confirmado." });
  return issues;
}
export function isGeneratorSectionKey(key: string): key is AgencySectionKey { return DEFAULT_SECTIONS.some((s) => s.key === key); }