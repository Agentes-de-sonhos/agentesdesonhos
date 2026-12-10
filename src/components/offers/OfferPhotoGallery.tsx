import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MAX_OFFER_DESTINATION_PHOTOS, offerDestinationPhotos, offerPhotoCaption, photoSourceName, type OfferDestinationPhoto } from "@/lib/offerDestinationPhotos";

type Props = {
  coverUrl?: string | null;
  title?: string | null;
  destination?: string | null;
  photos?: readonly OfferDestinationPhoto[] | null;
  grayscale?: boolean;
  /** Opt-in (IMM): credit over the active photo instead of the list below. */
  creditOnPhoto?: boolean;
};

export const PHOTO_CREDIT_OVERLAY_CLASS =
  "pointer-events-auto block max-w-[calc(100%-1rem)] rounded-md bg-slate-950/70 px-2 py-1 text-[11px] leading-snug text-white backdrop-blur-sm [&_a]:inline-block [&_a]:py-0.5 [&_a]:text-white [&_a:focus-visible]:rounded-sm [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-white";

export const PHOTO_CREDIT_HOME_CLASS =
  PHOTO_CREDIT_OVERLAY_CLASS.replace("bg-slate-950/70", "bg-black/[0.55]");

type Slide = { url: string; alt: string; credit?: OfferDestinationPhoto };

function safeLink(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const link = new URL(value);
    if (link.protocol === "https:" || link.protocol === "http:") return link.href;
  } catch { /* Ignore invalid external URLs. */ }
}

export function OfferPhotoCredit({ photo, className }: { photo: OfferDestinationPhoto; className?: string }) {
  const { author, license, sourceUrl, licenseUrl } = photo;
  const source = safeLink(sourceUrl);
  const terms = safeLink(licenseUrl);
  if (photo.source === "unsplash" || photo.source === "pexels") {
    const name = photoSourceName(photo);
    const authorLink = safeLink(photo.authorUrl ?? "");
    const home = photo.source === "unsplash" ? "https://unsplash.com/?utm_source=agentes_de_sonhos&utm_medium=referral" : "https://www.pexels.com";
    return (
      <span className={className}>
        Foto de {authorLink ? <a href={authorLink} target="_blank" rel="noreferrer" className="underline underline-offset-2">{author}</a> : author}
        {" no "}<a href={source || home} target="_blank" rel="noreferrer" className="underline underline-offset-2">{name}</a>
      </span>
    );
  }
  return (
    <span className={className}>
      {source ? <a href={source} target="_blank" rel="noreferrer" className="underline underline-offset-2">{author} · Wikimedia Commons</a> : <span>{author} · Wikimedia Commons</span>}
      {" · "}
      {terms ? <a href={terms} target="_blank" rel="noreferrer" className="underline underline-offset-2">{license}</a> : license}
      {" · Recorte na exibição"}
    </span>
  );
}

export function isCommonsPhoto(photo: OfferDestinationPhoto) {
  return !photo.source || photo.source === "commons";
}

export function OfferPhotoCreditsDialog({ photos }: { photos: OfferDestinationPhoto[] }) {
  if (!photos.length) return null;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="w-fit gap-2">
          <Camera className="size-4" aria-hidden /> Créditos das fotos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Créditos das fotos</DialogTitle>
          <DialogDescription>Autoria, fonte e licença das fotos da oferta no Wikimedia Commons.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y">
          {photos.map(photo => (
            <li key={photo.url} className="flex items-start gap-3 py-3">
              <img src={photo.url} alt="" loading="lazy" className="aspect-[4/3] w-16 shrink-0 rounded-lg object-cover sm:w-24" />
              <div className="min-w-0 break-words">
                <p className="font-semibold">{photo.alt}</p>
                <OfferPhotoCredit photo={photo} className="text-xs text-muted-foreground" />
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function OfferPhotoGallery({ coverUrl, title, destination, photos, grayscale, creditOnPhoto }: Props) {
  const cover = coverUrl?.trim();
  const fallbackAlt = [title, destination].filter(Boolean).join(" — ") || "Foto da oferta";
  const activePhotos = offerDestinationPhotos(photos);
  const ordered = [cover, ...activePhotos.map((p) => p.url)].filter((url): url is string => !!url);
  const slides: Slide[] = [...new Set(ordered)].slice(0, MAX_OFFER_DESTINATION_PHOTOS).map((url) => {
    const credit = activePhotos.find((p) => p.url === url);
    return { url, alt: credit?.alt || fallbackAlt, credit };
  });
  const [requestedUrl, setRequestedUrl] = useState<string>();
  const active = Math.max(0, slides.findIndex((p) => p.url === requestedUrl));
  if (slides.length === 0) return null;
  const slide = slides[active];
  const count = slides.length;
  const commonsPhotos = slides.flatMap(({ credit }) => credit && isCommonsPhoto(credit) ? [credit] : []);
  const inlineCreditCount = slides.filter(({ credit }) => credit && !isCommonsPhoto(credit)).length;
  const inlineCredit = slide.credit && !isCommonsPhoto(slide.credit) ? slide.credit : undefined;
  const caption = slide.credit ? offerPhotoCaption(slide.credit) : null;
  const titleOnPhoto = creditOnPhoto && caption !== "Paisagem do destino" ? caption : null;
  const counter = count > 1 && (
    <span aria-live="polite" aria-atomic="true" className="shrink-0 whitespace-nowrap rounded-full bg-slate-950/75 px-3 py-1 text-xs font-medium text-white">
      <span className="sr-only">Foto </span>{active + 1} de {count}
    </span>
  );
  const clearTheme = "border border-white/60 bg-slate-950/65 text-white hover:bg-slate-950 hover:text-white";
  function move(delta: number) {
    setRequestedUrl(slides[(active + delta + count) % count].url);
  }

  return (
    <section aria-label="Fotos da oferta" className="space-y-2">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-muted md:aspect-[16/8] md:rounded-3xl"
        onKeyDown={count > 1 ? (event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          if (event.target instanceof Element && event.target.closest("[data-credit-scroll]")) return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        } : undefined}>
        <img src={slide.url} alt={slide.alt} className={`h-full w-full object-cover ${grayscale ? "grayscale" : ""}`} />
        {count > 1 && <>
          <Button type="button" size="icon" variant="secondary" onClick={() => move(-1)} aria-label="Foto anterior" className={`absolute inset-y-0 left-2 my-auto size-10 rounded-full md:left-4 ${clearTheme}`}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Button>
          <Button type="button" size="icon" variant="secondary" onClick={() => move(1)} aria-label="Próxima foto" className={`absolute inset-y-0 right-2 my-auto size-10 rounded-full md:right-4 ${clearTheme}`}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </Button>
        </>}
        {!creditOnPhoto && counter && <div className="absolute bottom-2.5 right-2.5 md:bottom-4 md:right-4">{counter}</div>}
        {creditOnPhoto && (titleOnPhoto || inlineCredit || counter) && (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex flex-col items-start gap-1.5 md:inset-x-4 md:bottom-4 md:flex-row md:items-end md:justify-between md:gap-4">
            {titleOnPhoto && (
              <p className="max-w-full rounded-md bg-primary px-2.5 py-1 text-sm font-bold leading-tight text-primary-foreground shadow-sm md:max-w-[45%] md:text-lg">
                {titleOnPhoto}
              </p>
            )}
            <div className="ml-auto flex min-w-0 max-w-full items-center justify-end gap-1.5 md:gap-2">
              {inlineCredit && (
                <div data-testid="offer-photo-credit-overlay" data-credit-scroll role="group" aria-label="Crédito da foto" tabIndex={0}
                  className="pointer-events-auto min-w-0 overflow-x-auto overscroll-x-contain rounded-md bg-slate-950/70 text-white backdrop-blur-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
                  <OfferPhotoCredit photo={inlineCredit} className="block w-max whitespace-nowrap px-2 py-1 text-[11px] leading-snug [&_a]:inline-block [&_a]:py-0.5 [&_a]:focus-visible:outline [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-white" />
                </div>
              )}
              {counter}
            </div>
          </div>
        )}
      </div>
      {!creditOnPhoto && caption && <p className="px-0.5 text-sm text-muted-foreground">{caption}</p>}
      {count > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Escolher uma foto">
          {slides.map((photo, index) => (
            <li key={photo.url} className="shrink-0">
              <button type="button" aria-pressed={index === active} aria-label={`Exibir foto ${index + 1}: ${photo.alt}`}
                onClick={() => setRequestedUrl(photo.url)}
                className={`block overflow-hidden rounded-md border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${index === active ? "border-primary" : "border-transparent hover:border-border"}`}>
                <img src={photo.url} alt="" loading="lazy" className={`aspect-video w-16 bg-muted object-cover sm:w-24 ${grayscale ? "grayscale" : ""}`} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <OfferPhotoCreditsDialog photos={commonsPhotos} />
      {inlineCreditCount > 0 && !creditOnPhoto && (
        <details className="px-0.5 text-xs text-muted-foreground">
          <summary className="w-fit cursor-pointer underline-offset-2 hover:underline">{inlineCreditCount === 1 ? "Crédito da imagem" : "Créditos das imagens"}</summary>
          <ul className="mt-1.5 space-y-1.5">
            {slides.flatMap((photo, index) => {
              if (!photo.credit || isCommonsPhoto(photo.credit)) return [];
              return [
                <li key={photo.url}>
                  {count > 1 && <span>Foto {index + 1}: </span>}
                  <OfferPhotoCredit photo={photo.credit} />
                </li>,
              ];
            })}
          </ul>
        </details>
      )}
    </section>
  );
}
