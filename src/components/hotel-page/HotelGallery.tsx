import { useCallback, useEffect, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { HotelPhoto } from "./types";

function Credit({ text }: { text: string }) {
  if (text.trim().toLowerCase() === "club med") return null;
  return <span className="absolute bottom-2 left-2 max-w-[70%] truncate rounded bg-foreground/60 px-1.5 py-0.5 text-[10px] text-background" data-testid="photo-credit">Foto: {text}</span>;
}

export function HotelGallery({ photos, hotelName, credit, creditMode }: { photos: HotelPhoto[]; hotelName: string; credit?: string; creditMode?: "dialog" }) {
  const [open, setOpen] = useState<number | null>(null);
  const total = photos.length;
  const creditsInDialog = creditMode === "dialog";

  const go = useCallback(
    (delta: number) => setOpen((i) => (i === null ? i : (i + delta + total) % total)),
    [total],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  const [touchX, setTouchX] = useState<number | null>(null);

  if (!total) return null;
  const [main, side1, side2] = photos;
  const thumbs = photos.slice(3, 8);

  const Tile = ({ i, className, eager }: { i: number; className?: string; eager?: boolean }) => (
    <button
      type="button"
      onClick={() => setOpen(i)}
      className={`group relative overflow-hidden rounded-xl bg-muted ${className ?? ""}`}
      aria-label={`Ampliar foto ${i + 1}`}
    >
      <img
        src={photos[i].url}
        alt={photos[i].alt}
        loading={eager ? "eager" : "lazy"}
        className={`absolute inset-0 h-full w-full ${photos[i].preserveFraming ? "object-contain" : "object-cover transition-transform duration-500 group-hover:scale-105"}`}
      />
      {!creditsInDialog && photos[i].credit && <Credit text={photos[i].credit!} />}
    </button>
  );

  return (
    <>
      {/* Mobile: carrossel deslizante */}
      <div className="md:hidden">
        <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {photos.map((p, i) => (
            <button key={i} type="button" onClick={() => setOpen(i)} className="relative aspect-[4/3] w-[85%] shrink-0 snap-center overflow-hidden rounded-xl bg-muted">
              <img src={p.url} alt={p.alt} loading={i ? "lazy" : "eager"} className={`h-full w-full ${p.preserveFraming ? "object-contain" : "object-cover"}`} />
              {!creditsInDialog && p.credit && <Credit text={p.credit} />}
              <span className="absolute bottom-2 right-2 rounded-full bg-foreground/70 px-2 py-0.5 text-xs text-background">{i + 1}/{total}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop: mosaico */}
      <div className="hidden gap-2 md:grid">
        <div className="grid h-[420px] grid-cols-[2.2fr_1fr] gap-2">
          <Tile i={0} eager className="h-full" />
          <div className="grid min-h-0 grid-rows-2 gap-2">
            {side1 ? <Tile i={1} /> : <div className="rounded-xl bg-muted" />}
            {side2 ? <Tile i={2} /> : <div className="rounded-xl bg-muted" />}
          </div>
        </div>
        {thumbs.length > 0 && (
          <div className="grid h-[140px] grid-cols-5 gap-2">
            {thumbs.map((_, k) => {
              const i = k + 3;
              const last = k === thumbs.length - 1;
              return last ? (
                <button key={i} type="button" onClick={() => setOpen(0)} className="relative overflow-hidden rounded-xl bg-muted">
                  <img src={photos[i].url} alt="" loading="lazy" className={`absolute inset-0 h-full w-full ${photos[i].preserveFraming ? "object-contain" : "object-cover"}`} />
                  {!creditsInDialog && photos[i].credit && <Credit text={photos[i].credit!} />}
                  <span className="pointer-events-none absolute inset-0 grid place-items-center bg-foreground/45 text-sm font-semibold text-background">
                    <span className="flex items-center gap-1.5"><Images className="h-4 w-4" />Ver todas as fotos</span>
                  </span>
                </button>
              ) : (
                <Tile key={i} i={i} />
              );
            })}
          </div>
        )}
      </div>
      {total > 1 && (
        <button type="button" onClick={() => setOpen(0)} className="mt-2 flex items-center gap-1.5 text-sm font-medium text-primary md:hidden">
          <Images className="h-4 w-4" /> Ver todas as {total} fotos
        </button>
      )}
      {!creditsInDialog && credit && total > 0 && <p className="mt-3 text-xs text-muted-foreground" data-testid="gallery-credit">Fotos: {credit}</p>}
      {!creditsInDialog && photos.some((p) => p.creditUrl) && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {photos.some((p) => p.credit?.endsWith(" · Google Maps")) ? "Fotos via Google Maps · " : "Fotos: "}{Array.from(new Map(photos.filter((p) => p.creditUrl).map((p) => [p.creditUrl, p])).values()).map((p, i) => (
            <span key={p.creditUrl}>{i > 0 ? " · " : ""}<a href={p.creditUrl} target="_blank" rel="noopener noreferrer" className="underline">{p.credit?.replace(/ · Google Maps$/, "")}</a></span>
          ))}
        </p>
      )}
      {creditsInDialog && <PhotoCreditsDialog photos={photos} />}
      {void main}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-5xl border-0 bg-foreground p-0 text-background [&>button]:hidden">
          <DialogTitle className="sr-only">Fotos de {hotelName}</DialogTitle>
          {open !== null && (
            <div
              className="relative"
              onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX === null) return;
                const dx = e.changedTouches[0].clientX - touchX;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                setTouchX(null);
              }}
            >
              <img src={photos[open].url} alt={photos[open].alt} className="max-h-[80vh] w-full rounded-t-lg object-contain" />
              <button type="button" onClick={() => setOpen(null)} aria-label="Fechar" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-background/90 text-foreground">
                <X className="h-4 w-4" />
              </button>
              {total > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
              <div className="flex items-center justify-between px-4 py-3 text-sm">
                <span>{photos[open].alt}{!creditsInDialog && photos[open].credit && photos[open].credit.trim().toLowerCase() !== "club med" && <span className="ml-2 opacity-80" data-testid="photo-credit">· Foto: {photos[open].credit}</span>}</span>
                <span>{open + 1} / {total}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function PhotoCreditsDialog({ photos }: { photos: HotelPhoto[] }) {
  const groups = new Map<string, HotelPhoto[]>();
  for (const photo of photos) {
    const key = JSON.stringify([photo.sourceUrl ?? "", photo.credit ?? ""]);
    const group = groups.get(key) ?? [];
    group.push(photo);
    groups.set(key, group);
  }
  return (
    <div className="mt-3 flex justify-end">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium text-primary hover:underline">
            <Camera className="h-4 w-4" aria-hidden="true" /> Créditos das fotos
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg sm:max-w-xl">
          <DialogTitle>Créditos das fotos</DialogTitle>
          <DialogDescription>Fontes das imagens desta galeria.</DialogDescription>
          <ul className="space-y-4">
            {Array.from(groups, ([key, group]) => {
              const { sourceUrl, sourceLabel, credit } = group[0];
              return (
                <li key={key} className="space-y-2 rounded-lg border p-3">
                  {sourceUrl && /^https?:\/\//i.test(sourceUrl) && (
                    <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="break-words font-medium text-primary underline underline-offset-2">{sourceLabel || "Ver fonte oficial"}</a>
                  )}
                  {credit && <p className="text-sm text-muted-foreground">Crédito: {credit}</p>}
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {group.map((p) => (
                      <li key={p.url}>
                        <img src={p.url} alt="" loading="lazy" className="aspect-video w-full rounded-md object-contain bg-muted" />
                        <span className="text-xs text-muted-foreground">{p.alt}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
