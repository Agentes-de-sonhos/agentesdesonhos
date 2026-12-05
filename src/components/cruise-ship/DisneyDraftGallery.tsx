import { useEffect, useRef, useState } from "react";
import { Film, Play, X, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DISNEY_PREVIEW_PHOTOS, DISNEY_PREVIEW_VIDEOS } from "@/lib/cruiseShips/disneyPreviewMedia";

export function DisneyDraftGallery({ slug, name }: { slug: string; name: string }) {
  const photos = DISNEY_PREVIEW_PHOTOS.filter(p => p.ship === slug);
  const video = DISNEY_PREVIEW_VIDEOS[slug];
  const [active, setActive] = useState<number | null>(null);
  const [filter, setFilter] = useState("Todas");
  const dialog = useRef<HTMLDialogElement>(null);
  const hero = photos.find(p => p.category === "Exterior") ?? photos[0];
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (active !== null && !element.open) {
      if (typeof element.showModal === "function") element.showModal(); else element.setAttribute("open", "");
    } else if (active === null && element.open) {
      if (typeof element.close === "function") element.close(); else element.removeAttribute("open");
    }
  }, [active]);
  const move = (direction: number) => setActive(i => {
    const first = video ? -1 : 0;
    const next = (i ?? first) + direction;
    return next < first ? photos.length - 1 : next >= photos.length ? first : next;
  });
  const categories = ["Todas", ...new Set(photos.map(p => p.category))];
  const credit = <p className="dcl-gallery-credit">Imagens: © Disney · <a href={hero?.source} target="_blank" rel="noopener noreferrer">Disney Cruise Line / fontes oficiais ↗</a>{photos.some(p => p.render) ? " · Imagens de conceito identificadas como render." : ""}</p>;
  return <div className="dcl-gallery-section">
    <div className="dcl-gallery-opening">
      <Button variant="ghost" className="dcl-gallery-hero" aria-label={video ? `Assistir: ${video.title}` : `Ampliar ${hero?.label}`} onClick={() => setActive(video ? -1 : photos.indexOf(hero))}>
        {hero && <img src={hero.url} alt={hero.label} fetchPriority="high" />}
        {video && <span className="dcl-play"><Play aria-hidden="true" /></span>}
      </Button>
      <div className="dcl-gallery-thumbs">{photos.filter(p => p !== hero).slice(0, 4).map(p => <Button key={p.key} variant="ghost" className="dcl-gallery-tile" aria-label={`Ampliar ${p.label}`} onClick={() => setActive(photos.indexOf(p))}><img src={p.url} alt={p.label} /><span>{p.render ? "Render · " : ""}{p.label}</span></Button>)}</div>
    </div>
    {hero && <p className="dcl-gallery-caption">{hero.render ? "Render oficial · " : ""}{hero.label}{video ? ` · Vídeo: ${video.title}` : ""}</p>}
    {credit}
    <div className="dcl-gallery-filters" aria-label="Filtrar galeria">{categories.map(c => <Button key={c} size="sm" variant={filter === c ? "default" : "outline"} aria-pressed={filter === c} onClick={() => setFilter(c)}>{c}</Button>)}</div>
    <div className="dcl-gallery-rail">{video && <Button variant="outline" className="dcl-video-tile" onClick={() => setActive(-1)}><Film aria-hidden="true" /><span>{video.title}</span></Button>}{photos.filter(p => filter === "Todas" || p.category === filter).map(p => <Button key={p.key} variant="ghost" className="dcl-gallery-tile" aria-label={`Ver ${p.label}`} onClick={() => setActive(photos.indexOf(p))}><img loading="lazy" src={p.url} alt={p.label} /><span>{p.render ? "Render · " : ""}{p.label}</span></Button>)}</div>
    <dialog ref={dialog} className="dcl-gallery-dialog" aria-label={`Galeria do ${name}`} onClose={() => setActive(null)} onCancel={() => setActive(null)} onKeyDown={e => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}>
      <div className="dcl-gallery-toolbar"><span>{active === -1 ? video?.title : photos[active ?? 0]?.label}</span><Button variant="ghost" size="icon" aria-label="Fechar galeria Disney" onClick={() => setActive(null)}><X /></Button></div>
      {active === -1 && video ? <div className="dcl-video-frame"><iframe title={video.title} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=0&playsinline=1`} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div> : active !== null && photos[active] ? <img className="dcl-gallery-full-photo" src={photos[active].url} alt={photos[active].label} /> : null}
      <div className="dcl-gallery-toolbar"><Button variant="outline" size="icon" aria-label="Mídia anterior" onClick={() => move(-1)}><ArrowLeft /></Button><span>{active === -1 ? "Vídeo oficial" : `${(active ?? 0) + 1} / ${photos.length}${photos[active ?? 0]?.render ? " · Render oficial" : ""}`}</span><Button variant="outline" size="icon" aria-label="Próxima mídia" onClick={() => move(1)}><ArrowRight /></Button></div>
      {credit}
    </dialog>
  </div>;
}
