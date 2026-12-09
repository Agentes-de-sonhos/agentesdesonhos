import { isMundoMagicPilot, withMundoMagicEditorial } from "@/lib/cruiseShips/mundoMagicEditorial";
import { AGENCY_HOST_PARAM } from "@/lib/agencyContextLink";
import { MUNDO_SITE_NAME } from "@/lib/mundoSeo";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import { DISNEY_PREVIEW_VIDEOS, withDisneyPreviewMedia } from "@/lib/cruiseShips/disneyPreviewMedia";
import { adaptDisneyDraft, canReviewDisney, DISNEY_EDITORIAL, findDisneyDraft, validDisneyPreviewQuote } from "@/lib/cruiseShips/disneyEditorial";
import "@/components/cruise-ship/disneyDraft.css";

export default function DisneyCruiseDraftPreview() {
  const { ship: slug } = useParams();
  const navigate = useNavigate();
  const { search } = useLocation();
  const allowed = canReviewDisney(window.location.hostname);
  const source = findDisneyDraft(slug);
  const [draftAgency, setAgencyName] = useState("Agência em revisão");
  const tenant = new URLSearchParams(search).get(AGENCY_HOST_PARAM) ?? "";
  const magicPilot = allowed && isMundoMagicPilot(tenant, source?.lineSlug, source?.shipSlug);
  const agencyName = magicPilot ? MUNDO_SITE_NAME : draftAgency;
  const ship = useMemo(() => {
    if (!source) return null;
    const base = withDisneyPreviewMedia(adaptDisneyDraft(source, agencyName), magicPilot);
    return magicPilot ? withMundoMagicEditorial(base, agencyName) : base;
  }, [source, agencyName, magicPilot]);
  useEffect(() => {
    if (!allowed || !source) return;
    const previous = document.title;
    document.title = `Prévia · ${source.shipName}`;
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex,nofollow"; document.head.appendChild(meta);
    window.scrollTo(0, 0);
    return () => { meta.remove(); document.title = previous; };
  }, [allowed, source]);
  if (!allowed || !source || !ship) return <main className="p-8 text-foreground">Página indisponível.</main>;
  return <div className="dcl-draft">
    <header className="dcl-draft-header"><div>
      <div><strong>{magicPilot ? "Disney Magic · prévia de O Mundo em Cores" : "Disney Cruise Line · revisão privada"}</strong><p className="text-xs text-muted-foreground mt-1">Sem publicação, gravação ou envio de pedidos.</p></div>
      <label>Navio<select aria-label="Navio" value={slug} onChange={e => navigate(`/cruzeiros/disney-cruise-line/${e.target.value}`)}>{DISNEY_EDITORIAL.ships.map(s => <option key={s.shipSlug} value={s.shipSlug}>{s.shipName}{s.shipStatus === "estreia_anunciada" ? " · estreia anunciada" : ""}</option>)}</select></label>
      <label>Agência na apresentação<Input aria-label="Agência na apresentação" value={agencyName} readOnly={magicPilot} maxLength={100} onChange={e => setAgencyName(e.target.value)} /></label>
    </div></header>
    <CruiseShipPage key={source.shipSlug} ship={ship} hostname={`${source.shipSlug}.preview.local`} previewVideo={DISNEY_PREVIEW_VIDEOS[source.shipSlug]} draftPreview={{
      mundoMagicEditorial: magicPilot,
      routeOptions: [],
      validForm: validDisneyPreviewQuote,
    }} />
    <footer className="dcl-draft-footer">{agencyName || "Agência em revisão"} · Disney Cruise Line · Conteúdo editorial de 04/12/2026</footer>
  </div>;
}
