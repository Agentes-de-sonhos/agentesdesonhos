type Meta = Record<string, { value?: string }>;
interface CommonsPage {
  pageid?: number;
  index?: number;
  title?: string;
  imageinfo?: Array<{
    mime?: string;
    width?: number;
    height?: number;
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Meta;
    sha1?: string;
  }>;
}
const textOnly = (s = "") => s.replace(/<[^>]*>/g, " ").replace(/&(amp|quot|apos|lt|gt|nbsp|#39|#160);/g,
  entity => ({ "&amp;":"&", "&quot;":'"', "&apos;":"'", "&lt;":"<", "&gt;":">", "&nbsp;":" ", "&#39;":"'", "&#160;":" " })[entity] ?? " ").replace(/\s+/g, " ").trim();

export function normalizeDestination(value: unknown): string {
  return typeof value === "string" ? value.normalize("NFKC").replace(/[^\p{L}\p{N}\s,.'’\-]/gu," ").replace(/\s+/g," ").trim().slice(0, 100).trim() : "";
}
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function commonsLocation(destination: string) {
  const key = fold(destination);
  if (/^santiago(?:(?: d[oe])?[ ,]+chile)$/.test(key)) {
    return { label: "Santiago do Chile", category: "Category:Skylines of Santiago de Chile", query: "Santiago de Chile" };
  }
  if (/^barcelona(?:,? (?:espanha|espana|spain))?$/.test(key)) {
    return { label: "Barcelona", category: "Category:Skylines of Barcelona", query: "Barcelona" };
  }
  if (/^madrid?(?:,? (?:espanha|espana|spain))?$/.test(key)) {
    return { label: "Madri", category: "Category:Skylines in Madrid", query: "Madrid" };
  }
  return { label: destination, category: "", query: destination.split(",")[0].trim() || destination };
}

export function commonsImageResults(pages: CommonsPage[], label: string, category: boolean, query = label) {
  const seen = new Set<string>();
  const tokens = (fold(query.split(",")[0]).match(/[\p{L}\p{N}]{2,}/gu) ?? []).filter(t => !["de", "do", "da", "del", "the"].includes(t));
  const candidates = [...pages].sort((a,b)=>(a.index??0)-(b.index??0)).flatMap(p => {
    const i = p.imageinfo?.[0], m = i?.extmetadata, w = i?.width ?? 0, h = i?.height ?? 0;
    if (!i || !m || !p.pageid || !["image/jpeg","image/png","image/webp"].includes(i.mime ?? "") ||
        w < 1000 || h < 480 || w/h < 1.1 || w/h > 4) return [];
    const title = textOnly(p.title?.replace(/^File:/i,"").replace(/\.[a-z]{2,5}$/i,"").replace(/_/g," ") ?? "");
    if (!title || /\b(map|mapa|logo|flag|bandera|bandeira|poster|diagram|satellite|school|escuela)\b/i.test(title)) return [];
    if (!category && (!tokens.length || !tokens.every(t => fold(title).includes(t)))) return [];
    const author = textOnly(m.Artist?.value), license = textOnly(m.LicenseShortName?.value);
    const licenseUrl = (m.LicenseUrl?.value ?? "").trim().replace(/^http:\/\//,"https://");
    if (!author || /^(unknown|anônimo|anonimo|desconocido|uncredited)$/i.test(author) ||
        !/^https:\/\/creativecommons\.org\/(?:licenses\/(?:by\/(?:2\.0|2\.5|3\.0|4\.0)|by-sa\/(?:2\.0|2\.5|3\.0|4\.0))|publicdomain\/zero\/1\.0)\/?$/i.test(licenseUrl) ||
        !/^(?:CC BY (?:2\.0|2\.5|3\.0|4\.0)|CC BY-SA (?:2\.0|2\.5|3\.0|4\.0)|CC0(?: 1\.0)?)$/i.test(license) ||
        textOnly(m.Restrictions?.value)) return [];
    const url = i.thumburl ?? "", sourceUrl = i.descriptionurl ?? "";
    if (!/^https:\/\/(?:upload\.wikimedia\.org\/wikipedia\/commons\/|thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/)/.test(url) ||
        !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(sourceUrl)) return [];
    const key = i.sha1 || String(p.pageid); if (seen.has(key)) return []; seen.add(key);
    return [{ id: String(p.pageid), url, sourceUrl, alt: title.slice(0, 220) || label,
      author: author.slice(0, 260), license, licenseUrl }];
  });
  const distinct: typeof candidates = [], additional: typeof candidates = [];
  const authors = new Set<string>();
  for (const candidate of candidates) {
    if (authors.has(candidate.author)) additional.push(candidate);
    else { authors.add(candidate.author); distinct.push(candidate); }
  }
  return [...distinct, ...additional].slice(0, 5);
}
