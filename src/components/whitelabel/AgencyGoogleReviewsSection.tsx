import { useEffect, useRef, useState } from "react";
import { ExternalLink, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

import { Skeleton } from "@/components/ui/skeleton";
import { useAgencyGoogleReviews } from "@/hooks/useAgencyGoogleReviews";
import { googleReviewsFallbackUrl, resolveGoogleReviewsConfig, type GoogleReview } from "@/lib/agencyGoogleReviews";
import { getPersonInitials } from "@/components/shared/ClientAvatar";
import { AGENCY_SECTION_SUBTITLE_CLASS, AGENCY_SECTION_TITLE_CLASS } from "@/lib/agencySiteTypography";

export function ratingLabel(rating: number): string {
  if (rating >= 4.5) return "Excelente";
  if (rating >= 4) return "Muito bom";
  if (rating >= 3) return "Bom";
  return "Avaliações";
}

/** Logotipo "G" oficial do Google (cores da marca Google, não do tenant). */
function GoogleG({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Google">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
    </svg>
  );
}

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  const rounded = Math.round(value);
  return (
    <span role="img" aria-label={`${value.toLocaleString("pt-BR")} de 5 estrelas`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`${className} ${i <= rounded ? "fill-[var(--brand-primary)] text-[var(--brand-primary)]" : "text-muted-foreground/40"}`}
        />
      ))}
    </span>
  );
}

function ReviewCard({ review, fullComment = false }: { review: GoogleReview; fullComment?: boolean }) {
  const published = review.publishTime ? new Date(review.publishTime) : null;
  const dateLabel = fullComment && published && !Number.isNaN(published.valueOf())
    ? published.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : review.relativeTime;
  const author = review.authorUrl ? (
    <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground hover:underline">
      {review.authorName}
    </a>
  ) : (
    <span className="font-semibold text-foreground">{review.authorName}</span>
  );
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border/60 bg-background p-6 shadow-sm">
      <div className="flex items-center gap-3">
        {review.photoUrl ? (
          <img src={review.photoUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand-primary)]/10 text-sm font-semibold text-[var(--brand-primary)]">
            {getPersonInitials(review.authorName)}
          </span>
        )}
        <div className="min-w-0 flex-1 text-sm">
          {author}
          {dateLabel && <p className="text-xs text-muted-foreground">{dateLabel}</p>}
        </div>
        {review.rating != null && <GoogleG className="h-5 w-5 shrink-0" />}
      </div>
      {review.rating != null && <div className="mt-4"><Stars value={review.rating} /></div>}
      {review.text && (
        <p className={`mt-3 flex-1 whitespace-pre-line [overflow-wrap:anywhere] text-[15px] leading-relaxed text-foreground ${fullComment ? "" : "line-clamp-[8]"}`}>{review.text}</p>
      )}
      {review.googleMapsUri && (
        <a
          href={review.googleMapsUri}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1 self-start text-xs font-medium text-muted-foreground hover:text-[var(--brand-primary)] hover:underline"
        >
          Ver avaliação no Google Maps <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export function AgencyGoogleReviewsSection({
  hostname,
  container,
  copy,
  compactSpacing = false,
  illustrative = false,
  innovati = false,
}: {
  hostname: string;
  container: string;
  copy?: { kicker?: string; title?: string; subtitle?: string };
  /** Reduz o vão superior da seção e o afastamento da atribuição do Google. */
  compactSpacing?: boolean;
  illustrative?: boolean;
  innovati?: boolean;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setNear(true); }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const live = useAgencyGoogleReviews(hostname, near && !illustrative);
  const data = illustrative ? {
    rating: null, total: null, url: null, attributions: [],
    reviews: ["Uma viagem pensada para o nosso ritmo, com escolhas claras e atenção aos detalhes do planejamento.", "Gostamos de comparar as possibilidades de destinos e hospedagens antes de escolher o roteiro.", "Informações claras ajudam a organizar cada etapa e imaginar a próxima viagem."].map((text, index) => ({
      authorName: `Viajante de exemplo ${index + 1}`, authorUrl: null, photoUrl: null, rating: null,
      text, relativeTime: "Avaliação ilustrativa — exemplo de apresentação", publishTime: null,
      googleMapsUri: null, flagContentUri: null,
    })),
  } : live.data;
  const isError = !illustrative && live.isError;
  const fallback = illustrative ? null : googleReviewsFallbackUrl(hostname);
  const googleUrl = data?.url ?? fallback;
  const config = resolveGoogleReviewsConfig(hostname);
  const linkOnly = !illustrative && !!config?.profileUrl && !config.placeId;

  // Sem dados ou com erro: bloco compacto, sem buraco na página.
  if (isError || (data && data.reviews.length === 0)) {
    if (!googleUrl) return null;
    return (
      <section ref={ref} id="avaliacoes" aria-label="Avaliações no Google" className="scroll-mt-32 bg-background md:scroll-mt-36">
        <div className={`${container} flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground`}>
          <p>{isError ? "As avaliações do Google estão indisponíveis no momento." : "Veja o que nossos clientes dizem no Google."}</p>
          <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[var(--brand-primary)] hover:underline">
            Ver todas as avaliações no Google <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} id="avaliacoes" aria-labelledby="avaliacoes-title" className="wl-soft-gradient scroll-mt-32 bg-[hsl(var(--wl-sand))] md:scroll-mt-36">
      <div className={`${container} ${compactSpacing ? "pt-8 pb-10 md:pt-10 md:pb-14" : "py-10 md:py-14"}`}>
        <div className="w-full min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)] wl-kicker">{copy?.kicker ?? "Avaliações no Google"}</p>
          <div className="mt-3 flex w-full min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <h2
              id="avaliacoes-title"
              className={`min-w-0 flex-1 ${AGENCY_SECTION_TITLE_CLASS} lg:text-[clamp(1.75rem,2.45vw,2.5rem)]`}
            >
              {copy?.title ?? "O que dizem nossos viajantes"}
            </h2>
          {data && data.rating != null && (
            <div data-testid="google-rating-summary" className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 self-start rounded-2xl border border-border/60 bg-background px-5 py-4 shadow-sm lg:self-center">
              <span className="text-lg font-extrabold uppercase tracking-wide text-foreground">{ratingLabel(data.rating)}</span>
              <Stars value={data.rating} className="h-5 w-5" />
              <span className="text-sm text-muted-foreground">
                <strong className="text-foreground">{data.rating.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</strong>
                {data.total != null && <> · Com base em <strong className="text-foreground">{data.total.toLocaleString("pt-BR")} avaliações</strong></>}
              </span>
              <GoogleG className="h-6 w-6" />
            </div>
          )}
          </div>
          {copy?.subtitle && <p className={AGENCY_SECTION_SUBTITLE_CLASS}>{copy.subtitle}</p>}
        </div>

        {linkOnly && googleUrl ? (
          <Button asChild variant="outline" size="lg" className="mt-6 w-full sm:w-auto">
            <a href={googleUrl} target="_blank" rel="noopener noreferrer">
              <GoogleG className="mr-2 h-5 w-5" />
              Ver todas as avaliações no Google <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        ) : data ? (
          <Carousel
            opts={{ align: "start", slidesToScroll: 1, containScroll: "trimSnaps" }}
            className="mt-6 md:mt-8"
            aria-label="Galeria de avaliações"
          >
            <CarouselContent className="-ml-5">
              {data.reviews.map((r, i) => (
                <CarouselItem key={`${r.publishTime ?? i}-${i}`} className="pl-5 basis-full sm:basis-1/2 lg:basis-1/3">
                  <ReviewCard review={r} fullComment={innovati} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <div className="mt-5 flex flex-col items-stretch gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center md:gap-5">
                {googleUrl && (
                  <Button asChild variant="outline" size="lg" className="w-full md:w-auto">
                    <a href={googleUrl} target="_blank" rel="noopener noreferrer">
                      Ver todas as avaliações no Google <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {illustrative ? (
                  <p className="text-sm text-muted-foreground">Avaliação ilustrativa — exemplo de apresentação. Textos fictícios, sem nota ou integração com o Google.</p>
                ) : (
                  <div className="flex flex-col gap-0.5 text-muted-foreground">
                    <p translate="no" className="font-sans text-[13px] font-normal text-foreground" data-testid="google-maps-attribution">Google Maps</p>
                    {data.attributions.length > 0 && (
                      <p className="font-sans text-[12px]">
                        Dados também fornecidos por:{" "}
                        {data.attributions.map((a, i) => (
                          <span key={`${a.provider}-${i}`}>
                            {i > 0 && ", "}
                            {a.providerUri ? (
                              <a href={a.providerUri} target="_blank" rel="noopener noreferrer" className="hover:underline">{a.provider}</a>
                            ) : a.provider}
                          </span>
                        ))}
                      </p>
                    )}
                    <p className="font-sans text-[12px]">{"newest" in data && data.newest ? "Avaliações mais recentes do Google Maps." : "Avaliações exibidas na ordem de relevância definida pelo Google Maps."}</p>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-center gap-3 md:justify-end">
                <CarouselPrevious className={`static h-11 w-11 translate-y-0 ${innovati ? "border-[#254F87]/30 text-[#254F87] hover:text-[#254F87]" : ""}`} />
                <CarouselNext className={`static h-11 w-11 translate-y-0 ${innovati ? "border-[#254F87]/30 text-[#254F87] hover:text-[#254F87]" : ""}`} />
              </div>
            </div>
          </Carousel>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Carregando avaliações">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-52 rounded-2xl" />)}
          </div>
        )}
      </div>
    </section>
  );
}
