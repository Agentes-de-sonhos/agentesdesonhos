import material from "./data/elas-viajam-2027.json";
import thailand from "@/assets/elas-viajam/tailandia-2027-0.webp.asset.json";
import mendoza from "@/assets/elas-viajam/mendoza-vendimia-2027-0.webp.asset.json";
import egypt from "@/assets/elas-viajam/egito-nilo-2027-0.webp.asset.json";
import tunisia from "@/assets/elas-viajam/tunisia-2027-0.webp.asset.json";
import bali from "@/assets/elas-viajam/singapura-bali-2027-0.webp.asset.json";
import singapore from "@/assets/elas-viajam/singapura-bali-2027-1.webp.asset.json";
import type { CircuitTour } from "./types";
import type { GroupCircuitMap, GroupCircuitPhoto } from "./groupContent";
interface RawGroupTour {
  slug: string; titulo: string; dataSaida: string; noites: number;
  duracaoNumeradaPDF?: number; duracaoInformadaNaLamina?: number; fontePDF: string; apresentacao?: string;
  imagens: Omit<GroupCircuitPhoto, "url">[];
  roteiroDiaADia?: { dia: number; cabecalhoOriginal: string; tituloOriginal: string; texto: string }[] | null;
  mapa: GroupCircuitMap; inclusoesEExclusoes: { inclui: string; naoInclui: string };
  hoteisPrevistos?: { texto: string } | null; voos?: { texto: string };
  encontroAntesDaSaida?: { texto: string }; motivoRoteiroPendente?: string;
  programacaoPorRegiao?: { titulo: string; itens: string[] }[];
}

const media: Record<string, string[]> = {
  "tailandia-2027": [thailand.url], "mendoza-vendimia-2027": [mendoza.url],
  "egito-nilo-2027": [egypt.url], "tunisia-2027": [tunisia.url],
  "singapura-bali-2027": [bali.url, singapore.url],
};
const countries: Record<string, string[]> = {
  "tailandia-2027": ["Tailândia"], "mendoza-vendimia-2027": ["Argentina"],
  "egito-nilo-2027": ["Egito"], "tunisia-2027": ["Tunísia"], "singapura-bali-2027": ["Singapura", "Indonésia"],
};
const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** Only the two approved agencies; no global menu or sitemap rollout. */
export const ELAS_VIAJAM_2027: CircuitTour[] = (material.roteiros as RawGroupTour[]).map(r => {
  const [year, month, day] = r.dataSaida.split("-").map(Number);
  const photos = r.imagens.map((p, i) => ({ ...p, url: media[r.slug]?.[i] ?? "" }));
  const days = r.roteiroDiaADia ?? [];
  return {
    slug: r.slug, profiles: ["mundoEmCoresBriefing14", "bagagemNaMaoOfficial"], enhancedPresentation: true, priceOnRequest: true,
    badge: "Elas Viajam · 2027", title: r.titulo, operator: "Elas Viajam",
    duration: `${r.duracaoNumeradaPDF ?? r.duracaoInformadaNaLamina} dias / ${r.noites} noites`,
    countries: countries[r.slug] ?? [], cities: r.mapa.paradas.map(p => p.nome),
    heroImage: photos[0]?.url ?? "", heroAlt: photos[0]?.alt ?? r.titulo,
    pdfUrl: r.fontePDF, summary: r.apresentacao ?? "Singapura, Yogyakarta, Ubud e Nusa Dua.",
    currency: "BRL", fromPrice: 0, priceNote: "Valores, disponibilidade e condições vigentes sob consulta.",
    inclusions: [], highlights: days.map(d => d.tituloOriginal).filter(Boolean), hotels: [],
    itinerary: days.map(d => ({ day: d.dia, weekday: d.cabecalhoOriginal, title: d.tituloOriginal, description: d.texto })),
    departures: [{ month: `${months[month - 1]} ${year}`, days: [day] }],
    departuresTitle: "Saída prevista", departurePrompt: "Selecione a data para solicitar seu orçamento",
    departuresNote: "Data informada no material da operadora. Disponibilidade sujeita à confirmação.",
    faq: [
      { q: "Como consultar valores e disponibilidade?", a: "Solicite uma cotação para confirmar os valores e as condições vigentes com a agência." },
      { q: "Onde consultar o programa original?", a: "O PDF da operadora está disponível no botão Baixar roteiro em PDF." },
    ],
    groupContent: {
      included: r.inclusoesEExclusoes.inclui, excluded: r.inclusoesEExclusoes.naoInclui,
      hotelsText: r.hoteisPrevistos?.texto, flightsText: r.voos?.texto,
      beforeDeparture: r.encontroAntesDaSaida?.texto,
      pendingItinerary: r.motivoRoteiroPendente, regions: r.programacaoPorRegiao ?? undefined,
      map: r.mapa as GroupCircuitMap, photos,
    },
  };
});