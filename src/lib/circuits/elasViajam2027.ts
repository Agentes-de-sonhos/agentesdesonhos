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
    note: "Valores por pessoa em apartamento duplo standard com café da manhã. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra somente da parte terrestre sujeita a suplemento. Confirme as taxas aplicáveis na cotação. Preços a partir de, sujeitos a alteração sem prévio aviso e disponibilidade de lugares a confirmar.",
  },
  "mendoza-vendimia-2027": {
    lines: [{ label: "Duplo · Categoria Superior", installments: 15, amount: 1373, note: "Por pessoa em apartamento duplo" }],
    note: "Valores por pessoa em apartamento duplo standard com café da manhã. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra somente da parte terrestre sujeita a suplemento. Não inclui taxas de embarque, segurança, governamentais e ambientais. Confirme as taxas aplicáveis na cotação. Preços a partir de, sujeitos a alteração sem prévio aviso e disponibilidade de lugares a confirmar.",
  },
  "egito-nilo-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 2279, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo · bloco NET", installments: 15, amount: 442, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valores por pessoa em apartamento duplo standard com café da manhã. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra somente da parte terrestre sujeita a suplemento. Confirme as taxas aplicáveis na cotação. Preços a partir de, sujeitos a alteração sem prévio aviso e disponibilidade de lugares a confirmar.",
  },
  "tunisia-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 2465, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo · bloco NET", installments: 15, amount: 379, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valores por pessoa em apartamento duplo standard com café da manhã. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra somente da parte terrestre sujeita a suplemento. Confirme as taxas aplicáveis na cotação. Preços a partir de, sujeitos a alteração sem prévio aviso e disponibilidade de lugares a confirmar.",
  },
  "singapura-bali-2027": {
    lines: [
      { label: "Terrestre · Categoria Superior", installments: 15, amount: 2647, note: "Por pessoa em apartamento duplo" },
      { label: "Aéreo · bloco NET", installments: 15, amount: 714, note: "Com taxas de embarque incluídas" },
    ],
    note: "Valores por pessoa em apartamento duplo standard com café da manhã. Bilhete aéreo em classe econômica; almoços e jantares não incluem bebidas. Compra somente da parte terrestre sujeita a suplemento. Confirme as taxas aplicáveis na cotação. Preços a partir de, sujeitos a alteração sem prévio aviso e disponibilidade de lugares a confirmar.",
  },
};
/** Approved commercial introductions (Fernando, 05/12/2026), based on the operator presentations. */
const INTROS: Record<string, string> = {
  "mendoza-vendimia-2027": "Imagine brindar à vida entre vinhedos aos pés da majestosa Cordilheira dos Andes e sentir a energia contagiante da Festa Nacional da Vendimia, a celebração mais emblemática da Argentina em homenagem à colheita da uva.\n\nUma escapada exclusiva para mulheres que desejam celebrar a amizade, descobrir sabores extraordinários e viver momentos inesquecíveis entre vinícolas consagradas, alta gastronomia e paisagens de tirar o fôlego.",
  "tailandia-2027": "Uma jornada mágica pelo Sudeste Asiático unindo espiritualidade, belezas naturais deslumbrantes e experiências gastronômicas inesquecíveis. Da vibrante Bangkok aos templos sagrados do norte e às praias paradisíacas de Phuket, cada detalhe foi pensado para encantar.\n\nUma viagem sob medida para mulheres que buscam a combinação perfeita entre cultura, aventura, momentos de relaxamento e o acolhimento tailandês.",
  "egito-nilo-2027": "Uma imersão inesquecível na terra dos faraós, dos templos milenares e do lendário Rio Nilo. Das imponentes Pirâmides de Gizé aos tesouros do Grande Museu Egípcio e a um cruzeiro cinco estrelas pelo Nilo, a história ganha vida a cada dia.\n\nUma experiência marcante ao lado de mulheres incríveis, com acompanhamento dedicado, conforto e guias locais que falam português.",
  "tunisia-2027": "Banhada pelo Mediterrâneo e guardiã de séculos de história, a Tunísia surpreende pela riqueza de contrastes: das ruelas da Medina de Túnis e ruínas romanas monumentais à vila azul de Sidi Bou Saïd e aos oásis dourados do Saara.\n\nUma viagem autêntica pelo norte da África, pensada para quem valoriza hospitalidade calorosa, paisagens cinematográficas e descobertas fora do comum.",
  "singapura-bali-2027": "O encontro perfeito entre o futurismo cosmopolita de Singapura e o refúgio espiritual e paradisíaco da Indonésia. Das luzes do Supertree Grove aos templos sagrados de Java e às paisagens de Bali, uma rota espetacular do início ao fim.\n\nUma viagem leve e sofisticada para celebrar a vida com compras, boa gastronomia, natureza exuberante e registros fotográficos inesquecíveis.",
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
    slug: r.slug, profiles: ["mundoEmCoresBriefing14", "bagagemNaMaoOfficial", "bardelliMundoPreview", "bardelliMundoOfficial"], enhancedPresentation: true, allSectionsWhite: true, priceOnRequest: !PRICES[r.slug], priceLines: PRICES[r.slug]?.lines, priceFx: PRICES[r.slug] ? ELAS_PRICE_FX : undefined,
    badge: "Elas Viajam · 2027", title: r.titulo, operator: "Elas Viajam",
    duration: `${r.duracaoNumeradaPDF ?? r.duracaoInformadaNaLamina} dias / ${r.noites} noites`,
    countries: countries[r.slug] ?? [], cities: r.mapa.paradas.map(p => p.nome),
    heroImage: photos[0]?.url ?? "", heroAlt: photos[0]?.alt ?? r.titulo,
    pdfUrl: r.fontePDF, summary: INTROS[r.slug] ?? (r.apresentacao ? unwrap(r.apresentacao) : "Singapura, Yogyakarta, Ubud e Nusa Dua."),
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