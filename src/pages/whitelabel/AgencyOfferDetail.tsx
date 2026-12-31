import { isJeOfficialHost } from "@/lib/jeViagensReview";
import { isMundoSeoHost, MUNDO_ORIGIN, MUNDO_SITE_NAME } from "@/lib/mundoSeo";
import "./agencyOfferRequestDialog.css";
import { useOfferDetailScroll } from "@/components/offers/useOfferScroll";
import { WhatsappGroupInvite } from "@/components/whitelabel/WhatsappGroupInvite";
import { AddToTripButton, ClientAccountInvite, useTripCartFirst } from "@/components/whitelabel/TripCart";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { agencyDisplayName, type AgencyDomainInfo } from "@/lib/agencyDomains";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AgencyBrandSpinner } from "@/components/whitelabel/AgencyBrandSpinner";
import { isImmHostname } from "@/lib/agencyDomains";
import { hasReplicatedOffersHome } from "@/lib/offerReplicaPresentation";
import { OfferPhotoGallery } from "@/components/offers/OfferPhotoGallery";
import { offerDestinationPhotos } from "@/lib/offerDestinationPhotos";
import { OfferPublicPrice } from "@/components/offers/OfferPublicPrice";
import { SEO } from "@/components/seo/SEO";
import { AgencyRequestCenter } from "@/components/whitelabel/AgencyRequestCenter";
import { serviceIcon, serviceLabel } from "@/pages/whitelabel/AgencyOffersPage";
import { activeRcaOffers, activeRequinteReferenceOffers, isRequinteRcaHost, isRequinteRcaPreview, isRequinteRcaSlug, requintePreviewOffers, isSharedRcaOfferSlug, isSharedRcaPreview, isViajeRcaHost, rcaPreviewOffers, RCA_PUBLIC_REFERENCE_HOST } from "@/lib/agencySharedRcaShowcase";
import { currentImmSample, IMM_SAMPLE_SLUG } from "@/lib/immOfferPreview";
import { CheckCircle2, Info, Loader2, X } from "lucide-react";
import {
  EMPTY_OFFER_REQUEST,
  OFFER_CONSENT_VERSION,
  OFFER_PRICE_NOTICE,
  formatOfferPeriod,
  formatOfferPrice,
  formatOfferDeparture,
  publicOfferSchedule,
  isProvenPromotion,
  similarQuotePrefill,
  validateOfferRequest,
  type OfferRequestForm,
  type PublicOffer,
} from "@/lib/offers";

function readUtm(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const p = new URLSearchParams(window.location.search);
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
      const v = p.get(k);
      if (v) out[k] = v.slice(0, 120);
    }
  } catch {
    /* ignore */
  }
  return out;
}

function Unavailable({ title, text, basePath }: { title: string; text: string; basePath: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6 text-center">
      {isMundoSeoHost(window.location.hostname) && <SEO title={title} exactTitle noindex />}
      <div className="max-w-md space-y-3">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{text}</p>
        <Button asChild variant="outline"><Link to={`${basePath}/ofertas`}>Ver outras ofertas</Link></Button>
      </div>
    </div>
  );
}

/** Página pública da oferta. Sem atalho para WhatsApp: contato só pelo formulário. */
export default function AgencyOfferDetail({ info, basePath = "" }: { info: AgencyDomainInfo; basePath?: string }) {
  const { slug = "" } = useParams<{ slug: string }>();
  const readOnly = isSharedRcaPreview(info.hostname);
  const { data, isLoading } = useQuery({
    queryKey: ["public-offer", info.hostname, slug],
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (readOnly) return { offer: (isRequinteRcaPreview(info.hostname) ? requintePreviewOffers() : rcaPreviewOffers()).find(o => o.slug === slug), replica: true };
      const sample = currentImmSample(info.hostname);
      if (sample && slug === IMM_SAMPLE_SLUG) return { offer: sample, replica: false };
      const { data: owned, error } = await (supabase as any).rpc("get_public_offer_by_slug", { p_hostname: info.hostname, p_slug: slug });
      const requinteReference = isRequinteRcaHost(info.hostname) && isRequinteRcaSlug(slug);
      if (!error && (!owned || owned.status === "not_found") && (requinteReference || (isViajeRcaHost(info.hostname) && isSharedRcaOfferSlug(slug)))) {
        const reference = await (supabase as any).rpc("get_public_offer_by_slug", { p_hostname: RCA_PUBLIC_REFERENCE_HOST, p_slug: slug });
        const eligibleReference = requinteReference ? activeRequinteReferenceOffers : activeRcaOffers;
        return { offer: eligibleReference(reference.data ? [reference.data] : [])[0], replica: true };
      }
      return { offer: error ? undefined : owned as PublicOffer, replica: false };
    },
  });
  const offer = data?.offer;
  const replica = data?.replica === true;
  useOfferDetailScroll(isLoading);
  const [formOpen, setFormOpen] = useState(false);
  const [similarOpen, setSimilarOpen] = useState(false);

  if (isLoading) return <div className="flex min-h-[60vh] items-center justify-center">{isMundoSeoHost(info.hostname) && <SEO noindex />}<AgencyBrandSpinner size="lg" /></div>;
  if (!offer || offer.status === "not_found") {
    return <Unavailable basePath={basePath} title="Oferta não encontrada" text="Este endereço não está disponível. Confira as ofertas vigentes." />;
  }
  if (offer.status === "paused") {
    return <Unavailable basePath={basePath} title="Oferta temporariamente indisponível" text="Esta oferta está indisponível no momento. Confira outras oportunidades de viagem." />;
  }

  const useImmStyle = isImmHostname(info.hostname) || hasReplicatedOffersHome(info.hostname) || replica || isViajeRcaHost(info.hostname) || isJeOfficialHost(info.hostname);
  const closed = offer.status === "expired" || offer.status === "ended";
  const schedule = publicOfferSchedule(offer.description);
  const period = schedule.label ?? (useImmStyle ? formatOfferDeparture : formatOfferPeriod)(offer.travel_start, offer.travel_end);
  const photos = offerDestinationPhotos(offer.destination_photos);
  const hidePackageBadge = useImmStyle && /^pacotes?$/i.test(offer.category?.trim() ?? "");
  const categoryBadge = hidePackageBadge ? null : offer.category;
  const showPromotionBadge = !closed && isProvenPromotion(offer);

  return (
    <article className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      {/* Canonical próprio da oferta; ofertas encerradas saem do índice. */}
      {basePath === "" && offer.slug && (
        <SEO
          exactTitle
          title={`${offer.title ?? "Oferta"} | ${info.agency_name || "Ofertas"}`}
          description={offer.description?.slice(0, 160) || `Oferta de viagem para ${offer.destination ?? "destinos selecionados"}.`}
          canonical={`${isMundoSeoHost(info.hostname) ? MUNDO_ORIGIN : `https://${info.hostname}`}/ofertas/${offer.slug}`}
          noindex={closed}
          image={offer.cover_url || photos[0]?.url}
          {...(isMundoSeoHost(info.hostname) ? { siteName: MUNDO_SITE_NAME, imageAlt: offer.title ?? MUNDO_SITE_NAME, jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: offer.title, description: offer.description?.slice(0, 160), url: `${MUNDO_ORIGIN}/ofertas/${offer.slug}`, publisher: { "@type": "TravelAgency", name: MUNDO_SITE_NAME, url: `${MUNDO_ORIGIN}/` } } } : {})}
        />
      )}
      <OfferPhotoGallery coverUrl={offer.cover_url} title={offer.title} destination={offer.destination} photos={photos} grayscale={closed} creditOnPhoto={useImmStyle} />
      <div className={`${hidePackageBadge ? "mt-5 md:mt-8" : "mt-8"} grid gap-10 md:grid-cols-[1fr_320px]`}>
        <div className="space-y-5">
          {(!hidePackageBadge || showPromotionBadge || closed) && (
            <div className="flex flex-wrap gap-2">
              {categoryBadge && <Badge variant="secondary">{categoryBadge}</Badge>}
              {showPromotionBadge && <Badge>Promoção</Badge>}
              {closed && <Badge variant="outline">{offer.status === "ended" ? "Oferta encerrada" : "Oferta expirada"}</Badge>}
            </div>
          )}
          <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">{offer.destination}</p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground md:text-4xl">{offer.title}</h1>
          {period && <p className="text-muted-foreground">{period}{offer.nights ? ` · ${offer.nights} noites` : ""}</p>}
          {schedule.body && <p className="whitespace-pre-line leading-relaxed text-foreground/90">{schedule.body}</p>}
          {!!offer.included_services?.length && (
            <div>
              <h2 className="mb-3 text-lg font-semibold text-foreground">O que está incluído</h2>
              <ul className="space-y-2">
                {offer.included_services.map((s, i) => {
                  const Icon = serviceIcon(s.type);
                  return (
                    <li key={i} className="flex gap-2 text-sm">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span><strong>{serviceLabel(s.type)}</strong>{s.name ? ` · ${s.name}` : ""}{s.detail ? ` — ${s.detail}` : ""}</span>
                    </li>
                  );
                })}
              </ul>

            </div>
          )}
          {offer.payment_conditions && !closed && (
            <div>
              <h2 className="mb-2 text-lg font-semibold text-foreground">Condições</h2>
              <p className="whitespace-pre-line text-sm text-muted-foreground">{offer.payment_conditions}</p>
            </div>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-border/60 bg-card p-5 md:sticky md:top-24">
          {closed ? (
            <>
              <p className="text-sm text-muted-foreground">
                Esta oferta não está mais disponível. Podemos preparar uma cotação semelhante para você.
              </p>
              <Button className="w-full" size="lg" onClick={() => setSimilarOpen(true)}>Solicitar uma cotação semelhante</Button>
            </>
          ) : (
            <>
              <OfferPublicPrice offer={offer} size="detail" cashDiscount={useImmStyle} />
              {!useImmStyle && offer.expires_at && (
                <p className="text-xs text-muted-foreground">Oferta válida até {new Date(offer.expires_at).toLocaleDateString("pt-BR")}</p>
              )}
              {readOnly ? <p className="text-xs text-muted-foreground">Prévia: nenhuma solicitação é enviada.</p> :
                replica ? <Button className="w-full" size="lg" onClick={() => setSimilarOpen(true)}>Solicitar cotação</Button> :
                  <Button className="w-full" size="lg" onClick={() => setFormOpen(true)}>Solicitar esta oferta</Button>}
            </>
          )}
        </aside>
      </div>

      {!closed && !replica && !readOnly && <OfferRequestDialog open={formOpen} onOpenChange={setFormOpen} info={info} offer={offer} />}

      {!readOnly && (closed || replica) && (
        <Dialog open={similarOpen} onOpenChange={setSimilarOpen}>
          <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{replica ? "Solicitar cotação" : "Cotação semelhante"}</DialogTitle>
              <DialogDescription>Já preenchemos o destino e os dados principais desta oferta.</DialogDescription>
            </DialogHeader>
            <AgencyRequestCenter
              hostname={info.hostname}
              agencyName={agencyDisplayName(info)}
              initialService="pacotes"
              prefill={similarQuotePrefill(offer)}
              variant="plain"
              hideHeading
            />
          </DialogContent>
        </Dialog>
      )}
    </article>
  );
}

export function OfferRequestDialog({
  open,
  onOpenChange,
  info,
  offer,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  info: AgencyDomainInfo;
  offer: PublicOffer;
}) {
  const [form, setForm] = useState<OfferRequestForm>(EMPTY_OFFER_REQUEST);
  const passengerCount = Number(form.adults) + Number(form.children);
  const basePrice = Number(offer.price_from);
  const basePax = Number(offer.base_pax);
  const perPerson = /(?:por pessoa|por passageiro|por viajante|por pax|p\/\s*pessoa)/i.test(offer.price_note ?? "");
  const reservationPilot = /^(?:www\.)?kaributurismo\.com\.br$/i.test(info.hostname.trim());
  const packagePrice = reservationPilot && /^pacotes?(?:\s|$)/i.test(offer.category?.trim() ?? "")
    && offer.price_mode === "fixed" && basePrice > 0 && Number.isInteger(passengerCount)
    && Number(form.adults) >= 1 && Number(form.adults) <= 30
    && Number(form.children) >= 0 && Number(form.children) <= 20
    && (perPerson || (Number.isInteger(basePax) && basePax > 0))
    ? Math.round(100 * basePrice * passengerCount / (perPerson ? 1 : basePax)) / 100 : null;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const openedAt = useRef(Date.now());
  const sending = useRef(false);
  const [dialogNode, setDialogNode] = useState<HTMLDivElement | null>(null);
  const scrollBody = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open || !dialogNode) return;
    const vv = window.visualViewport;
    const mobile = window.matchMedia("(max-width: 639px), (pointer: coarse)");
    let frame = 0;

    const fitVisibleViewport = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (!mobile.matches || (vv && Math.abs(vv.scale - 1) > 0.02)) return;
        dialogNode.style.setProperty("--offer-viewport-top", `${Math.max(0, vv?.offsetTop ?? 0)}px`);
        dialogNode.style.setProperty("--offer-viewport-height", `${vv?.height ?? window.innerHeight}px`);
        const body = scrollBody.current;
        const active = document.activeElement;
        if (!body || !(active instanceof HTMLElement) || !body.contains(active) ||
            !active.matches("input, textarea, select, [role='combobox']")) return;
        const field = (active.closest("[data-offer-field]") || active).getBoundingClientRect();
        const bounds = body.getBoundingClientRect();
        const top = bounds.top + 8;
        const bottom = bounds.bottom - 12;
        if (field.top < top || field.height > bottom - top) body.scrollTop += field.top - top;
        else if (field.bottom > bottom) body.scrollTop += field.bottom - bottom;
      });
    };

    fitVisibleViewport();
    dialogNode.addEventListener("focusin", fitVisibleViewport);
    vv?.addEventListener("resize", fitVisibleViewport);
    vv?.addEventListener("scroll", fitVisibleViewport);
    window.addEventListener("resize", fitVisibleViewport);

    return () => {
      window.cancelAnimationFrame(frame);
      dialogNode.removeEventListener("focusin", fitVisibleViewport);
      vv?.removeEventListener("resize", fitVisibleViewport);
      vv?.removeEventListener("scroll", fitVisibleViewport);
      window.removeEventListener("resize", fitVisibleViewport);
    };
  }, [open, dialogNode]);

  const illustrative = offer.slug === IMM_SAMPLE_SLUG && currentImmSample(info.hostname) !== null;
  const idem = useMemo(() => crypto.randomUUID(), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Quem entrou na conta só adiciona a oferta à Minha Viagem; o envio é feito na cesta. */
  const signedInCart = useTripCartFirst();
  const accountCart = signedInCart && !illustrative;

  /** A oferta como item da cesta: só os dados da viagem, sem contato nem preço. */
  const tripRequest = () => {
    const all = validateOfferRequest(form);
    const errs = { adults: all.adults ?? "", children: all.children ?? "", departure_city: all.departure_city ?? "" };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return null;
    return {
      service_key: "pacotes",
      service_label: offer.title ?? "Oferta",
      destination: offer.destination ?? "",
      summary: `Oferta: ${offer.title ?? ""} | ${Number(form.adults)} adulto(s), ${Number(form.children)} criança(s) | Cidade de saída: ${form.departure_city.trim()}`,
      notes: form.notes,
    };
  };

  const set = <K extends keyof OfferRequestForm>(k: K, v: OfferRequestForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));
  };

  const submit = async () => {
    if (illustrative || accountCart) return;
    if (sending.current) return;
    const errs = validateOfferRequest(form);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    sending.current = true;
    setState("sending");
    setServerError(null);
    const { data, error } = await supabase.functions.invoke("submit-agency-site-request", {
      body: {
        service_key: "oferta",
        offer_slug: offer.slug,
        hostname: info.hostname,
        lead_name: form.lead_name,
        lead_phone: form.lead_phone,
        lead_email: form.lead_email || null,
        adults: form.adults,
        children: form.children,
        departure_city: form.departure_city,
        notes: form.notes || null,
        consent: form.consent,
        consent_version: OFFER_CONSENT_VERSION,
        idempotency_key: `offer:${idem}`,
        source_url: window.location.href.slice(0, 500),
        elapsed_ms: Date.now() - openedAt.current,
        honeypot,
        utm: readUtm(),
      },
    });
    sending.current = false;
    if (error || (data as any)?.error) {
      let msg = (data as any)?.error as string | undefined;
      try {
        const ctx = (error as any)?.context as Response | undefined;
        if (ctx?.clone) msg = (await ctx.clone().json())?.error ?? msg;
      } catch {
        /* mantém mensagem amigável */
      }
      setServerError(msg ?? "Não foi possível enviar sua solicitação agora. Tente novamente.");
      setState("idle");
      return;
    }
    setState("done");
  };

  const close = (v: boolean) => {
    onOpenChange(v);
    if (!v && state === "done") {
      setForm(EMPTY_OFFER_REQUEST);
      setState("idle");
    }
  };

  const err = (k: string) => (errors[k] ? <p className="text-xs text-destructive">{errors[k]}</p> : null);

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        ref={setDialogNode}
        hideClose
        className="offer-request-dialog max-h-[92vh] overflow-hidden sm:max-w-lg"
        onOpenAutoFocus={(event) => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          const mobile = window.matchMedia("(max-width: 639px), (pointer: coarse)").matches;
          const target = (event.target as HTMLElement | null)?.querySelector<HTMLElement>(
            mobile ? "[data-offer-dialog-heading]" : "#of-name",
          );
          if (!target) return;
          event.preventDefault();
          target.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus({ preventScroll: true });
        }}
      >
        <DialogClose aria-label="Fechar solicitação" className="offer-request-close absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-md text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X className="h-5 w-5" />
        </DialogClose>
        {state === "done" ? (
          <div className="offer-request-body space-y-4 py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
            <DialogTitle>Solicitação enviada!</DialogTitle>
            <DialogDescription>
              Recebemos seu interesse em “{offer.title}”. Nossa equipe vai conferir disponibilidade e valores e retornará pelo WhatsApp informado.
            </DialogDescription>
            <WhatsappGroupInvite hostname={info.hostname} />
            <Button onClick={() => close(false)}>Fechar</Button>
          </div>
        ) : (
          <>
            <DialogHeader className="offer-request-header">
              <DialogTitle tabIndex={-1} data-offer-dialog-heading className="outline-none">Solicitar esta oferta</DialogTitle>
              <DialogDescription>{offer.title}{illustrative ? " · Demonstração: nenhum pedido será enviado." : accountCart ? " · Confira os dados e adicione à Minha Viagem para enviar junto dos outros serviços." : ""}</DialogDescription>
            </DialogHeader>
            <div className="offer-request-body" ref={scrollBody} onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement) ||
                  event.target.getAttribute("enterkeyhint") !== "next") return;
              const inputs = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-offer-field] input, [data-offer-field] textarea")];
              const next = inputs[inputs.indexOf(event.target) + 1];
              if (!next) return;
              event.preventDefault();
              next.focus({ preventScroll: true });
            }}>
              <div className="grid gap-3 sm:grid-cols-2">
                {!illustrative && <ClientAccountInvite className="sm:col-span-2" />}
                {!accountCart && <>
                <div data-offer-field className="sm:col-span-2 space-y-1">
                  <Label htmlFor="of-name">Nome completo</Label>
                  <Input id="of-name" autoComplete="name" enterKeyHint="next" value={form.lead_name} onChange={(e) => set("lead_name", e.target.value)} />
                  {err("lead_name")}
                </div>
                <div data-offer-field className="space-y-1">
                  <Label htmlFor="of-phone">WhatsApp com DDD</Label>
                  <Input id="of-phone" type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" value={form.lead_phone} onChange={(e) => set("lead_phone", e.target.value)} />
                  {err("lead_phone")}
                </div>
                <div data-offer-field className="space-y-1">
                  <Label htmlFor="of-email">E-mail (opcional)</Label>
                  <Input id="of-email" type="email" autoComplete="email" enterKeyHint="next" value={form.lead_email} onChange={(e) => set("lead_email", e.target.value)} />
                  {err("lead_email")}
                </div>
                </>}
                <div data-offer-field className="space-y-1">
                  <Label htmlFor="of-adults">Adultos</Label>
                  <Input id="of-adults" type="number" inputMode="numeric" min={1} max={30} value={form.adults} onChange={(e) => set("adults", e.target.value)} />
                  {err("adults")}
                </div>
                <div data-offer-field className="space-y-1">
                  <Label htmlFor="of-kids">Crianças</Label>
                  <Input id="of-kids" type="number" inputMode="numeric" min={0} max={20} value={form.children} onChange={(e) => set("children", e.target.value)} />
                  {err("children")}
                </div>
                <div data-offer-field className="sm:col-span-2 space-y-1">
                  <Label htmlFor="of-city">Cidade de saída</Label>
                  <Input id="of-city" value={form.departure_city} onChange={(e) => set("departure_city", e.target.value)} />
                  {err("departure_city")}
                </div>
                <div data-offer-field className="sm:col-span-2 space-y-1">
                  <Label htmlFor="of-notes">Observações ou preferências (opcional)</Label>
                  <Textarea id="of-notes" rows={3} maxLength={2000} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
                </div>
                <input tabIndex={-1} aria-hidden="true" autoComplete="off" className="hidden" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                {!accountCart && <label className="sm:col-span-2 flex items-start gap-2 text-sm">
                  <Checkbox checked={form.consent} onCheckedChange={(v) => set("consent", v === true)} className="mt-0.5" />
                  <span>
                    Autorizo o uso dos meus dados para contato sobre esta solicitação e li a{" "}
                    <a href="/politicasdeprivacidade" target="_blank" rel="noopener noreferrer" className="underline">Política de Privacidade</a>.
                  </span>
                </label>}
                {!accountCart && <div className="sm:col-span-2">{err("consent")}</div>}
                <div className="sm:col-span-2 flex gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                  <Info className="h-4 w-4 shrink-0" />
                  <div className="space-y-1">
                    {packagePrice != null && <p className="font-medium">
                      Estimativa para {passengerCount} {passengerCount === 1 ? "viajante" : "viajantes"}: {formatOfferPrice(packagePrice, offer.currency)}
                    </p>}
                    <p>{OFFER_PRICE_NOTICE}</p>
                    {reservationPilot && <p>A solicitação não confirma reserva nem gera cobrança. Tarifas infantis podem variar.</p>}
                  </div>
                </div>
                {serverError && <p className="sm:col-span-2 text-sm text-destructive">{serverError}</p>}
                {!accountCart && <Button className="sm:col-span-2" size="lg" onClick={submit} disabled={illustrative || state === "sending"}>
                  {state === "sending" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Enviar solicitação
                </Button>}
                {!illustrative && <div className="sm:col-span-2"><AddToTripButton disabled={state === "sending"} build={tripRequest} onAdded={() => { setForm(EMPTY_OFFER_REQUEST); setErrors({}); onOpenChange(false); }} /></div>}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
