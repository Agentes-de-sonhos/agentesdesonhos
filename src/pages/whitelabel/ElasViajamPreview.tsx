import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CircuitTourView } from "./CircuitTourPage";
import { ELAS_VIAJAM_2027 } from "@/lib/circuits/elasViajam2027";
import { GRUPO_JAPAO_2027 } from "@/lib/circuits/grupoJapao2027";
import { ORLANDO_MAGICA_GROUPS } from "@/lib/circuits/orlandoMagica";

const TOURS = [...ELAS_VIAJAM_2027, GRUPO_JAPAO_2027, ...ORLANDO_MAGICA_GROUPS];
import { isTechnicalPreviewHost, type AgencyDomainInfo } from "@/lib/agencyDomains";

const info: AgencyDomainInfo = {
  hostname: "elas-viajam.preview.local", agency_name: "agência", user_id: "", agency_slug: "elas-viajam-preview",
  is_primary: false, owner_name: null, logo_url: null, cover_image_url: null, primary_color: null,
  phone: null, city: null, state: null, bio: null, public_slug: null, cnpj: null,
};
export default function ElasViajamPreview() {
  const { slug } = useParams();
  const allowed = isTechnicalPreviewHost(window.location.hostname);
  const tour = TOURS.find(r => r.slug === slug);
  useEffect(() => {
    const meta = document.createElement("meta"); meta.name = "robots"; meta.content = "noindex,nofollow";
    document.head.appendChild(meta); return () => meta.remove();
  }, []);
  if (!allowed) return <main className="p-8">Página indisponível.</main>;
  return <div className="bg-background text-foreground"><header className="border-b border-border p-4"><p className="text-sm text-muted-foreground">Roteiros em grupo · Revisão · Nenhum pedido será enviado</p><nav aria-label="Roteiros em grupo" className="mt-3 flex flex-wrap gap-2">{TOURS.map(r => <Button asChild key={r.slug} variant={tour?.slug === r.slug ? "default" : "outline"} size="sm"><a href={`/preview/roteiros/elas-viajam/${r.slug}`}>{r.title}</a></Button>)}</nav></header>{tour ? <CircuitTourView key={tour.slug} info={info} circuit={tour} /> : <main className="p-8"><h1 className="text-3xl font-semibold">Elas Viajam 2027</h1></main>}</div>;
}