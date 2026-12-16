import { Camera, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import type { KaribuHighlightPhoto } from "@/lib/karibuTravelHighlights";

/** Shared gallery credit dialog, with tenant-specific captions and attribution. */
export function KaribuHighlightPhotoCredits({ photos, agencyName = "Karibu Turismo", showEdits = false, sectionName = "seção Destaques", onImage = false }: { photos: KaribuHighlightPhoto[]; agencyName?: string; showEdits?: boolean; sectionName?: string; onImage?: boolean }) {
  if (photos.length === 0) return null;
  return (
    <Dialog>
      <div className={onImage ? "flex justify-end" : "mt-4 flex justify-end"}>
        <DialogTrigger type="button" className={`inline-flex min-h-10 items-center gap-2 rounded-md text-sm focus-visible:outline focus-visible:outline-2 ${onImage ? "bg-black/55 px-3 text-white hover:bg-black/75 focus-visible:outline-white" : "px-1 text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-primary"}`}>
          <Camera className="size-4 shrink-0" aria-hidden="true" /> <span className={onImage ? "sr-only sm:not-sr-only" : undefined}>Créditos das fotos</span>
        </DialogTrigger>
      </div>
      <DialogContent hideClose className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white">
        <DialogHeader className="pr-5">
          <DialogTitle>Créditos das fotos</DialogTitle>
          <DialogDescription>Créditos de imagem: {sectionName} da {agencyName}.</DialogDescription>
        </DialogHeader>
        <DialogClose aria-label="Fechar créditos das fotos" className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <X className="size-4" aria-hidden="true" />
        </DialogClose>
        <ul className="grid gap-3 sm:grid-cols-2">
          {photos.map(photo => (
            <li key={photo.key} className="flex min-w-0 items-start gap-3 rounded-xl border border-border p-3">
              <img src={photo.image} alt="" loading="lazy" className="h-14 w-16 shrink-0 rounded-md object-cover" />
              <div className="min-w-0 text-xs leading-relaxed">
                <p className="font-semibold text-foreground">{photo.title}</p>
                {photo.caption && <p className="text-muted-foreground">{photo.caption}</p>}
                <p className="text-muted-foreground">{photo.author}</p>
                <div className="flex flex-wrap gap-x-2">
                  {photo.source && <a className="underline underline-offset-2" href={photo.source} data-highlight-photo-credit={showEdits ? "" : undefined} target="_blank" rel="noopener noreferrer">Fonte</a>}
                  {photo.licenseUrl && <a className="underline underline-offset-2" href={photo.licenseUrl} data-highlight-photo-credit={showEdits ? "" : undefined} target="_blank" rel="noopener noreferrer">{photo.license}</a>}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{showEdits ? "Fotografias redimensionadas para a web, com ajustes de enquadramento no site." : "O enquadramento das imagens nos destaques pode variar."}</p>
      </DialogContent>
    </Dialog>
  );
}
