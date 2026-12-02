export interface OfferDestinationPhoto {
  id: string;
  url: string;
  sourceUrl: string;
  alt: string;
  author: string;
  license: string;
  licenseUrl: string;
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

/** Data from the photo provider is treated as text and restricted to its image/credit hosts. */
export function offerDestinationPhotos(input: unknown): OfferDestinationPhoto[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input.filter((x): x is OfferDestinationPhoto => {
    if (!x || typeof x !== "object" ||
      ![x.id, x.alt, x.author, x.license].every(s => typeof s === "string" && s.trim() && s.length <= 280) ||
      !(allowedUrl(x.url, "upload.wikimedia.org", "/wikipedia/commons/") || allowedUrl(x.url, "thumb.wikimedia.org", "/wikipedia/commons/thumb/")) ||
      !allowedUrl(x.sourceUrl, "commons.wikimedia.org", "/wiki/File:") ||
      !allowedUrl(x.licenseUrl, "creativecommons.org", "/") ||
      seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  }).slice(0, MAX_OFFER_DESTINATION_PHOTOS);
}
