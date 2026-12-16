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

export const dreamTripBannerPhotos: KaribuHighlightPhoto[] = [
  { key: "dream-banner-porto", image: "/dream-trip/banners/porto.webp", title: "Litoral brasileiro", caption: "Mar e piscinas naturais em Porto de Galinhas", author: "Jobosco", source: commons("Porto_de_Galinhas_piscinas_naturais.jpg"), license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  { key: "dream-banner-miami", image: "/dream-trip/banners/miami.webp", title: "Miami", caption: "Vista de Miami ao entardecer", author: "Wilfredor", source: commons("Miami,_Florida,_Skyline.jpg"), license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { key: "dream-banner-saona", image: "/dream-trip/banners/saona.webp", title: "Punta Cana · Ilha Saona", caption: "Praia na Ilha Saona, República Dominicana", author: "Mihai mad", source: commons("Saona-playa.JPG"), license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" },
];

export function dreamTripHighlightPhotoRows(destinations: readonly AgencyDestination[], images: Record<string, string>): KaribuHighlightPhoto[] {
  return destinations.flatMap(({ key, image, title }) => {
    const credit = credits[image as keyof typeof credits];
    return credit && images[image] ? [{ key, image: images[image], title, ...credit }] : [];
  });
}

export function isDreamTripHighlightCreditLink(href: string) {
  return [...Object.values(credits), ...dreamTripBannerPhotos].some(credit => href === credit.source || href === credit.licenseUrl);
}
