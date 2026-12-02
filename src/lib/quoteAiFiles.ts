import { MAX_QUOTE_FILE_BYTES, MAX_QUOTE_PDF_PAGES, validateQuoteMaterials, type QuoteMaterialPayload, type QuoteVisual } from "../../supabase/functions/_shared/quoteAiAttachments";

export type QuoteAiMaterial = QuoteMaterialPayload & { id: string; status: "lendo" | "ok" | "falhou"; sent: boolean; error?: string };

async function imageData(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height) throw new Error("Imagem vazia.");
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível ler a imagem.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.9);
  } finally { bitmap.close(); }
}

export async function prepareQuoteFile(file: File): Promise<QuoteMaterialPayload> {
  if (file.size > MAX_QUOTE_FILE_BYTES) throw new Error("O arquivo deve ter até 5 MB.");
  if (file.size === 0) throw new Error("Arquivo vazio.");
  const name = file.name;
  if (/\.(jpe?g|png|webp)$/i.test(name) && ["image/jpeg", "image/png", "image/webp", ""].includes(file.type)) {
    const result = { name, text: "", images: [{ page: 1, data_url: await imageData(file) }] };
    return validateQuoteMaterials([result])[0];
  }
  if (file.type.startsWith("text/") || /\.txt$/i.test(name)) {
    const result = { name, text: await file.text() };
    return validateQuoteMaterials([result])[0];
  }
  if (!/\.pdf$/i.test(name)) throw new Error("Use PDF, TXT, JPG, PNG ou WebP.");
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    if (pdf.numPages > MAX_QUOTE_PDF_PAGES) throw new Error("O PDF deve ter até 15 páginas. Divida o arquivo.");
    const texts: string[] = [], images: QuoteVisual[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = new Map<number, { x: number; text: string }[]>();
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const y = Math.round(-item.transform[5] / 4) * 4;
        const row = rows.get(y) || [];
        row.push({ x: item.transform[4], text: item.str.trim() }); rows.set(y, row);
      }
      const text = [...rows.entries()].sort(([a], [b]) => a - b).map(([, row]) => row.sort((a, b) => a.x - b.x).map((i) => i.text).join("  ")).join("\n");
      if (text.trim()) texts.push(`--- Página ${pageNumber} ---\n${text}`);
      // A scanned price table can coexist with a selectable heading: do not miss it.
      const ops = await page.getOperatorList();
      const hasImage = ops.fnArray.some((op) => [pdfjs.OPS.paintImageXObject, pdfjs.OPS.paintInlineImageXObject, pdfjs.OPS.paintImageXObjectRepeat].includes(op));
      if (text.trim().length < 40 || hasImage) {
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 2000 / Math.max(base.width, base.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Não foi possível ler uma página do PDF.");
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        images.push({ page: pageNumber, data_url: canvas.toDataURL("image/jpeg", 0.9) });
      }
      page.cleanup();
    }
    return validateQuoteMaterials([{ name, text: texts.join("\n\n"), ...(images.length ? { images } : {}) }])[0];
  } finally { await pdf.destroy(); }
}