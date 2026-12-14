import type React from "react";
import { useRef, useState } from "react";
import {
  Mountain, Snowflake, Eye, House, CableCar, BedDouble, Clock, Dumbbell, ExternalLink, MapPin, PawPrint, ParkingCircle, Baby, Waves,
  Sparkles, Star, UtensilsCrossed, ConciergeBell, Wifi, Wine, Umbrella, ChevronRight, ChevronLeft, type LucideIcon,
} from "lucide-react";
import { vilaGaleUnit } from "@/lib/vilaGaleResortBrand";
import { VilaGaleGoogleReviews } from "./VilaGaleGoogleReviews";
import { HotelGallery } from "./HotelGallery";
import { HotelQuoteBox } from "./HotelQuoteBox";
import type { HotelAmenityIcon, HotelPageData, HotelQuoteRequest, HotelReview } from "./types";

const AMENITY_ICONS: Record<HotelAmenityIcon, LucideIcon> = {
  restaurant: UtensilsCrossed, "room-service": ConciergeBell, spa: Sparkles, gym: Dumbbell,
  pets: PawPrint, pool: Waves, wifi: Wifi, parking: ParkingCircle, kids: Baby,
  beach: Umbrella, bar: Wine, "all-inclusive": BedDouble, leisure: BedDouble, mountain: Mountain, snow: Snowflake, view: Eye, home: House, "cable-car": CableCar,
};

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={`flex items-center gap-0.5 ${className ?? ""}`} aria-label={`${value} estrelas`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        if (fill <= 0 && i >= Math.ceil(value)) return null;
        return (
          <span key={i} className="relative inline-block h-5 w-5">
            <Star className="absolute inset-0 h-5 w-5 text-muted-foreground/30" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function AmenitiesCarousel({ amenities }: { amenities: HotelPageData["amenities"] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const drag = useRef({ down: false, startX: 0, startScroll: 0, moved: false });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  const scrollByCards = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div className="group/car relative mt-4">
      <ul
        ref={trackRef}
        onScroll={updateArrows}
        onPointerDown={(e) => {
          const el = trackRef.current;
          if (!el) return;
          drag.current = { down: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const el = trackRef.current;
          if (!el || !drag.current.down) return;
          const dx = e.clientX - drag.current.startX;
          if (Math.abs(dx) > 4) drag.current.moved = true;
          el.scrollLeft = drag.current.startScroll - dx;
        }}
        onPointerUp={() => { drag.current.down = false; }}
        onPointerLeave={() => { drag.current.down = false; }}
        className="flex cursor-grab snap-x snap-mandatory gap-3 overflow-x-auto pb-1 select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {amenities.map((a) => {
          const Icon = AMENITY_ICONS[a.icon] ?? Sparkles;
          return (
            <li
              key={a.label}
              className={`flex w-[85%] shrink-0 snap-start gap-3 rounded-xl border border-border bg-card px-4 py-4 text-sm sm:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)] ${a.description ? "items-start" : "items-center"}`}
            >
              <Icon className="h-6 w-6 shrink-0 text-primary" aria-hidden />
              <div>
                <span className={a.description ? "font-semibold" : undefined}>{a.label}</span>
                {a.description && <p className="mt-1 leading-relaxed text-muted-foreground">{a.description}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {canPrev && (
        <button
          type="button"
          onClick={() => scrollByCards(-1)}
          aria-label="Destaques anteriores"
          className="absolute -left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-md transition hover:bg-muted"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {canNext && (
        <button
          type="button"
          onClick={() => scrollByCards(1)}
          aria-label="Próximos destaques"
          className="absolute -right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-md transition hover:bg-muted"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export function ReviewsCarousel({ reviews }: { reviews: HotelReview[] }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  if (!reviews.length) return null;
  const r = reviews[i];
  const go = (d: number) => { setOpen(false); setI((i + d + reviews.length) % reviews.length); };
  return (
    <div className="mt-4 border-t border-border pt-4">
      <div key={i} className="animate-fade-in">
        {r.rating ? <Stars value={r.rating} /> : null}
        <p className={`mt-2 whitespace-pre-line text-sm text-foreground ${open ? "" : "line-clamp-5"}`}>“{r.text}”</p>
        {r.text.length > 220 && (
          <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-xs font-medium text-primary hover:underline">
            {open ? "Ler menos" : "Ler mais"}
          </button>
        )}
        <div className="mt-3 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">{r.author.charAt(0)}</span>
          <div>
            {r.authorUrl ? (
              <a href={r.authorUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold hover:underline">{r.author}</a>
            ) : <p className="text-sm font-semibold">{r.author}</p>}
            {r.relativeTime && <p className="text-xs text-muted-foreground">{r.relativeTime}</p>}
          </div>
        </div>
      </div>
      {reviews.length > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <button type="button" onClick={() => go(-1)} aria-label="Avaliação anterior" className="grid h-8 w-8 place-items-center rounded-full border border-border transition hover:bg-muted">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs tabular-nums text-muted-foreground">{i + 1} de {reviews.length}</span>
          <button type="button" onClick={() => go(1)} aria-label="Próxima avaliação" className="grid h-8 w-8 place-items-center rounded-full border border-border transition hover:bg-muted">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export function HotelDetailsView({
  hotel, onSubmitQuote, previewMode, quoteWhatsappUrl, quoteExtras, children,
}: {
  quoteExtras?: { key: string; label: string; options: string[] }[];
  /** Seções adicionais na coluna principal (ex.: benefícios de neve). */
  children?: React.ReactNode;
  quoteWhatsappUrl?: (req: HotelQuoteRequest) => string | null;
  hotel: HotelPageData;
  onSubmitQuote?: (req: HotelQuoteRequest) => Promise<void>;
  previewMode?: boolean;
}) {
  const g = hotel.google;
  const loc = hotel.location;

  return (
    <article className="space-y-8 text-foreground">
      <div>
        {hotel.stars ? <Stars value={hotel.stars} /> : null}
        <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight md:text-4xl">{hotel.name}</h1>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground md:text-base">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          {[hotel.address, hotel.city, hotel.state].filter(Boolean).join(" · ")}
        </p>
      </div>

      <HotelGallery photos={hotel.photos} hotelName={hotel.name} credit={hotel.galleryCredit} />

      <HotelQuoteBox hotelSlug={hotel.slug} hotelName={hotel.name} onSubmit={onSubmitQuote} previewMode={previewMode} whatsappUrl={quoteWhatsappUrl} extras={quoteExtras} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 flex flex-col gap-8">
          {hotel.description.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{hotel.descriptionTitle || "Por que escolher este hotel?"}</h2>
              <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
                {hotel.description.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </section>
          )}

          {hotel.amenities.length > 0 && (
            <section className="mt-auto border-t border-border pt-8">
              <h2 className="text-xl font-bold">Destaques do hotel</h2>
              <AmenitiesCarousel amenities={hotel.amenities} />
            </section>
          )}

          {children}

          {(hotel.checkIn || hotel.checkOut) && (
            <section className="rounded-2xl bg-primary/5 p-5 md:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Clock className="h-5 w-5 text-primary" aria-hidden /> Horários da estadia
              </h2>
              <div className="mt-4 grid grid-cols-2 divide-x divide-border">
                {[["Check-in", hotel.checkIn], ["Check-out", hotel.checkOut]].map(([label, val]) => (
                  <div key={label} className="flex items-center gap-3 px-2 first:pl-0 sm:px-6">
                    <Clock className="h-6 w-6 shrink-0 text-muted-foreground" aria-hidden />
                    <div>
                      <p className="font-semibold">{label}</p>
                      <p className="text-sm text-muted-foreground">{val || "A confirmar"}</p>
                    </div>
                  </div>
                ))}
              </div>
              {hotel.scheduleNote && <p className="mt-4 text-center text-xs text-muted-foreground">{hotel.scheduleNote}</p>}
            </section>
          )}
        </div>

        <aside className="space-y-6">
          {g && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-bold">
                <span className="grid h-7 w-7 place-items-center rounded-full border border-border text-sm font-bold text-primary">G</span>
                Avaliações do Google
              </h2>
              <div className="mt-4 flex items-center gap-3">
                <span className="text-4xl font-bold tabular-nums">{g.rating.toFixed(1).replace(".", ",")}</span>
                <div className="flex-1">
                  <Stars value={g.rating} />
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {g.totalReviews.toLocaleString("pt-BR")} avaliações{g.illustrative ? " · exemplo ilustrativo" : ""}
                  </p>
                </div>
              </div>
              <a href={g.reviewsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                Ver avaliações <ChevronRight className="h-4 w-4" />
              </a>
              <ReviewsCarousel reviews={g.reviews?.length ? g.reviews.slice(0, 5) : g.featuredReview ? [g.featuredReview] : []} />
              {vilaGaleUnit(hotel.slug) && !previewMode && <VilaGaleGoogleReviews key={hotel.slug} slug={hotel.slug} renderReviews={(reviews) => <ReviewsCarousel reviews={reviews} />} />}
              {g.verifiedAt && <p className="mt-4 text-xs text-muted-foreground">Fonte: {g.source ?? "Google Maps"} · consultado em {g.verifiedAt.split("-").reverse().join("/")}</p>}
            </section>
          )}

          {loc && (
            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <h2 className="flex items-center gap-2 p-5 pb-3 font-bold">
                <MapPin className="h-5 w-5 text-primary" aria-hidden /> Localização
              </h2>
              <div className="relative">
                <iframe
                  title={`Mapa de ${hotel.name}`}
                  src={`https://maps.google.com/maps?q=${loc.lat},${loc.lng}&z=13&output=embed`}
                  loading="lazy"
                  className="h-56 w-full border-0"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <a href={loc.mapsUrl} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-background px-3 py-2 text-sm font-medium text-primary shadow-md">
                  <ExternalLink className="h-4 w-4" /> Abrir no Google Maps
                </a>
              </div>
            </section>
          )}
        </aside>
      </div>
    </article>
  );
}
