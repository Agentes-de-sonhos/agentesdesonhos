import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Images, Play, X } from "lucide-react";

const kit = "https://shubertticketing.egnyte.com/fl/yrbcJMHFFHfM";
const photos = [
  { src: "/broadway/chicago/cena-266.jpg", label: "Dançarinos de Chicago sob luz azul", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-370.jpg", label: "Elenco de Chicago em um número coreografado", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-439.jpg", label: "Elenco no palco sob o letreiro iluminado de Chicago", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/arte-oficial.jpg", label: "Cartaz oficial de Chicago", credit: "Chicago · acervo Broadway Inbound" },
  { src: "/broadway/chicago/cena-157.jpg", label: "Artista no palco em fotografia em preto e branco", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-1367.jpg", label: "Duas dançarinas em frente a uma cortina brilhante", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-131.jpg", label: "Elenco enquadrado por plumas vermelhas e azuis", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-96.jpg", label: "Duas artistas sob um holofote em cena em preto e branco", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-537.jpg", label: "Atriz ergue um jornal com a manchete Roxie Rocks Chicago", credit: "Julieta Cervantes" },
  { src: "/broadway/chicago/cena-655.jpg", label: "Duas artistas no palco em fotografia em preto e branco", credit: "Julieta Cervantes" },
];
const tile = "relative grid min-w-0 place-items-center overflow-hidden rounded-xl bg-[#160e13] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
const toolbar = "inline-flex min-h-11 items-center justify-center gap-1 rounded-full px-3 py-2 text-sm text-white hover:bg-white/15 focus-visible:outline focus-visible:outline-white";
const imageClass = "absolute inset-0 h-full w-full object-contain";

export function ChicagoGallery({ videoId }: { videoId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [index, setIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  const photo = index < 0 ? undefined : photos[index];
  const openGallery = (i: number, button: HTMLButtonElement) => {
    opener.current = button;
    setIndex(i);
    setOpen(true);
    dialog.current?.showModal();
  };
  const next = (step: number) => setIndex(i => (i + 1 + step + photos.length + 1) % (photos.length + 1) - 1);
  return (
    <section aria-label="Galeria do musical" className="mt-6">
      <div className="grid gap-2 md:grid-cols-[2fr_1fr]">
        <button type="button" className={tile + " aspect-video md:aspect-auto md:min-h-[400px]"} onClick={ev => openGallery(-1, ev.currentTarget)}>
          <img src={photos[2].src} alt="" className={imageClass} />
          <span aria-hidden className="absolute inset-0 bg-black/35" />
          <span className="relative inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-[#211a20] shadow-xl">
            <Play className="h-4 w-4 fill-current" aria-hidden /> Assistir ao vídeo oficial
          </span>
        </button>
        <div className="grid grid-cols-2 grid-rows-2 gap-2">
          {[0, 1, 5].map(i => { const p = photos[i]; return (
            <button key={p.src} type="button" className={tile + " min-h-24 sm:min-h-28"} aria-label={`Ampliar: ${p.label}`} onClick={ev => openGallery(i, ev.currentTarget)}>
              <img src={p.src} alt={p.label} className={imageClass} referrerPolicy="no-referrer" />
            </button>
          ); })}
          <button type="button" aria-label="Ver todas as fotos" className={tile + " min-h-24 sm:min-h-28"} onClick={ev => openGallery(0, ev.currentTarget)}>
            <img src={photos[3].src} alt="" className={imageClass} />
            <span className="absolute inset-0 bg-black/55" aria-hidden />
            <span className="relative flex flex-col items-center gap-1 px-2 text-center text-xs font-semibold text-white sm:text-sm"><Images className="h-5 w-5" aria-hidden />Ver todas as fotos<span aria-hidden className="text-[11px] font-medium text-white/90">{photos.length} fotos + vídeo</span></span>
          </button>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Fotos de palco: Julieta Cervantes. Arte promocional: Chicago. <a className="underline" href={kit} target="_blank" rel="noreferrer">Acervo Broadway Inbound</a>.</p>
      <dialog ref={dialog} aria-label="Vídeo e fotos de Chicago" className="m-auto max-h-[92dvh] w-[calc(100%-1rem)] max-w-5xl overflow-auto rounded-2xl bg-[#160e13] p-0 text-white backdrop:bg-black/70"
        onClose={() => { setOpen(false); opener.current?.focus(); }}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => { if(event.key === "ArrowLeft" || event.key === "ArrowRight"){event.preventDefault();next(event.key === "ArrowRight" ? 1 : -1);} }}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
          <h2 className="font-semibold">{photo ? `Foto ${index + 1} de ${photos.length} · ${photo.label}` : "Vídeo oficial de Chicago"}</h2>
          <button className={toolbar} type="button" aria-label="Fechar galeria" onClick={() => dialog.current?.close()}><X className="h-5 w-5" /></button>
        </div>
        {open && (photo ? <img src={photo.src} alt={photo.label} referrerPolicy="no-referrer" className="mx-auto h-[min(58dvh,620px)] w-full object-contain" />
          : <div className="relative mx-auto aspect-video max-h-[65dvh] w-full"><iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`} title="Chicago: vídeo oficial do musical" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>)}
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <button type="button" className={toolbar} onClick={() => next(-1)} aria-label="Foto ou vídeo anterior"><ChevronLeft className="h-5 w-5" /></button>
          {photo ? <span className="text-center text-xs">{photo.credit}</span> : <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer" className="text-xs underline">Abrir no YouTube</a>}
          <button type="button" className={toolbar} onClick={() => next(1)} aria-label="Próxima foto ou vídeo"><ChevronRight className="h-5 w-5" /></button>
        </div>
        {open && <div role="group" aria-label="Índice da galeria" className="flex min-w-0 gap-2 overflow-x-auto border-t border-white/10 px-3 py-2">
          <button type="button" aria-pressed={index === -1} onClick={() => setIndex(-1)} className="grid h-12 w-[4.5rem] shrink-0 place-items-center rounded-md border border-white/30 aria-pressed:border-white aria-pressed:bg-white/20 focus-visible:outline focus-visible:outline-white" aria-label="Vídeo oficial"><Play className="h-4 w-4" aria-hidden /></button>
          {photos.map((item, i) => <button type="button" key={item.src} aria-label={`Foto ${i + 1}: ${item.label}`} aria-pressed={index === i} onClick={() => setIndex(i)} className="relative h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-md border border-white/30 aria-pressed:border-white aria-pressed:ring-1 aria-pressed:ring-white focus-visible:outline focus-visible:outline-white"><img src={item.src} alt="" className={imageClass} loading="lazy" /></button>)}
        </div>}
      </dialog>
    </section>
  );
}
