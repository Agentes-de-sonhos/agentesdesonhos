export interface OfferDestinationPhoto {
  id: string;
  url: string;
  sourceUrl: string;
  alt: string;
  author: string;
  license: string;
  licenseUrl: string;
  /** Ausente nas fotos antigas = Wikimedia Commons. */
  source?: "commons" | "unsplash" | "pexels";
  authorUrl?: string;
  /** Endpoint de registro de uso do Unsplash (chamado só quando a foto é escolhida). */
  downloadLocation?: string;
}

export const MAX_OFFER_DESTINATION_PHOTOS = 5;
/** Sugestões exibidas no seletor: até 5 do Unsplash + até 5 do Pexels (a seleção salva continua limitada a 5). */
export const MAX_OFFER_PHOTO_CANDIDATES = 10;

const foldText = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// Nomes só entram na legenda quando a própria descrição do provedor os cita (nunca inferidos da busca).
const PLACES: [RegExp, string][] = [
  [/sagrada famili/, "Sagrada Família"], [/park guell|parc guell|guell park/, "Park Güell"], [/casa batllo/, "Casa Batlló"],
  [/casa mila|la pedrera/, "Casa Milà"], [/barceloneta/, "Barceloneta"], [/montjuic/, "Montjuïc"], [/gothic quarter|barri gotic/, "Bairro Gótico"],
  [/eiffel/, "Torre Eiffel"], [/colosseum|coliseum/, "Coliseu"], [/big ben/, "Big Ben"], [/statue of liberty/, "Estátua da Liberdade"],
  [/times square/, "Times Square"], [/central park/, "Central Park"], [/machu picchu/, "Machu Picchu"], [/christ the redeemer|cristo redentor/, "Cristo Redentor"],
  [/sugarloaf|pao de acucar/, "Pão de Açúcar"], [/cerro san cristobal/, "Cerro San Cristóbal"], [/plaza de armas/, "Plaza de Armas"],
];
const CITIES: [RegExp, string][] = [
  [/barcelona/, "Barcelona"], [/paris/, "Paris"], [/rome|roma/, "Roma"], [/london|londres/, "Londres"], [/new york|nova york/, "Nova York"],
  [/santiago/, "Santiago"], [/lisbon|lisboa/, "Lisboa"], [/madrid/, "Madri"], [/rio de janeiro/, "Rio de Janeiro"], [/orlando/, "Orlando"],
];
const SCENES: [RegExp, string][] = [
  [/aerial|drone|from above/, "Vista aérea da cidade"], [/beach|coast|shore|seaside|praia/, "Praia e litoral"],
  [/skyline|cityscape|panorama|panoramic/, "Panorama da cidade"], [/sunset|sunrise|dusk/, "Paisagem ao entardecer"],
  [/night/, "Paisagem noturna"], [/mountain|montanha/, "Paisagem de montanha"], [/street|alley|rua/, "Rua da cidade"],
  [/church|cathedral|basilica|igreja|catedral/, "Igreja histórica"], [/mosaic|tiles|mosaico/, "Detalhe em mosaico"],
  [/architecture|building|facade|arquitetura/, "Arquitetura local"], [/park|garden|parque|jardim/, "Parque e jardins"],
];

/** Legenda curta em português a partir da descrição do provedor; descrição neutra quando nada é confirmado. */
export function offerPhotoCaption(photo: Pick<OfferDestinationPhoto, "alt">): string {
  const a = foldText(photo.alt || "");
  const place = PLACES.find(([r]) => r.test(a))?.[1];
  const city = CITIES.find(([r]) => r.test(a))?.[1];
  if (place) return city && !foldText(place).includes(foldText(city)) ? `${place}, ${city}` : place;
  const scene = SCENES.find(([r]) => r.test(a))?.[1];
  if (scene) return city ? `${scene} · ${city}` : scene;
  return city ? `Vista de ${city}` : "Paisagem do destino";
}

function allowedUrl(input: unknown, host: string, prefix: string): input is string {
  if (typeof input !== "string" || input.length > 1600) return false;
  try {
    const url = new URL(input);
    return url.protocol === "https:" && url.host === host && !url.username && !url.password &&
      url.pathname.startsWith(prefix);
  } catch { return false; }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function validBySource(x: any): boolean {
  if (x.source === "unsplash") {
    return allowedUrl(x.url, "images.unsplash.com", "/") && allowedUrl(x.sourceUrl, "unsplash.com", "/photos/") &&
      allowedUrl(x.authorUrl, "unsplash.com", "/@") && allowedUrl(x.licenseUrl, "unsplash.com", "/license") &&
      (x.downloadLocation === undefined || allowedUrl(x.downloadLocation, "api.unsplash.com", "/photos/"));
  }
  if (x.source === "pexels") {
    return allowedUrl(x.url, "images.pexels.com", "/photos/") && allowedUrl(x.sourceUrl, "www.pexels.com", "/photo/") &&
      allowedUrl(x.authorUrl, "www.pexels.com", "/@") && allowedUrl(x.licenseUrl, "www.pexels.com", "/license");
  }
  if (x.source !== undefined && x.source !== "commons") return false;
  return (allowedUrl(x.url, "upload.wikimedia.org", "/wikipedia/commons/") || allowedUrl(x.url, "thumb.wikimedia.org", "/wikipedia/commons/thumb/")) &&
    allowedUrl(x.sourceUrl, "commons.wikimedia.org", "/wiki/File:") && allowedUrl(x.licenseUrl, "creativecommons.org", "/");
}

export const photoSourceName = (p: Pick<OfferDestinationPhoto, "source">) =>
  p.source === "unsplash" ? "Unsplash" : p.source === "pexels" ? "Pexels" : "Wikimedia Commons";

/** Data from the photo provider is treated as text and restricted to its image/credit hosts. */
export function offerDestinationPhotos(input: unknown, limit = MAX_OFFER_DESTINATION_PHOTOS): OfferDestinationPhoto[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input.filter((x): x is OfferDestinationPhoto => {
    if (!x || typeof x !== "object" ||
      ![x.id, x.alt, x.author, x.license].every(s => typeof s === "string" && s.trim() && s.length <= 280) ||
      !validBySource(x) || seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  }).slice(0, limit);
}
