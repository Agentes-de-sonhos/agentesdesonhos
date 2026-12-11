import type { AgencyDestination } from "@/lib/agencySiteConfig";

/** Editorial choices for Karibu only: no price or sale without confirmed availability. */
export const KARIBU_TRAVEL_HIGHLIGHTS: AgencyDestination[] = [
  { key: "vilagale", image: "karibuGuarajuba", label: "Resorts no Brasil", title: "Vila Galé Marés, Guarajuba", text: "Comece pelo litoral baiano e conheça também os outros hotéis da Vila Galé no Brasil.", service: "hospedagem", href: "#vila-gale-brasil", ctaLabel: "Ver hotéis Vila Galé", order: 1, enabled: true },
  { key: "temporada-brasileira", image: "cruzeiro", label: "Cruzeiros", title: "Temporada Brasileira de Cruzeiros", text: "Descubra roteiros, navios e portos de embarque da temporada 2026/27.", service: "cruzeiros", href: "#autoridade", ctaLabel: "Ver temporada 2026/27", order: 2, enabled: true },
  { key: "turquia", image: "karibuTurquia", label: "Europa e Ásia", title: "Turquia", text: "De Istambul à Capadócia, planeje um roteiro com a Karibu.", service: "pacotes", ctaLabel: "Consultar opções", order: 3, enabled: true },
  { key: "santiago-valle-nevado", image: "karibuValleNevado", label: "Chile · Neve e esqui", title: "Santiago e Valle Nevado", text: "Combine dias em Santiago com uma experiência nas pistas dos Andes.", service: "pacotes", ctaLabel: "Planejar viagem ao Chile", order: 4, enabled: true },
  { key: "marrocos", image: "karibuMarrocos", label: "África", title: "Marrocos", text: "Explore cidades imperiais, medinas e o litoral atlântico.", service: "pacotes", ctaLabel: "Consultar roteiros", order: 5, enabled: true },
  { key: "orlando-disney", image: "immDisneyCastle", label: "Estados Unidos", title: "Orlando · Disney", text: "Organize ingressos e dias de parque com a orientação da Karibu.", service: "ingressos", href: "/disney", ctaLabel: "Conhecer a Disney", order: 6, enabled: true },
];

export const KARIBU_TRAVEL_PHOTOS = {
  karibuGuarajuba: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Guarajuba_Beach.jpg",
  karibuTurquia: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Cappadocia_balloons.jpg/1280px-Cappadocia_balloons.jpg",
  karibuValleNevado: "https://upload.wikimedia.org/wikipedia/commons/9/9d/Valle_Nevado.jpg",
  karibuMarrocos: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Bahia_Palace,_Marrakesh,_Morocco.jpg/960px-Bahia_Palace,_Marrakesh,_Morocco.jpg",
};

export const KARIBU_DESTINATION_CREDITS = [
  { title: "Praia de Guarajuba (não é foto do hotel)", author: "Rebecca Searle", source: "https://commons.wikimedia.org/wiki/File:Guarajuba_Beach.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  { title: "Capadócia", author: "Leventtuncay", source: "https://commons.wikimedia.org/wiki/File:Cappadocia_balloons.jpg", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  { title: "Valle Nevado", author: "Zoz Jullye", source: "https://commons.wikimedia.org/wiki/File:Valle_Nevado.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  { title: "Palácio da Bahia, Marrakesh", author: "cattan2011", source: "https://commons.wikimedia.org/wiki/File:Bahia_Palace,_Marrakesh,_Morocco.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
];

// https://www.vilagale.com/pt-pt/hoteis-brasil/ (consultado em 11/12/2026).
export const KARIBU_VILA_GALE_HOTELS = [
  { state: "Bahia", hotels: ["Vila Galé Marés", "Vila Galé Salvador"] },
  { state: "Alagoas", hotels: ["Vila Galé Alagoas"] },
  { state: "Ceará", hotels: ["Vila Galé Collection Sunset Cumbuco", "Vila Galé Cumbuco", "Vila Galé Fortaleza"] },
  { state: "Maranhão", hotels: ["Vila Galé Collection Ópera", "Vila Galé Collection Poesia"] },
  { state: "Minas Gerais", hotels: ["Vila Galé Collection Ouro Preto"] },
  { state: "Pará", hotels: ["Vila Galé Collection Amazônia"] },
  { state: "Pernambuco", hotels: ["Vila Galé Cabo de Santo Agostinho", "Vila Galé Reserva do Paiva"] },
  { state: "Rio de Janeiro", hotels: ["Vila Galé Angra dos Reis", "Vila Galé Rio de Janeiro"] },
  { state: "Rio Grande do Norte", hotels: ["Vila Galé Touros"] },
  { state: "São Paulo", hotels: ["Vila Galé Paulista"] },
];
