import { isMundoMagicPilot, withMundoMagicEditorial } from "@/lib/cruiseShips/mundoMagicEditorial";
import { withLunaPreviewMedia } from "@/lib/cruiseShips/norwegianLunaPreviewMedia";
import { canShowAgencyLuna, isLunaShip } from "@/lib/cruiseShips/lunaAgencyRelease";
import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import { findCruiseShip } from "@/lib/cruiseShips";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { canShowBagagemDisney } from "@/lib/cruiseShips/disneyAgencyRelease";
import { adaptDisneyDraft, findDisneyDraft } from "@/lib/cruiseShips/disneyEditorial";
import { DISNEY_PREVIEW_VIDEOS, withDisneyPreviewMedia } from "@/lib/cruiseShips/disneyPreviewMedia";

/** /cruzeiros/:line/:ship inside the agency's own site chrome; the tenant comes from the domain. */
export default function CruiseShipRoutePage({ info }: { info: AgencyDomainInfo }) {
  const { line, ship: shipSlug } = useParams();
  const isLuna = isLunaShip(line, shipSlug);
  const disney = canShowBagagemDisney(info.hostname, line, shipSlug) ? findDisneyDraft(shipSlug) : null;
  const ship = disney ? withDisneyPreviewMedia(adaptDisneyDraft(disney, info.agency_name ?? "Bagagem na Mão"), true)
    : isLuna && !canShowAgencyLuna(info.hostname) ? null : findCruiseShip(line, shipSlug);
  const magicPilot = isMundoMagicPilot(info.hostname, line, shipSlug);
  useEffect(() => {
    if (ship) document.title = `${ship.shipName} · ${info.agency_name ?? "Cruzeiros"}`;
    window.scrollTo(0, 0);
  }, [ship, info.agency_name]);
  if (!ship) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-xl font-semibold text-foreground">Página indisponível</h1>
          <p className="text-sm text-muted-foreground">Este navio não está disponível no site.</p>
        </div>
      </div>
    );
  }
  return <CruiseShipPage key={`${ship.lineSlug}/${ship.shipSlug}`} ship={isLuna ? withLunaPreviewMedia(ship) : magicPilot ? withMundoMagicEditorial(ship, info.agency_name ?? "O Mundo em Cores") : ship} hostname={info.hostname} previewVideo={disney ? DISNEY_PREVIEW_VIDEOS[ship.shipSlug] : isLuna ? { id: "8twugKELuEY", title: "Vídeo oficial NCL: First Look at Norwegian Luna" } : undefined} previewRouteStyle={isLuna ? { waterColor: "#DDEFF9", compactSummaries: true } : undefined} />;
}
