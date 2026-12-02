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
export function offerDestinationPhotos(input: unknown): OfferDestinationPhoto[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input.filter((x): x is OfferDestinationPhoto => {
    if (!x || typeof x !== "object" ||
      ![x.id, x.alt, x.author, x.license].every(s => typeof s === "string" && s.trim() && s.length <= 280) ||
      !validBySource(x) || seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  }).slice(0, MAX_OFFER_DESTINATION_PHOTOS);
}
