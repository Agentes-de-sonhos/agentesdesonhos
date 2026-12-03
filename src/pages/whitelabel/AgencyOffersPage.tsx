import { useOfferCardScroll } from "@/components/offers/useOfferScroll";
import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AgencyBrandSpinner } from "@/components/whitelabel/AgencyBrandSpinner";
import { OfferPhotoCredit, PHOTO_CREDIT_OVERLAY_CLASS, PHOTO_CREDIT_HOME_CLASS } from "@/components/offers/OfferPhotoGallery";
import { isImmHostname } from "@/lib/agencyDomains";
import { hasReplicatedOffersHome } from "@/lib/offerReplicaPresentation";
import { offerDestinationPhotos } from "@/lib/offerDestinationPhotos";
import { OfferPublicPrice } from "@/components/offers/OfferPublicPrice";
import { SEO } from "@/components/seo/SEO";
import { currentImmSample } from "@/lib/immOfferPreview";
import { agencyContextHref } from "@/lib/agencyContextLink";
import { Plane, Hotel, Car, Bus, Ticket, ShieldCheck, Ship, Train, Route, Package, type LucideIcon } from "lucide-react";
import {
  filterPublicOffers,
  offerInChannel,
  formatOfferPeriod,
  formatOfferDeparture,
  publicOfferSchedule,
  isProvenPromotion,
  monthLabel,
  offerFilterOptions,
  type OfferIncludedService,
  type PublicOffer,
} from "@/lib/offers";

// Aceita tanto os rótulos em português gerados pelo orçamento ("Aéreo", "Hospedagem", ...)
// quanto chaves em inglês usadas em ofertas manuais/IA.
const SERVICE_ICON: Record<string, LucideIcon> = {
  aereo: Plane,
  flight: Plane,
  hospedagem: Hotel,
  hotel: Hotel,
  carro: Car,
  locacao: Car,
  car_rental: Car,
  transfer: Bus,
  translado: Bus,
  ingressos: Ticket,
  ingresso: Ticket,
  attraction: Ticket,
  passeio: Ticket,
  passeios: Ticket,
  seguro: ShieldCheck,
  insurance: ShieldCheck,
  cruzeiro: Ship,
  cruise: Ship,
  trem: Train,
  train: Train,
  rail_transport: Train,
  circuito: Route,
  circuit: Route,
};

const SERVICE_LABEL: Record<string, string> = {
  aereo: "Aéreo",
  flight: "Aéreo",
  hospedagem: "Hospedagem",
  hotel: "Hospedagem",
  carro: "Locação de carro",
  locacao: "Locação de carro",
  car_rental: "Locação de carro",
  transfer: "Transfer",
  translado: "Transfer",
  ingressos: "Ingressos e passeios",
  ingresso: "Ingressos e passeios",
  attraction: "Ingressos e passeios",
  passeio: "Ingressos e passeios",
  passeios: "Ingressos e passeios",
  seguro: "Seguro viagem",
  insurance: "Seguro viagem",
  cruzeiro: "Cruzeiro",
  cruise: "Cruzeiro",
  trem: "Trem",
  train: "Trem",
  rail_transport: "Trem",
  circuito: "Circuito",
  circuit: "Circuito",
  other: "Serviço incluso",
  outros: "Serviço incluso",
};

function serviceKey(type: string | null | undefined): string {
  return (type ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

export function serviceIcon(type: string): LucideIcon {
  return SERVICE_ICON[serviceKey(type)] ?? Package;
}

export function serviceLabel(type: string): string {
  return SERVICE_LABEL[serviceKey(type)] ?? (type?.trim() || "Serviço incluso");
}

function serviceTooltip(svc: OfferIncludedService): string {
  const label = serviceLabel(svc.type);
  const extra = svc.detail || svc.name;
  return extra ? `${label}: ${extra}` : label;
}


const VitrinePublica = lazy(() => import("@/pages/VitrinePublica"));

const ALL = "__all";

export function usePublicOffers(hostname: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ["public-offers", hostname],
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_public_offers", { p_hostname: hostname });
      if (error) return [] as PublicOffer[];
      const offers = (Array.isArray(data) ? data : []) as PublicOffer[];
      const sample = currentImmSample(hostname);
      return offers.length === 0 && sample ? [sample] : offers;
    },
  });
}

export function OfferCard({ offer, href, creditOnPhoto = false, subtleCoverCredit = false, fixedDeparture = false, largeServiceIcons = false, hidePackageBadge = false }: { offer: PublicOffer; href: string; creditOnPhoto?: boolean; subtleCoverCredit?: boolean; fixedDeparture?: boolean; largeServiceIcons?: boolean; hidePackageBadge?: boolean }) {
  const cardScroll = useOfferCardScroll(href);
  const period = publicOfferSchedule(offer.description).label ??
    (fixedDeparture ? formatOfferDeparture : formatOfferPeriod)(offer.travel_start, offer.travel_end);
  const photos = offerDestinationPhotos(offer.destination_photos);
  const coverUrl = offer.cover_url || photos[0]?.url;
  const coverPhoto = photos.find(photo => photo.url === coverUrl);
  return (
    <article className="relative flex min-w-0 flex-col">
    <Link
      to={href}
      {...cardScroll}
      className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {coverUrl && (
          <img src={coverUrl} alt={coverPhoto?.alt || offer.title || ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        )}
        {offer.category && !(hidePackageBadge && /^pacotes?$/i.test(offer.category.trim())) && <Badge className="absolute left-3 top-3">{offer.category}</Badge>}
        {isProvenPromotion(offer) && <Badge variant="secondary" className="absolute right-3 top-3">Promoção</Badge>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{offer.destination}</p>
        <h3 className="text-base font-semibold leading-snug text-foreground">{offer.title}</h3>
        {period && <p className="text-sm text-muted-foreground">{period}{offer.nights ? ` · ${offer.nights} noites` : ""}</p>}
        {(offer.included_services?.length ?? 0) > 0 && (
          <TooltipProvider delayDuration={150}>
            <div className="flex flex-wrap items-center gap-1.5 pt-1" aria-label="Serviços inclusos">
              {offer.included_services?.map((svc, i) => {
                const Icon = serviceIcon(svc.type);
                return (
                  <Tooltip key={`${svc.type}-${i}`}>
                    <TooltipTrigger asChild>
                      <span
                        className={`flex items-center justify-center rounded-full border border-border/60 bg-muted/60 text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:text-primary ${largeServiceIcons ? "size-8 shrink-0" : "size-7"}`}
                        onClick={(e) => e.preventDefault()}
                      >
                        <Icon className={largeServiceIcons ? "size-[21px]" : "size-3.5"} aria-hidden />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[220px] text-xs">
                      {serviceTooltip(svc)}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </TooltipProvider>
        )}
        <div className="mt-auto pt-3">
          <OfferPublicPrice offer={offer} cashDiscount={creditOnPhoto} />
        </div>
      </div>
    </Link>
    {coverPhoto && (creditOnPhoto ? (
      <div className="pointer-events-none absolute inset-x-px top-px flex aspect-[4/3] items-end p-2" data-testid="offer-card-credit-overlay">
        <OfferPhotoCredit photo={coverPhoto} className={subtleCoverCredit ? PHOTO_CREDIT_HOME_CLASS : PHOTO_CREDIT_OVERLAY_CLASS} />
      </div>
    ) : <OfferPhotoCredit photo={coverPhoto} className="block px-1 pt-1.5 text-xs text-muted-foreground" />)}
    </article>
  );
}

/**
 * /ofertas: ofertas estruturadas em primeiro plano; a Vitrine atual segue
 * disponível de forma secundária. Sem ofertas ativas, a página fica idêntica
 * à anterior (agências fora do piloto não mudam nada).
 */
export default function AgencyOffersPage({ info, basePath = "" }: { info: AgencyDomainInfo; basePath?: string }) {
  const { data: allOffers = [], isLoading } = usePublicOffers(info.hostname);
  const offers = useMemo(() => allOffers.filter((o) => offerInChannel(o, "ofertas")), [allOffers]);
  const [category, setCategory] = useState(ALL);
  const [destination, setDestination] = useState(ALL);
  const [month, setMonth] = useState(ALL);
  const options = useMemo(() => offerFilterOptions(offers), [offers]);
  const visible = useMemo(
    () =>
      filterPublicOffers(offers, {
        category: category === ALL ? null : category,
        destination: destination === ALL ? null : destination,
        month: month === ALL ? null : month,
      }),
    [offers, category, destination, month],
  );

  const legacy = (secondary = false) => (
    <Suspense fallback={null}>
      <VitrinePublica
        slugOverride={info.public_slug || info.agency_slug}
        tenantFallback={{ agencyName: info.agency_name, logoUrl: info.logo_url, phone: info.phone }}
        secondary={secondary}
      />
    </Suspense>
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center"><AgencyBrandSpinner size="lg" /></div>
    );
  }
  if (offers.length === 0) return legacy();

  const useImmStyle = isImmHostname(info.hostname) || hasReplicatedOffersHome(info.hostname);
  const agencyName = info.agency_name || "nossa equipe";

  return (
    <>
      {/* Canonical próprio do domínio da agência (sem basePath interno). */}
      {basePath === "" && (
        <SEO
          exactTitle
          title={`Ofertas de viagem | ${info.agency_name || "Ofertas"}`}
          description={`Oportunidades de viagem selecionadas por ${agencyName}, com destinos, períodos e condições atualizados.`}
          canonical={`https://${info.hostname}/ofertas`}
        />
      )}
      <section className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">Ofertas</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Oportunidades de viagem selecionadas pela nossa equipe.</p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <FilterSelect label="Categoria" value={category} onChange={setCategory} items={options.categories.map((c) => [c, c])} />
          <FilterSelect label="Destino" value={destination} onChange={setDestination} items={options.destinations.map((d) => [d, d])} />
          <FilterSelect label="Mês da viagem" value={month} onChange={setMonth} items={options.months.map((m) => [m, monthLabel(m)])} />
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">Nenhuma oferta com esses filtros.</p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((o) => <OfferCard key={o.slug} offer={o} creditOnPhoto={useImmStyle} fixedDeparture={useImmStyle} href={agencyContextHref(`${basePath}/ofertas/${o.slug}`)} />)}
          </div>
        )}
      </section>
      {legacy(true)}
    </>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: [string, string][];
}) {
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos</SelectItem>
          {items.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
