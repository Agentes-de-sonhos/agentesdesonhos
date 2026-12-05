import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import { DisneyDraftRoutes } from "@/components/cruise-ship/DisneyDraftRoutes";
import { DisneyDraftGallery } from "@/components/cruise-ship/DisneyDraftGallery";
import { withDisneyPreviewMedia } from "@/lib/cruiseShips/disneyPreviewMedia";
import { adaptDisneyDraft, canReviewDisney, DISNEY_EDITORIAL, findDisneyDraft, validDisneyPreviewQuote } from "@/lib/cruiseShips/disneyEditorial";
import "@/components/cruise-ship/disneyDraft.css";

export default function DisneyCruiseDraftPreview() {
  const { ship: slug } = useParams();
  const navigate = useNavigate();
  const allowed = canReviewDisney(window.location.hostname);
  const source = findDisneyDraft(slug);
  const [agencyName, setAgencyName] = useState("Agência em revisão");
  const ship = useMemo(() => source ? withDisneyPreviewMedia(adaptDisneyDraft(source, agencyName)) : null, [source, agencyName]);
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
      <div><strong>Disney Cruise Line · revisão privada</strong><p className="text-xs text-muted-foreground mt-1">Sem publicação, gravação ou envio de pedidos.</p></div>
      <label>Navio<select aria-label="Navio" value={slug} onChange={e => navigate(`/cruzeiros/disney-cruise-line/${e.target.value}`)}>{DISNEY_EDITORIAL.ships.map(s => <option key={s.shipSlug} value={s.shipSlug}>{s.shipName}{s.shipStatus === "estreia_anunciada" ? " · estreia anunciada" : ""}</option>)}</select></label>
      <label>Agência na apresentação<Input aria-label="Agência na apresentação" value={agencyName} maxLength={100} onChange={e => setAgencyName(e.target.value)} /></label>
    </div></header>
    <CruiseShipPage key={source.shipSlug} ship={ship} hostname={`${source.shipSlug}.preview.local`} draftPreview={{
      gallery: <DisneyDraftGallery slug={source.shipSlug} name={source.shipName} />,
      routes: select => <DisneyDraftRoutes ship={source} select={select} />,
      routeOptions: source.routes.examples.map(e => ({ id: `example:${e.date}:${e.label}`, label: `${e.label} · ${e.date.split("-").reverse().join("/")} · ${e.nights} noites · a confirmar` })),
      validForm: validDisneyPreviewQuote,
    }} />
    <footer className="dcl-draft-footer">{agencyName || "Agência em revisão"} · Disney Cruise Line · Conteúdo editorial de 04/12/2026</footer>
  </div>;
}
