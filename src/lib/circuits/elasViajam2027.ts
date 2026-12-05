import material from "./data/elas-viajam-2027.json";
import thailand from "@/assets/elas-viajam/tailandia-2027-0.webp.asset.json";
import mendoza from "@/assets/elas-viajam/mendoza-vendimia-2027-0.webp.asset.json";
import egypt from "@/assets/elas-viajam/egito-nilo-2027-0.webp.asset.json";
import tunisia from "@/assets/elas-viajam/tunisia-2027-0.webp.asset.json";
import bali from "@/assets/elas-viajam/singapura-bali-2027-0.webp.asset.json";
import singapore from "@/assets/elas-viajam/singapura-bali-2027-1.webp.asset.json";
import type { CircuitTour } from "./types";
import { ELAS_VIAJAM_CURATED } from "./elasViajamCurated";
import { ELAS_PRICE_FX, groupTravelEditorial } from "./groupTourEditorial";
/** PDF text keeps hard line wraps; keep only paragraph breaks. */
const unwrap = (t: string) => t.replace(/\r/g, "").split(/\n{2,}/).map(p => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean).join("\n\n");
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
/** Literal operator flyer values (Orinter, vendas 01/12/26 a 31/12/26). */
const PRICES: Record<string, { lines: NonNullable<CircuitTour["priceLines"]>; note: string }> = {
  "tailandia-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 1719, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo", installments: 15, amount: 759, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valor referencial por pessoa em reais, apartamento duplo standard com café da manhã. Base de câmbio 01/12/2026 (USD 1,00 = R$ 5,72), atualizado no dia do pagamento. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra só da parte terrestre sujeita a suplemento. Condições válidas para vendas de 01/12/26 a 31/12/26, sujeitas à disponibilidade.",
  },
  "mendoza-vendimia-2027": {
    lines: [{ label: "Duplo · Categoria Superior", installments: 15, amount: 1373, note: "Por pessoa em apartamento duplo" }],
    note: "Valor referencial por pessoa em reais, apartamento duplo standard com café da manhã. Base de câmbio 01/12/2026 (USD 1,00 = R$ 5,72), atualizado no dia do pagamento. Não inclui taxas de embarque, segurança, governamentais e ambientais. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra só da parte terrestre sujeita a suplemento. Condições válidas para vendas de 01/12/26 a 31/12/26, sujeitas à disponibilidade.",
  },
  "egito-nilo-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 2279, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo · bloco NET", installments: 15, amount: 442, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valor referencial por pessoa em reais, apartamento duplo standard com café da manhã. Base de câmbio 01/12/2026 (USD 1,00 = R$ 5,72), atualizado no dia do pagamento. Não inclui taxas de embarque, segurança, governamentais e ambientais. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra só da parte terrestre sujeita a suplemento. Condições válidas para vendas de 01/12/26 a 31/12/26, sujeitas à disponibilidade.",
  },
  "tunisia-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 2465, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo · bloco NET", installments: 15, amount: 379, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valor referencial por pessoa em reais, apartamento duplo standard com café da manhã. Base de câmbio 01/12/2026 (USD 1,00 = R$ 5,72), atualizado no dia do pagamento. A lâmina informa taxas de embarque incluídas no bloco aéreo NET; nas condições gerais, informa taxas de embarque, segurança, governamentais e ambientais não incluídas. Confirme as taxas aplicáveis na cotação. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra só da parte terrestre sujeita a suplemento. Condições válidas para vendas de 01/12/26 a 31/12/26, sujeitas à disponibilidade.",
  },
  "singapura-bali-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 2647, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo · bloco NET", installments: 15, amount: 714, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valor referencial por pessoa em reais, apartamento duplo standard com café da manhã. Base de câmbio 01/12/2026 (USD 1,00 = R$ 5,72), atualizado no dia do pagamento. A lâmina informa taxas de embarque incluídas no bloco aéreo NET; nas condições gerais, informa taxas de embarque, segurança, governamentais e ambientais não incluídas. Confirme as taxas aplicáveis na cotação. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra só da parte terrestre sujeita a suplemento. Condições válidas para vendas de 01/12/26 a 31/12/26, sujeitas à disponibilidade.",
  },
};
const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** Only the two approved agencies; no global menu or sitemap rollout. */
export const ELAS_VIAJAM_2027: CircuitTour[] = (material.roteiros as RawGroupTour[]).map(r => {
  const [year, month, day] = r.dataSaida.split("-").map(Number);
  const photos = r.imagens.map((p, i) => ({ ...p, url: media[r.slug]?.[i] ?? "" }));
  const days = r.roteiroDiaADia ?? [];
  const cur = ELAS_VIAJAM_CURATED[r.slug];
  const editorial = cur ? groupTravelEditorial(cur) : undefined;
  const before = r.encontroAntesDaSaida?.texto ? unwrap(r.encontroAntesDaSaida.texto) : "";
  return {
    slug: r.slug, profiles: ["mundoEmCoresBriefing14", "bagagemNaMaoOfficial"], enhancedPresentation: true, priceOnRequest: !PRICES[r.slug], priceLines: PRICES[r.slug]?.lines, priceFx: PRICES[r.slug] ? ELAS_PRICE_FX : undefined,
    badge: "Elas Viajam · 2027", title: r.titulo, operator: "Elas Viajam",
    duration: `${r.duracaoNumeradaPDF ?? r.duracaoInformadaNaLamina} dias / ${r.noites} noites`,
    countries: countries[r.slug] ?? [], cities: r.mapa.paradas.map(p => p.nome),
    heroImage: photos[0]?.url ?? "", heroAlt: photos[0]?.alt ?? r.titulo,
    pdfUrl: r.fontePDF, summary: r.apresentacao ? unwrap(r.apresentacao) : "Singapura, Yogyakarta, Ubud e Nusa Dua.",
    currency: "BRL", fromPrice: 0, priceNote: PRICES[r.slug]?.note ?? "Valores, disponibilidade e condições vigentes sob consulta.",
    inclusions: cur?.inclusions ?? [], highlights: cur?.highlights ?? [], hotels: cur?.hotels ?? [], hotelsNote: cur?.hotelsNote, cityNights: cur?.cityNights, notes: editorial?.notes ?? cur?.notes,
    itinerary: days.map((d, i) => ({ day: d.dia, weekday: unwrap(d.cabecalhoOriginal), title: unwrap(d.tituloOriginal), description: (i === 0 && before ? before + "\n\n" : "") + unwrap(d.texto) })),
    departures: [{ month: `${months[month - 1]} ${year}`, days: [day] }],
    departuresTitle: "Saída prevista", departurePrompt: "Selecione a data para solicitar seu orçamento",
    departuresNote: "Data informada no material da agência. Disponibilidade sujeita à confirmação.",
    faq: editorial?.faq ?? [
      { q: "Como consultar valores e disponibilidade?", a: "Solicite uma cotação para confirmar os valores e as condições vigentes com a agência." },
      { q: "Onde consultar o programa original?", a: "O PDF da operadora está disponível no botão Baixar roteiro em PDF." },
    ],
    groupContent: {
      included: r.inclusoesEExclusoes.inclui, excluded: r.inclusoesEExclusoes.naoInclui,
      hotelsText: r.hoteisPrevistos?.texto, flightsText: r.voos?.texto,
      excludedList: cur?.excluded,
      pendingItinerary: r.motivoRoteiroPendente, regions: r.programacaoPorRegiao ?? undefined,
      map: r.mapa as GroupCircuitMap, photos,
    },
  };
});