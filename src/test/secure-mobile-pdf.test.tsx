import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SecureDocumentViewer } from "@/components/wallet/SecureDocumentViewer";
import type { SecureDocumentBlob } from "@/lib/secureDocumentFetch";

const mock = vi.hoisted(() => ({ getDocument: vi.fn(), getPage: vi.fn(), paint: vi.fn(), destroy: vi.fn(async () => {}) }));
vi.mock("pdfjs-dist", () => ({ getDocument: mock.getDocument, GlobalWorkerOptions: {} }));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({ default: "/assets/worker.mjs" }));

const bytes = new Uint8Array([1, 2, 3]);
const blob = { arrayBuffer: async () => bytes.buffer } as Blob;
const pdf = { objectUrl: "blob:wallet-test", blob, contentType: "application/pdf", fileName: "Bilhete fictício.pdf", kind: "pdf" } satisfies SecureDocumentBlob;
const download = vi.fn();
function view(mobile = true, doc = pdf) {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: mobile, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  return render(<SecureDocumentViewer doc={doc} open loading={false} error={null} fileName={doc.fileName} onClose={vi.fn()} onRetry={vi.fn()} onDownload={download} />);
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({}) as CanvasRenderingContext2D);
  mock.paint.mockReturnValue({ promise: Promise.resolve(), cancel: vi.fn() });
  mock.getPage.mockResolvedValue({ getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }), render: mock.paint });
  mock.getDocument.mockReturnValue({ promise: Promise.resolve({ numPages: 2, getPage: mock.getPage }), destroy: mock.destroy });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("carteira: PDF autorizado no celular", () => {
  it("renderiza os bytes locais, permite paginar e não usa iframe", async () => {
    const { unmount } = view();
    expect(await screen.findByRole("img", { name: "Página 1 do PDF" })).toBeVisible();
    expect(document.querySelector("iframe")).toBeNull();
    expect(mock.getDocument).toHaveBeenCalledWith(expect.objectContaining({ data: bytes }));
    expect(mock.paint).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(await screen.findByRole("img", { name: "Página 2 do PDF" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Próxima página" })).toBeDisabled();
    unmount();
    expect(mock.destroy).toHaveBeenCalled();
  });
  it("mostra um botão de download se não conseguir pré-visualizar", async () => {
    mock.getDocument.mockImplementation(() => { throw Error("Documento ilegível"); });
    view();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível visualizar");
    fireEvent.click(screen.getByRole("button", { name: "Baixar PDF" }));
    expect(download).toHaveBeenCalledTimes(1);
  });
  it("preserva a abertura local do desktop", async () => {
    view(false);
    await waitFor(() => expect(screen.getByTitle("Bilhete fictício.pdf")).toHaveAttribute("src", "blob:wallet-test"));
    expect(mock.getDocument).not.toHaveBeenCalled();
  });
});
