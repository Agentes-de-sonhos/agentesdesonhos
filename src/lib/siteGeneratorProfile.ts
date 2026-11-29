import { buildGoldStandardProfile } from "@/lib/goldStandardSiteTemplate";
import { GENERATOR_NAV, isGeneratorSectionKey, type SiteGeneratorDraft } from "@/lib/siteGenerator";
import { GENERATOR_PREVIEW_HOST } from "@/lib/siteGeneratorPreviewRegistry";
import type { AgencySiteNavItem, AgencySectionCopy } from "@/lib/agencySiteProfile";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import type { AgencySectionKey, AgencyImageSlot } from "@/lib/agencySiteConfig";
import praia from "@/assets/whitelabel/hero-praia.jpg";
import cruzeiro from "@/assets/whitelabel/destino-cruzeiro.jpg";
import europa from "@/assets/whitelabel/destino-europa.jpg";
import resort from "@/assets/whitelabel/destino-resort.jpg";
import orlando from "@/assets/whitelabel/destino-parques.jpg";

const gallery = { praia, cruzeiro, europa, resort, orlandoMagicKingdom: orlando };
export function buildGeneratorPreview(d: SiteGeneratorDraft) {
  const name = d.institutional.name.trim() || "Agência em apresentação";
  const base = buildGoldStandardProfile("bardelliPresentation", {}, name);
  const copy: Partial<Record<AgencySectionKey, AgencySectionCopy>> = { ...base.copy };
  for (const s of d.sections) if (isGeneratorSectionKey(s.key)) copy[s.key] = { ...copy[s.key], ...(s.kicker ? { kicker: s.kicker } : {}), ...(s.title ? { title: s.title } : {}), ...(s.subtitle ? { subtitle: s.subtitle } : {}) };
  const section = (key: string) => d.sections.find((s) => s.key === key);
  const signature = section("signature"), authority = section("authority"), about = section("about"), dmc = section("dmc"), concierge = section("concierge");
  const nav: AgencySiteNavItem[] = GENERATOR_NAV.filter((n) => !n.parent && n.key !== "cadastur" && d.navigation[n.key]).map((n) => ({
    label: n.label, to: n.to,
    children: GENERATOR_NAV.filter((c) => c.parent === n.key && d.navigation[c.key]).map((c) => ({ label: c.label, to: c.to, ...(c.key === "itineraries" ? { children: d.itineraries.map((it) => ({ label: it.title || "Roteiro em preparação", to: `/roteiros/${it.id}` })) } : {}) })),
  }));
  const heroSlots: AgencyImageSlot[] = ["orlandoMagicKingdom", "cruzeiro", "europa"];
  const images: Partial<Record<AgencyImageSlot, string>> = Object.fromEntries(d.hero.map((h, i) => [heroSlots[i], h.image || gallery[h.imageSlot]]));
  const profile = buildGoldStandardProfile("bardelliPresentation", {
    textualWordmark: !d.identity.logo, alternateSurfaces: false, compactSectionSpacing: true,
    nav, headerNav: nav, hideHeaderBlog: true, navDensity: "compact", cruiseSeasonInNav: false,
    hero: d.hero.map((h, i) => ({ kicker: h.kicker, title: h.title, subtitle: h.subtitle, image: heroSlots[i], order: i, enabled: true })),
    heroPresentation: { actionsPlacement: "right", overlay: "strongLeft" },
    copy,
    signature: base.signature ? { ...base.signature, ...(signature?.kicker ? { kicker: signature.kicker } : {}), ...(signature?.title ? { title: signature.title } : {}), ...(signature?.content ? { text: signature.content } : {}) } : undefined,
    authority: base.authority ? { ...base.authority, ...(authority?.kicker ? { kicker: authority.kicker } : {}), ...(authority?.title ? { title: authority.title } : {}), ...(authority?.content ? { paragraphs: authority.content.split(/\n\s*\n/) } : {}) } : undefined,
    about: { ...base.about, title: about?.title || name, kicker: about?.kicker || "QUEM CUIDA DA SUA VIAGEM", text: about?.content || `${name}: cada viagem começa com uma conversa sobre seus planos, prioridades e interesses. Destinos, hospedagens e experiências são avaliados de acordo com o perfil de quem viaja.\n\nA proposta desta apresentação é organizar possibilidades para viagens nacionais e internacionais, resorts, parques e cruzeiros. O conteúdo institucional será revisado pela agência antes de qualquer lançamento.\n\nInformações sobre a equipe, trajetória e serviços serão incluídas somente após confirmação. Compartilhe suas ideias para construir um planejamento no seu ritmo.`, ...(d.consultants.teamPhoto ? { images: [{ src: d.consultants.teamPhoto, alt: `Equipe ${name}` }] } : {}), ownerName: undefined },
    highlights: d.highlights.map((h, i) => ({ title: h.title, text: h.text, service: i === 2 ? "cruzeiros" : "pacotes", cta: "Solicitar proposta", image: h.image || [orlando, resort, cruzeiro, europa, praia, resort][i], imageAlt: h.title })),
    faq: d.faq.map((f) => ({ q: f.q ?? "", a: f.a ?? "" })), visaHome: false,
    dmc: base.dmc ? { ...base.dmc, ...(dmc?.title ? { title: dmc.title } : {}), ...(dmc?.content ? { text: dmc.content } : {}) } : undefined,
    conciergePoints: concierge?.content ? concierge.content.split(/\n\s*\n/).map((text, i) => ({ key: `step-${i}`, title: `Etapa ${i + 1}`, text })) : base.conciergePoints,
    testimonials: undefined,
    footer: { descriptionHidden: true, legalName: d.institutional.legalName, cnpj: d.institutional.cnpj, address: d.institutional.location, hours: d.institutional.hours, whatsapp: d.institutional.whatsapp, phone: d.institutional.phone, phoneHidden: !d.institutional.phone, email: d.institutional.email, instagram: d.institutional.instagram, showLocation: true },
    socialStrip: undefined,
    seo: { title: d.seo.title || name, description: d.seo.description || "Apresentação para revisão da agência." },
    sections: Object.fromEntries(d.sections.filter((s) => isGeneratorSectionKey(s.key)).map((s) => [s.key, { enabled: s.enabled, order: d.sections.indexOf(s) }])),
  }, name);
  const info: AgencyDomainInfo = {
    user_id: "00000000-0000-0000-0000-00000000a650", agency_slug: "", public_slug: null, hostname: GENERATOR_PREVIEW_HOST, is_primary: true,
    agency_name: name, owner_name: null, logo_url: d.identity.logo || null, cover_image_url: null, primary_color: d.identity.primary, secondary_color: d.identity.secondary,
    phone: d.institutional.whatsapp || null, city: d.institutional.city || null, state: d.institutional.state || null, bio: null, cnpj: d.institutional.cnpj || null,
  };
  return { info, profile, images, draft: d, theme: d.identity.preset === "luxury" ? "luxuryEditorial" as const : "siteBaseEditorial" as const };
}