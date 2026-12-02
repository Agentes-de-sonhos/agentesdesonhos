import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import { INTERNATIONAL_CRUISE_SHIPS } from "@/lib/cruiseShips";
import { isTechnicalPreviewHost } from "@/lib/agencyDomains";
import lunaMiamiPreview from "@/assets/cruise-ships/norwegian-luna-miami-preview.jpg.asset.json";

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
        previewHero={line === "ncl" && slug === "norwegian-luna" ? {
          src: lunaMiamiPreview.url,
          alt: "Norwegian Luna saindo de Miami, com o navio inteiro visível.",
          credit: <>Foto provisória: <a href="https://commons.wikimedia.org/wiki/File:LunaMiamiApr252006.jpg" target="_blank" rel="noopener noreferrer">Centurion222 / Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Não é foto oficial da NCL.</>,
        } : undefined}
      />
    </div>
  );
}
