/** Shared browser/server bounds; no remote image URLs or persistent document storage. */
export const MAX_QUOTE_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_QUOTE_MATERIALS = 10;
export const MAX_QUOTE_VISUALS = 15;
export const MAX_QUOTE_VISUAL_BYTES = 8 * 1024 * 1024;
export const MAX_QUOTE_PDF_PAGES = 15;
export type QuoteVisual = { page: number; data_url: string };
export type QuoteMaterialPayload = { name: string; text: string; images?: QuoteVisual[] };

export function validateQuoteMaterials(input: unknown): QuoteMaterialPayload[] {
  if (!Array.isArray(input)) throw new Error("Arquivos inválidos.");
  if (input.length > MAX_QUOTE_MATERIALS) throw new Error("Envie até 10 arquivos por análise.");
  let count = 0, bytes = 0, textBudget = 60000;
  return input.map((raw: unknown, index) => {
    if (!raw || typeof raw !== "object") throw new Error("Arquivo inválido.");
    const m = raw as Record<string, unknown>;
    const text = typeof m.text === "string" ? m.text : "";
    textBudget -= text.length;
    if (textBudget < 0) throw new Error("Há texto demais nesta análise. Divida os materiais.");
    if (m.images !== undefined && !Array.isArray(m.images)) throw new Error("Imagens inválidas.");
    const images = (Array.isArray(m.images) ? m.images : []).map((rawImage: unknown) => {
      if (!rawImage || typeof rawImage !== "object") throw new Error("Imagem inválida.");
      const image = rawImage as Record<string, unknown>;
      if (typeof image.page !== "number" || !Number.isInteger(image.page) || image.page < 1 || image.page > MAX_QUOTE_PDF_PAGES) throw new Error("Página inválida.");
      if (typeof image.data_url !== "string") throw new Error("Imagem inválida.");
      const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.data_url);
      if (!match || match[2].length % 4 !== 0) throw new Error("Use imagens JPG, PNG ou WebP.");
      const base64 = match[2];
      const size = base64.length * 3 / 4 - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
      bytes += size; count += 1;
      if (size > MAX_QUOTE_FILE_BYTES || bytes > MAX_QUOTE_VISUAL_BYTES || count > MAX_QUOTE_VISUALS) throw new Error("As imagens excedem o limite desta análise. Divida os arquivos.");
      // Decode only the signature; never fetch a caller-supplied URL.
      const signature = atob(base64.slice(0, 16));
      const valid = match[1] === "jpeg" ? signature.startsWith("\xff\xd8\xff")
        : match[1] === "png" ? signature.startsWith("\x89PNG\r\n\x1a\n")
        : signature.startsWith("RIFF") && signature.slice(8, 12) === "WEBP";
      if (!valid) throw new Error("O conteúdo da imagem não corresponde ao formato.");
      return { page: image.page, data_url: image.data_url };
    });
    if (!text.trim() && images.length === 0) throw new Error("Um dos arquivos não tem conteúdo legível.");
    return { name: typeof m.name === "string" ? m.name.slice(0, 120) : `material-${index + 1}`, text, ...(images.length ? { images } : {}) };
  });
}