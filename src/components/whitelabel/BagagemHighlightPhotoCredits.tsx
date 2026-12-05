import { Camera } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type ImageKey = "bagagemCanada" | "bagagemPisa" | "bagagemCasteloCinderela" | "bagagemIberostarWaves" | "bagagemDisneyCruise" | "bagagemMendozaVendimia";

const credits: { key: ImageKey; title: string; author: string; source?: string; license?: string; licenseUrl?: string }[] = [
  { key: "bagagemCanada", title: "Canadá", author: "Gorgo", source: "https://commons.wikimedia.org/wiki/File:Moraine_Lake_17092005.jpg", license: "Domínio público", licenseUrl: "https://commons.wikimedia.org/wiki/File:Moraine_Lake_17092005.jpg#Licensing" },
  { key: "bagagemPisa", title: "Europa do seu jeito", author: "Eva Hamitaj", source: "https://www.pexels.com/photo/leaning-tower-of-pisa-on-a-clear-day-36435319/", license: "Licença Pexels", licenseUrl: "https://www.pexels.com/license/" },
  { key: "bagagemCasteloCinderela", title: "Orlando e parques", author: "Poppy Martinez", source: "https://www.pexels.com/photo/majestic-cinderella-castle-in-disney-world-34262762/", license: "Licença Pexels", licenseUrl: "https://www.pexels.com/license/" },
  { key: "bagagemIberostarWaves", title: "Iberostar Waves Bahia", author: "Iberostar Waves Bahia" },
  { key: "bagagemDisneyCruise", title: "Cruzeiros e Disney Cruise Line", author: "Acervo Bagagem na Mão" },
  { key: "bagagemMendozaVendimia", title: "Mendoza & Vendimia", author: "David / Wikimedia Commons", source: "https://commons.wikimedia.org/wiki/File:Vineyard_in_Mendoza%2C_Argentina.jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
];

export function BagagemHighlightPhotoCredits({ images }: { images: Record<ImageKey, string> }) {
  return (
    <Dialog>
      <div className="mt-4 flex justify-end">
        <DialogTrigger className="inline-flex min-h-10 items-center gap-2 rounded-md px-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <Camera className="size-4 shrink-0" aria-hidden="true" /> Créditos das fotos
        </DialogTrigger>
      </div>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white">
        <DialogHeader className="pr-5">
          <DialogTitle>Créditos das fotos</DialogTitle>
          <DialogDescription>Imagens da seção Destaques da Bagagem na Mão.</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-3 sm:grid-cols-2">
          {credits.map(photo => (
            <li key={photo.key} className="flex min-w-0 items-start gap-3 rounded-xl border border-border p-3">
              <img src={images[photo.key]} alt="" loading="lazy" className="h-14 w-16 shrink-0 rounded-md object-cover" />
              <div className="min-w-0 text-xs leading-relaxed">
                <p className="font-semibold text-foreground">{photo.title}</p>
                <p className="text-muted-foreground">{photo.author}</p>
                <div className="flex flex-wrap gap-x-2">
                  {photo.source && <a className="underline underline-offset-2" href={photo.source} target="_blank" rel="noopener noreferrer">Fonte</a>}
                  {photo.licenseUrl && <a className="underline underline-offset-2" href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a>}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">Imagens redimensionadas ou recortadas para o site.</p>
      </DialogContent>
    </Dialog>
  );
}
