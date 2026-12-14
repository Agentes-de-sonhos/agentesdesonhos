import type { AgencyDestination } from "@/lib/agencySiteConfig";

/** Editorial choices for Karibu only: no price or sale without confirmed availability. */
export const KARIBU_TRAVEL_HIGHLIGHTS: AgencyDestination[] = [
  { key: "vilagale", image: "karibuGuarajuba", label: "Resorts no Brasil", title: "Vila Galé Marés, Guarajuba", text: "De Guarajuba à Costa Verde, explore os seis resorts all-inclusive da seleção Vila Galé.", service: "hospedagem", href: "#vila-gale-brasil", ctaLabel: "Ver resorts Vila Galé", order: 1, enabled: true },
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
  { image: "karibuGuarajuba", title: "Praia de Guarajuba (não é foto do hotel)", author: "Rebecca Searle", source: "https://commons.wikimedia.org/wiki/File:Guarajuba_Beach.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  { image: "karibuTurquia", title: "Capadócia", author: "Leventtuncay", source: "https://commons.wikimedia.org/wiki/File:Cappadocia_balloons.jpg", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  { image: "karibuValleNevado", title: "Valle Nevado", author: "Zoz Jullye", source: "https://commons.wikimedia.org/wiki/File:Valle_Nevado.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  { image: "karibuMarrocos", title: "Palácio da Bahia, Marrakesh", author: "cattan2011", source: "https://commons.wikimedia.org/wiki/File:Bahia_Palace,_Marrakesh,_Morocco.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
];

export type KaribuHighlightPhoto = {
  key: string;
  image: string;
  title: string;
  author: string;
  caption?: string;
  source?: string;
  license?: string;
  licenseUrl?: string;
};

/** Cards and dialog share the same image resolver; never use a credit from another image. */
export function karibuHighlightPhotoRows(destinations: readonly AgencyDestination[], images: Record<string, string>): KaribuHighlightPhoto[] {
  return destinations.flatMap<KaribuHighlightPhoto>(({ key, image, title }) => {
    const src = images[image];
    if (!src) return [];
    const base = { key, image: src, title };
    const commons = KARIBU_DESTINATION_CREDITS.find((credit) => credit.image === image);
    if (commons) {
      const { title: caption, author, source, license, licenseUrl } = commons;
      return [{ ...base, caption, author, source, license, licenseUrl }];
    }
    if (image === "immDisneyCastle") return [{
      ...base, caption: "Castelo da Cinderela no Magic Kingdom",
      author: "© Disney · Walt Disney World (site oficial)",
      source: "https://disneyworld.disney.go.com/destinations/magic-kingdom/",
    }];
    // destino-cruzeiro.jpg carries IPTC XMP DigitalSourceType: trainedAlgorithmicMedia.
    if (image === "cruzeiro") return [{ ...base, author: "Ilustração gerada com IA. Autoria não documentada." }];
    return [{ ...base, author: "Crédito da imagem não confirmado." }];
  });
}
