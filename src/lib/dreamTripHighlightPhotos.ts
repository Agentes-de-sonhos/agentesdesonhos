import type { AgencyDestination } from "@/lib/agencySiteConfig";
import type { KaribuHighlightPhoto } from "@/lib/karibuTravelHighlights";

const commons = (filename: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(filename)}`;
const credits = {
  dreamTripPorto: { caption: "Jangadas nas piscinas naturais de Porto de Galinhas", author: "Gustavocrocha", source: commons("Portodegalinhas1.jpg"), license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" },
  dreamTripNatal: { caption: "Morro do Careca, Ponta Negra, Natal", author: "Diego Henrique Dantas de Oliveira", source: commons("Morro_do_Careca_-_Ponta_Negra,_Natal-RN.jpg"), license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  dreamTripRio: { caption: "Botafogo e Pão de Açúcar, Rio de Janeiro", author: "Donatas Dabravolskas", source: commons("Botafogo_Beach_Aerial_View_and_Sugarloaf_Mountain.jpg"), license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  dreamTripBuenosAires: { caption: "Obelisco de Buenos Aires ao pôr do sol", author: "Dpalma01", source: commons("Obelisco_de_Buenos_Aires_at_sunset.jpg"), license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  dreamTripSantiago: { caption: "Santiago e a Cordilheira dos Andes", author: "José Porras", source: commons("AndesSantiago.jpg"), license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/" },
  dreamTripCancun: { caption: "Vista aérea de Cancún, México", author: "Antony-22", source: commons("Cancún_aerial_2024.jpg"), license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
} as const;

export function dreamTripHighlightPhotoRows(destinations: readonly AgencyDestination[], images: Record<string, string>): KaribuHighlightPhoto[] {
  return destinations.flatMap(({ key, image, title }) => {
    const credit = credits[image as keyof typeof credits];
    return credit && images[image] ? [{ key, image: images[image], title, ...credit }] : [];
  });
}

export function isDreamTripHighlightCreditLink(href: string) {
  return Object.values(credits).some(credit => href === credit.source || href === credit.licenseUrl);
}
