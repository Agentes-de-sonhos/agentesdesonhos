import { beforeEach, describe, expect, it, vi } from "vitest";
import { validateQuoteMaterials, MAX_QUOTE_FILE_BYTES, MAX_QUOTE_VISUALS } from "../../supabase/functions/_shared/quoteAiAttachments";
import { prepareQuoteFile } from "@/lib/quoteAiFiles";

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8ioAAAAASUVORK5CYII=";
const mocks = vi.hoisted(() => ({ document: vi.fn(), render: vi.fn(), destroy: vi.fn() }));
vi.mock("pdfjs-dist", () => ({ GlobalWorkerOptions: {}, OPS: { paintImageXObject: 1, paintInlineImageXObject: 2, paintImageXObjectRepeat: 3 }, getDocument: mocks.document }));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({ default: "worker" }));

describe("materiais de orçamento, validação compartilhada", () => {
  it("aceita print com fonte e número da página, sem depender de texto extraído", () => {
    expect(validateQuoteMaterials([{ name: "cotação.png", text: "", images: [{ page: 1, data_url: png }] }])[0].images).toEqual([{ page: 1, data_url: png }]);
  });
  it("preserva texto digital sem adicionar imagens", () => {
    expect(validateQuoteMaterials([{ name: "cotação.txt", text: "10x sem juros" }])).toEqual([{ name: "cotação.txt", text: "10x sem juros" }]);
  });
  it("recusa URLs externas, inclusive servidores privados", () => {
    for (const url of ["https://example.com/print.png", "http://127.0.0.1/image"]) expect(() => validateQuoteMaterials([{ images: [{ page: 1, data_url: url }] }])).toThrow("JPG");
  });
  it("recusa formato adulterado e base64 inválido", () => {
    for (const url of [png.replace("image/png", "image/jpeg"), "data:image/png;base64,!!!!"]) expect(() => validateQuoteMaterials([{ images: [{ page: 1, data_url: url }] }])).toThrow();
  });
  it("não ignora arquivos vazios ou páginas fora do limite", () => {
    expect(() => validateQuoteMaterials([{ name: "vazio.pdf", text: "" }])).toThrow("legível");
    expect(() => validateQuoteMaterials([{ images: [{ page: 16, data_url: png }] }])).toThrow("Página");
  });
  it("recusa mais de 15 páginas visuais sem truncar silenciosamente", () => {
    expect(() => validateQuoteMaterials([{ images: Array.from({ length: MAX_QUOTE_VISUALS + 1 }, (_, i) => ({ page: i % 15 + 1, data_url: png })) }])).toThrow("limite");
  });
  it("limita dez materiais e o tamanho agregado", () => {
    expect(() => validateQuoteMaterials(Array.from({ length: 11 }, () => ({ text: "cotação" })))).toThrow("10");
    const large = "data:image/png;base64," + btoa("\x89PNG\r\n\x1a\n" + "x".repeat(4 * 1024 * 1024));
    expect(() => validateQuoteMaterials([{ images: [1, 2].map((page) => ({ page, data_url: large })) }])).toThrow("limite");
  });
});

describe("PDFs no navegador", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(png);
    mocks.render.mockReturnValue({ promise: Promise.resolve() });
  });
  const pdfFile = () => Object.assign(new File(["pdf"], "cotação.pdf", { type: "application/pdf" }), { arrayBuffer: async () => new ArrayBuffer(3) });
  const page = (text: string, image = false) => ({
    getTextContent: async () => ({ items: text ? [{ str: text, transform: [1, 0, 0, 1, 0, 100] }] : [] }),
    getOperatorList: async () => ({ fnArray: image ? [1] : [] }),
    getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }),
    render: mocks.render, cleanup: vi.fn(),
  });
  it("renderiza PDF escaneado, com a página original identificada", async () => {
    mocks.document.mockReturnValue({ promise: Promise.resolve({ numPages: 1, getPage: async () => page(""), destroy: mocks.destroy }) });
    const result = await prepareQuoteFile(pdfFile());
    expect(result.images).toEqual([{ page: 1, data_url: png }]);
    expect(mocks.render).toHaveBeenCalledTimes(1);
    expect(mocks.destroy).toHaveBeenCalledTimes(1);
  });
  it("PDF misto preserva texto e tabela em imagem mesmo com título selecionável", async () => {
    const text = "Hospedagem em Recife: 10x sem juros, total R$ 5.000,00.";
    mocks.document.mockReturnValue({ promise: Promise.resolve({ numPages: 2, getPage: async (n: number) => page(text, n === 2), destroy: mocks.destroy }) });
    const result = await prepareQuoteFile(pdfFile());
    expect(result.text).toContain(text);
    expect(result.images?.map((i) => i.page)).toEqual([2]);
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });
  it("não renderiza PDF puramente textual", async () => {
    mocks.document.mockReturnValue({ promise: Promise.resolve({ numPages: 1, getPage: async () => page("Hotel de teste em Recife, 10x sem juros, total R$ 5.000."), destroy: mocks.destroy }) });
    expect((await prepareQuoteFile(pdfFile())).images).toBeUndefined();
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("PDF acima de 15 páginas é recusado e liberado da memória", async () => {
    mocks.document.mockReturnValue({ promise: Promise.resolve({ numPages: 16, destroy: mocks.destroy }) });
    await expect(prepareQuoteFile(pdfFile())).rejects.toThrow("15 páginas");
    expect(mocks.destroy).toHaveBeenCalledTimes(1);
  });
  it("recusa arquivos acima de 5 MB antes de abrir o PDF", async () => {
    const file = new File([new Uint8Array(MAX_QUOTE_FILE_BYTES + 1)], "grande.pdf");
    await expect(prepareQuoteFile(file)).rejects.toThrow("5 MB");
    expect(mocks.document).not.toHaveBeenCalled();
  });
  it("recusa HEIC e arquivos vazios com orientação", async () => {
    await expect(prepareQuoteFile(new File(["data"], "print.heic"))).rejects.toThrow("JPG");
    await expect(prepareQuoteFile(new File([], "print.png"))).rejects.toThrow("vazio");
  });
});