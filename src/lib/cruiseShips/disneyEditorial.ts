import { z } from "zod";
import { DISNEY_DESTINATION_COORDINATES } from "./disneyGeography";
import rawEditorial from "./data/disney-cruise-line.editorial.json";
import type { CruiseShipContent } from "./types";
import { validCruiseQuote, type CruiseQuoteForm } from "./quoteRequest";
import { isTechnicalPreviewHost } from "@/lib/agencyDomains";

const copy = z.object({ title: z.string(), text: z.string() });
const source = z.string().url();
const day = z.object({ day: z.number().int().positive(), port: z.string().min(1) });
const example = z.object({
  label: z.string(), date: z.string().regex(/^2027-\d{2}-\d{2}$/), nights: z.number().int().positive(),
  embarkation: z.string(), disembarkation: z.string(), portsOfCall: z.array(z.string()),
  dayByDay: z.array(day).nullable(), scenicExperience: z.string().nullable(), source,
  note: z.string().nullable(), status: z.string(), showRouteLine: z.boolean(), sourceType: z.string(),
});
const shipSchema = z.object({
  lineSlug: z.literal("disney-cruise-line"), lineName: z.literal("Disney Cruise Line"),
  shipSlug: z.string().regex(/^disney-[a-z]+$/), shipName: z.string(),
  shipStatus: z.enum(["em_operacao", "estreia_anunciada"]), releaseMode: z.literal("draft_only"),
  hero: z.object({ eyebrow: z.string(), titleLead: z.string(), titleTail: z.string(), tagline: z.string() }),
  about: z.object({ title: z.string(), text: z.string(), bestFor: z.string(), facts: z.object({
    class: z.string().optional(), debut: z.string().optional(), scheduledDebut: z.string().optional(),
    lengthMeters: z.number().optional(), grossTonnage: z.number().optional(), cabins: z.number().optional(),
    maxGuests: z.number().optional(), crew: z.number().optional(), shipyard: z.string().optional(), source,
    note: z.string().optional(),
  }) }),
  experiences: z.object({ outdoor: copy, family: copy, wellness: copy, entertainment: z.array(copy).min(1),
    dining: z.object({ main: z.array(copy), casual: z.array(copy), paid: z.array(copy), seatingNote: z.string() }) }),
  included: z.object({ usual: z.array(z.string()), additional: z.array(z.string()), note: z.string() }),
  cabins: z.object({ items: z.array(copy).min(1), note: z.string() }),
  routes: z.object({ coverage: z.string(), seasons: z.array(z.object({ period: z.string(), region: z.string(), embarkation: z.string(), nights: z.string(), description: z.string(), source })), examples: z.array(example) }),
  quote: z.object({ title: z.string(), text: z.string() }),
  sources: z.array(z.object({ url: source, kind: z.string() })),
});
export const disneyEditorialSchema = z.object({ schemaVersion: z.literal("dcl.editorial-handoff.v1"), locale: z.literal("pt-BR"), checkedAt: z.string(), ships: z.array(shipSchema).length(9) });
export const DISNEY_EDITORIAL = disneyEditorialSchema.parse(rawEditorial);
export type DisneyEditorialShip = z.infer<typeof shipSchema>;
export type DisneyRouteExample = z.infer<typeof example>;

/** Draft-only lookup: deliberately separate from both public registries. */
export function findDisneyDraft(slug?: string): DisneyEditorialShip | null {
  return DISNEY_EDITORIAL.ships.find(ship => ship.shipSlug === slug) ?? null;
}
export function canReviewDisney(host: string) { return isTechnicalPreviewHost(host); }
export function confirmedDisneyDays(route: DisneyRouteExample) {
  const days = route.dayByDay;
  if (!route.showRouteLine || route.status !== "sequencia_oficial" || !days || days.length !== route.nights + 1) return null;
  if (!days.every((d, i) => d.day === i + 1) || days[0]?.port !== route.embarkation || days.at(-1)?.port !== route.disembarkation) return null;
  return days.flatMap(d => typeof d.day === "number" && typeof d.port === "string" ? [{ day: d.day, port: d.port }] : []);
}
/** Email-only contact is supported in the isolated simulation; legacy quote rules remain unchanged. */
export function validDisneyPreviewQuote(form: CruiseQuoteForm) {
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  if (!form.phone.trim() && emailOk) return validCruiseQuote({ ...form, phone: "11999999999" });
  return validCruiseQuote(form);
}

export function adaptDisneyDraft(s: DisneyEditorialShip, agencyName: string): CruiseShipContent {
  const facts = s.about.facts;
  const announced = s.shipStatus === "estreia_anunciada";
  const nf = (v: number) => v.toLocaleString("pt-BR");
  const techFacts = [
    ...(facts.class ? [{ label: "Classe", value: facts.class }] : []),
    ...(announced ? [{ label: "Estreia anunciada", value: facts.scheduledDebut ? facts.scheduledDebut.split("-").reverse().join("/") : "A confirmar" }] : [
      ...(facts.debut ? [s.shipSlug === "disney-magic"
        ? { label: "Inauguração", value: facts.debut.slice(0, 4) }
        : { label: "Estreia", value: facts.debut.split("-").reverse().join("/") }] : []),
      ...(facts.lengthMeters ? [{ label: "Comprimento", value: `${nf(facts.lengthMeters)} m` }] : []),
      ...(facts.grossTonnage ? [{ label: "Arqueação bruta", value: `${nf(facts.grossTonnage)} GT` }] : []),
      ...(facts.maxGuests ? [{ label: "Hóspedes (capacidade máxima)", value: nf(facts.maxGuests) }] : []),
      ...(facts.crew ? [{ label: "Tripulantes", value: nf(facts.crew) }] : []),
      ...(facts.cabins ? [{ label: "Cabines", value: nf(facts.cabins) }] : []),
      ...(facts.shipyard ? [{ label: "Estaleiro", value: facts.shipyard }] : []),
    ]),
  ];
  const tab = (key: string, label: string, value: z.infer<typeof copy>) => ({ key, label, image: "", title: value.title, text: value.text, items: [] as string[] });
  const dining = s.experiences.dining;
  return {
    lineSlug: s.lineSlug, shipSlug: s.shipSlug, lineName: s.lineName, shipName: s.shipName,
    titleLead: s.hero.titleLead, titleTail: s.hero.titleTail,
    eyebrow: announced ? "DISNEY CRUISE LINE · ESTREIA ANUNCIADA" : s.hero.eyebrow, tagline: s.hero.tagline,
    assets: {}, hero: { image: "", video: null, alt: "", caption: "", captionSmall: "", videoAria: "" },
    tiles: [], albumTile: { image: "", alt: "" }, photos: [], photoCategories: [], credit: "", 
    about: { eyebrow: "O NAVIO", titleA: s.shipName, titleB: announced ? "Estreia anunciada" : "Conheça o navio", text: s.about.text,
      stats: techFacts.slice(0, 6).map(f => ({ label: f.label, value: f.value })), techTitle: "Ficha técnica", techText: "Dados do pacote editorial, com fonte registrada.", techButton: "Ver ficha técnica",
      why: [{ title: "Para quem", text: s.about.bestFor }, ...[s.experiences.outdoor, s.experiences.family, s.experiences.wellness].map(x => ({ title: x.title, text: x.text }))] },
    experiences: { eyebrow: "EXPERIÊNCIAS A BORDO", titleA: "Dias de descoberta, ", titleB: "noites de magia", tabs: [
      tab("outdoor", "Ao ar livre", s.experiences.outdoor), tab("family", "Família", s.experiences.family),
      { key: "dining", label: "Gastronomia", image: "", title: "Sabores e histórias à mesa", text: dining.seatingNote,
        items: [...dining.main.map(x => `${x.title}: ${x.text}`), ...dining.casual.map(x => `${x.title}: ${x.text}`), ...dining.paid.map(x => `${x.title} (à parte): ${x.text}`)] },
      tab("wellness", "Adultos e bem-estar", s.experiences.wellness),
      { key: "shows", label: "Entretenimento", image: "", title: s.experiences.entertainment[0].title,
        text: s.experiences.entertainment[0].text, items: s.experiences.entertainment.slice(1).map(x => `${x.title}: ${x.text}`) },
    ] },
    included: { title: "Antes de reservar", items: [
      { title: "Inclusões usuais", text: s.included.usual.join(". ") },
      { title: "Serviços adicionais", text: s.included.additional.join(". ") },
      { title: "Confirmação na cotação", text: s.included.note },
    ] },
    cabins: { eyebrow: "CABINES", titleA: "Seu espaço ", titleB: "em alto-mar", text: s.cabins.note,
      items: s.cabins.items.map(x => ({ name: x.title, lead: x.text, detail: s.cabins.note, image: null })), note: s.cabins.note },
    routes: { eyebrow: "TEMPORADAS E ROTEIROS", titleA: "Escolha de onde ", titleB: "quer embarcar", text: s.routes.coverage,
      homePortEyebrow: "PORTOS DE EMBARQUE", homePortText: [...new Set(s.routes.seasons.map(x => x.embarkation))].join(" · "),
      regions: [...new Set(s.routes.examples.map(x => x.embarkation))], regionRules: [], fallbackRegion: s.routes.examples[0]?.embarkation ?? "A consultar",
      coordinates: DISNEY_DESTINATION_COORDINATES, geography: "/maps/cruise-world.geojson", feed: { checkedAt: DISNEY_EDITORIAL.checkedAt, from: "2027-01-01", to: "2027-12-31", scope: s.routes.coverage, sailings: [] },
      products: s.routes.examples.map((e, i) => {
        const days = confirmedDisneyDays(e);
        return { code: `disney-example-${i}`, region: e.embarkation, nights: e.nights, title: e.label, source: e.source,
          exampleDate: e.date, days: days ?? [],
          unorderedPorts: days ? undefined : [...new Set([e.embarkation, ...e.portsOfCall, e.disembarkation])],
          note: [e.note, e.scenicExperience ? `${e.scenicExperience} Experiência panorâmica ou trânsito, não escala de desembarque.` : null,
            e.sourceType === "folheto_disney_espelho_externo" ? "Folheto Disney em espelho externo: requer reconferência." : null].filter(Boolean).join(" "),
        };
      }),
      summaries: s.routes.seasons.map(x => ({ title: `${x.region} · ${x.embarkation} · ${x.period}`, duration: x.period, text: x.description, source: x.source })),
    },
    quote: { eyebrow: "SOLICITE SEU ORÇAMENTO", titleA: "Vamos planejar", titleB: `sua viagem no ${s.shipName}?`,
      textA: s.quote.text.split("{{agency_name}}").join(agencyName.trim() || "agência em revisão"),
      textB: "Disponibilidade, tarifas, escalas finais e inclusões serão confirmadas pela agência." },
    tech: { title: `${s.shipName} · ficha técnica`, subtitle: `Pacote editorial de ${DISNEY_EDITORIAL.checkedAt.split("-").reverse().join("/")}.`,
      facts: techFacts, paragraphs: [s.about.text], notes: facts.note ? [{ title: "Lançamento", text: facts.note }] : [] },
    sources: s.sources.filter(x => x.kind === "fonte_editorial").map((x, i) => ({ label: `Referência ${i + 1}`, url: x.url })),
  };
}
