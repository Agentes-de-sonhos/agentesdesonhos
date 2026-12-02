import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useParams } from "react-router-dom";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import { INTERNATIONAL_CRUISE_SHIPS } from "@/lib/cruiseShips";
import { isTechnicalPreviewHost } from "@/lib/agencyDomains";
import lunaMiamiPreview from "@/assets/cruise-ships/norwegian-luna-miami-preview.jpg.asset.json";

function LunaPreviewVideo() {
  const [loaded, setLoaded] = useState(false);
  return <section className="csp-preview-video" aria-label="Vídeo oficial do Norwegian Luna">
    <div className="eyebrow">NORWEGIAN CRUISE LINE</div>
    <h2>Conheça o Norwegian Luna</h2>
    <p>First Look at Norwegian Luna | Now Sailing in The Caribbean</p>
    <div className="csp-preview-video-frame">
      {loaded ? <iframe
        src="https://www.youtube-nocookie.com/embed/8twugKELuEY?autoplay=0&controls=1&playsinline=1"
        title="Vídeo oficial NCL: First Look at Norwegian Luna"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      /> :
        <Button variant="outline" onClick={() => setLoaded(true)}><Play aria-hidden="true" />Carregar vídeo oficial</Button>}
    </div>
    <div className="media-credit">Vídeo: NCL · <a href="https://www.youtube.com/watch?v=8twugKELuEY" target="_blank" rel="noopener noreferrer">Assistir no YouTube</a> · <a href="https://www.ncl.com/cruise-ships/norwegian-luna" target="_blank" rel="noopener noreferrer">Página oficial do navio</a></div>
  </section>;
}

/**
 * Review route for international ships on Lovable/local technical hosts only.
 * Uses a synthetic `.preview.local` tenant, so the quote form never submits.
 */
export default function CruiseShipLovablePreview() {
  const { line, ship: slug } = useParams();
  const allowed = isTechnicalPreviewHost(window.location.hostname);
  const ship = INTERNATIONAL_CRUISE_SHIPS.find(s => s.lineSlug === line && s.shipSlug === slug) ?? null;
  useEffect(() => {
    if (!allowed || !ship) return;
    document.title = `Prévia · ${ship.shipName}`;
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex,nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [allowed, ship]);
  if (!allowed || !ship) return <main className="p-8">Página indisponível.</main>;
  return (
    <div className="bg-white">
      <header className="border-b p-4 text-sm text-neutral-700">
        <div className="mx-auto max-w-6xl"><strong className="text-neutral-900">Prévia para revisão · {ship.shipName}</strong> — envio de orçamento desativado nesta prévia.</div>
      </header>
      <CruiseShipPage
        key={`${ship.lineSlug}/${ship.shipSlug}`}
        ship={ship}
        hostname="ncl-luna.preview.local"
        previewAfterHero={line === "ncl" && slug === "norwegian-luna" ? <LunaPreviewVideo /> : undefined}
        previewHero={line === "ncl" && slug === "norwegian-luna" ? {
          src: lunaMiamiPreview.url,
          alt: "Norwegian Luna saindo de Miami, com o navio inteiro visível.",
          credit: <>Foto provisória: <a href="https://commons.wikimedia.org/wiki/File:LunaMiamiApr252006.jpg" target="_blank" rel="noopener noreferrer">Centurion222 / Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Não é foto oficial da NCL.</>,
        } : undefined}
      />
    </div>
  );
}
