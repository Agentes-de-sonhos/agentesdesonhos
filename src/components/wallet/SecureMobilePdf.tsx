import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { Button } from "@/components/ui/button";

/** Render only one page at a time from already-authorized local bytes. */
export default function SecureMobilePdf({ blob, onDownload, downloading }: {
  blob: Blob;
  onDownload: () => void;
  downloading?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [paintedPage, setPaintedPage] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | undefined;
    void (async () => {
      try {
        const [pdfjs, worker, bytes] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
          blob.arrayBuffer(),
        ]);
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes), enableXfa: false, useSystemFonts: true });
        const document = await loadingTask.promise;
        if (!cancelled) setPdf(document);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      void loadingTask?.destroy().catch(() => {});
    };
  }, [blob]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let rendering: RenderTask | undefined;
    void (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(1536 / base.width, 2048 / base.height);
        if (!Number.isFinite(scale) || scale <= 0) throw new Error("Invalid page size");
        const viewport = page.getViewport({ scale });
        canvas.width = Math.max(1, Math.ceil(viewport.width));
        canvas.height = Math.max(1, Math.ceil(viewport.height));
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas unavailable");
        rendering = page.render({ canvas, canvasContext: context, viewport });
        await rendering.promise;
        if (!cancelled) setPaintedPage(pageNumber);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      rendering?.cancel();
    };
  }, [pdf, pageNumber]);

  if (failed) return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <p role="alert" className="max-w-xs text-sm text-muted-foreground">Não foi possível visualizar o PDF aqui. Você pode baixá-lo para abrir no aparelho.</p>
      <Button type="button" onClick={onDownload} disabled={downloading} className="rounded-xl">
        <Download className="mr-1.5 size-4" aria-hidden="true" /> Baixar PDF
      </Button>
    </div>
  );

  function changePage(next: number) {
    panel.current?.scrollTo?.({ top: 0 });
    setPageNumber(next);
  }

  const painting = paintedPage !== pageNumber;
  return (
    <div className="flex h-full min-h-0 flex-col">
      {pdf && pdf.numPages > 1 && <nav aria-label="Páginas do PDF" className="flex shrink-0 items-center justify-center gap-4 border-b bg-background px-2 py-1.5">
        <Button type="button" variant="outline" size="icon" aria-label="Página anterior" disabled={pageNumber === 1 || painting} onClick={() => changePage(pageNumber - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
        <span aria-live="polite" className="text-sm font-medium tabular-nums">Página {pageNumber} de {pdf.numPages}</span>
        <Button type="button" variant="outline" size="icon" aria-label="Próxima página" disabled={pageNumber === pdf.numPages || painting} onClick={() => changePage(pageNumber + 1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
      </nav>}
      <div ref={panel} className="min-h-0 flex-1 overflow-auto p-2">
        {painting && <div role="status" className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Carregando PDF…</div>}
        <canvas ref={canvasRef} role="img" aria-label={`Página ${pageNumber} do PDF`} hidden={painting} className="mx-auto h-auto max-w-full bg-white shadow-sm" />
      </div>
    </div>
  );
}
