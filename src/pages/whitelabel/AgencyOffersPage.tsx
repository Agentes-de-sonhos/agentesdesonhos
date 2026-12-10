import { useOfferCardScroll } from "@/components/offers/useOfferScroll";
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AgencyBrandSpinner } from "@/components/whitelabel/AgencyBrandSpinner";
import { isCommonsPhoto, OfferPhotoCreditsDialog, OfferPhotoCredit, PHOTO_CREDIT_OVERLAY_CLASS, PHOTO_CREDIT_HOME_CLASS } from "@/components/offers/OfferPhotoGallery";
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
  publicOfferCoverBadge,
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

// The duration belongs to the headline block, never to the departure dates.
export function offerCardHeadline(rawTitle: string | null, nights: number | null) {
  const fullTitle = rawTitle?.trim() ?? "";
  const suffix = fullTitle.match(/(?:\s*[·•|–—-]\s*|\s+)\(?(\d+)\s+noites?\)?$/i);
  const count = nights && nights > 0 ? nights : Number(suffix?.[1] ?? 0);
  return {
    title: (suffix && fullTitle.slice(0, suffix.index).trim()) || fullTitle,
    duration: count > 0 ? `${count} ${count === 1 ? "noite" : "noites"}` : "",
  };
}

export function splitOfferCardHeadline(title: string, width: number, measure: (text: string) => number): [string, string] {
  if (width <= 0 || measure(title) <= width) return [title, ""];
  const words = title.split(/\s+/);
  let split = 1;
  while (split < words.length && measure(words.slice(0, split + 1).join(" ")) <= width) split++;
  return [words.slice(0, split).join(" "), words.slice(split).join(" ")];
}

function OfferCardHeadline({ title, nights }: { title: string | null; nights: number | null }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const measuring = useRef<HTMLSpanElement>(null);
  const headline = offerCardHeadline(title, nights);
  const [first, setFirst] = useState(headline.title);
  const [second, setSecond] = useState("");
  useLayoutEffect(() => {
    const box = heading.current;
    const probe = measuring.current;
    if (!box || !probe) return;
    const measure = () => {
      const [lineOne, lineTwo] = splitOfferCardHeadline(headline.title, box.clientWidth, (value) => {
        probe.textContent = value;
        return probe.getBoundingClientRect().width;
      });
      setFirst(lineOne);
      setSecond(lineTwo);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(box);
    let active = true;
    document.fonts?.ready.then(() => { if (active) measure(); });
    return () => { active = false; observer?.disconnect(); };
  }, [headline.title, headline.duration]);
  return (
    <h3 ref={heading} aria-label={[headline.title, headline.duration].filter(Boolean).join(", ")} title={headline.title} className="relative min-w-0 text-[1.0625rem] font-bold leading-tight text-foreground sm:text-lg">
      <span aria-hidden className="block truncate">{first}</span>
      {(second || headline.duration) && <span aria-hidden className="flex min-w-0 items-baseline gap-1.5">
        {second && <span className="min-w-0 truncate">{second}</span>}
        {headline.duration && <span className="shrink-0 whitespace-nowrap text-sm font-medium text-muted-foreground">{second ? "· " : ""}{headline.duration}</span>}
      </span>}
      <span ref={measuring} aria-hidden className="invisible pointer-events-none absolute left-0 top-0 w-max whitespace-nowrap" />
    </h3>
  );
}

export function OfferCard({ offer, href, creditOnPhoto = false, subtleCoverCredit = false, fixedDeparture = false, largeServiceIcons = false }: { offer: PublicOffer; href: string; creditOnPhoto?: boolean; subtleCoverCredit?: boolean; fixedDeparture?: boolean; largeServiceIcons?: boolean }) {
  const cardScroll = useOfferCardScroll(href);
  const period = publicOfferSchedule(offer.description).label ??
    (fixedDeparture ? formatOfferDeparture : formatOfferPeriod)(offer.travel_start, offer.travel_end);
  const photos = offerDestinationPhotos(offer.destination_photos);
  const coverUrl = offer.cover_url || photos[0]?.url;
  const coverPhoto = photos.find(photo => photo.url === coverUrl);
  const categoryBadge = publicOfferCoverBadge(offer);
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
        {categoryBadge && <Badge className="absolute left-3 top-3">{categoryBadge}</Badge>}
        {isProvenPromotion(offer) && <Badge variant="secondary" className="absolute right-3 top-3">Promoção</Badge>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{offer.destination}</p>
        <OfferCardHeadline title={offer.title ?? null} nights={offer.nights ?? null} />
        {period && <p className="text-sm text-muted-foreground">{period}</p>}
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
    {coverPhoto && isCommonsPhoto(coverPhoto) && <OfferPhotoCreditsDialog photos={photos.filter(isCommonsPhoto)} />}
    {coverPhoto && !isCommonsPhoto(coverPhoto) && (creditOnPhoto ? (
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
  const [search, setSearch] = useSearchParams();
  const category = search.get("categoria") || ALL;
  const destination = search.get("destino") || ALL;
  const month = search.get("mes") || ALL;

  function changeFilter(key: "categoria" | "destino" | "mes", value: string) {
    const next = new URLSearchParams(search);
    if (value === ALL) next.delete(key);
    else next.set(key, value);
    setSearch(next, { preventScrollReset: true });
  }

  const { options, visible } = useMemo(() => {
    const filters = {
      category: category === ALL ? null : category,
      destination: destination === ALL ? null : destination,
      month: month === ALL ? null : month,
    };
    return {
      options: offerFilterOptions(offers, filters),
      visible: filterPublicOffers(offers, filters),
    };
  }, [offers, category, destination, month]);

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
          <FilterSelect label="Categoria" value={category} onChange={value => changeFilter("categoria", value)} items={options.categories.map((c) => [c, c])} />
          <FilterSelect label="Destino" value={destination} onChange={value => changeFilter("destino", value)} items={options.destinations.map((d) => [d, d])} />
          <FilterSelect label="Mês da viagem" value={month} onChange={value => changeFilter("mes", value)} items={options.months.map((m) => [m, monthLabel(m)])} />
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
