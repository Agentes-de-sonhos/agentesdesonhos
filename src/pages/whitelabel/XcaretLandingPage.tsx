import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronDown, MessageCircle, Play } from "lucide-react";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { agencyWhatsappNumber } from "@/lib/agencyDomains";
import { agencyContextHref, agencySiteHref } from "@/lib/agencyContextLink";
import { siteThemeRootClass } from "@/lib/agencySiteTheme";
import { useAgencySiteThemeOnBody } from "@/lib/agencySitePortalTheme";
import { resolveAgencyHeaderBrandPreset, resolveAgencyLogoUrl } from "@/lib/agencySiteBrand";
import { AgencyFooter } from "@/components/whitelabel/AgencySiteLayout";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel";
import { SEO } from "@/components/seo/SEO";
import { isMundoSeoHost, MUNDO_ORIGIN, MUNDO_SITE_NAME } from "@/lib/mundoSeo";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  XCARET_EXPERIENCES,
  XCARET_FAQ,
  XCARET_HERO_SLIDES,
  XCARET_HERO_VIDEO,
  XCARET_IMAGES,
  XCARET_MEDIA_SLOTS,
  xcaretWhatsappUrl,
  type XcaretImage,
} from "@/components/landing/xcaret/content";
import { XcaretBookingBar } from "@/components/landing/xcaret/XcaretBookingBar";

const contentWidth = "mx-auto w-full max-w-[1200px] px-5 md:px-8";
const heading = "text-balance text-3xl font-semibold leading-tight text-foreground md:text-5xl";
const body = "text-pretty text-[16px] leading-7 text-muted-foreground md:text-[17px]";

function Photo({ image, className = "", priority = false }: { image: XcaretImage; className?: string; priority?: boolean }) {
  return <img src={image.src} alt={image.alt} className={className} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} sizes="(max-width: 768px) 100vw, 50vw" />;
}

function WaButton({ label, message, className = "", whatsappNumber }: { label: string; message: string; className?: string; whatsappNumber?: string | null }) {
  return (
    <Button asChild size="lg" className={`h-auto min-h-12 max-w-full whitespace-normal rounded-md px-6 py-3 text-center text-sm leading-5 ${className}`}>
      <a href={whatsappNumber === undefined ? xcaretWhatsappUrl(message) : whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={whatsappNumber === null || undefined}>
        <MessageCircle className="mr-2 h-4 w-4 shrink-0" aria-hidden /> <span>{label}</span>
      </a>
    </Button>
  );
}

type Slots = typeof XCARET_MEDIA_SLOTS;

function SectionIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="mx-auto max-w-3xl text-center"><h2 className={heading}>{title}</h2>{children ? <div className={`mt-5 space-y-4 ${body}`}>{children}</div> : null}</div>;
}

function XcaretHeader({ info }: { info: AgencyDomainInfo }) {
  const logo = resolveAgencyLogoUrl(info);
  const preset = resolveAgencyHeaderBrandPreset(info.hostname);
  const links = [{ label: "Parques", to: "#parques" }, { label: "Hotéis", to: "#hoteis" }, { label: "Roteiro", to: "#roteiro" }, { label: "Dúvidas", to: "#duvidas" }];
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/95 backdrop-blur">
      <div className={`${contentWidth} flex min-h-[76px] items-center justify-between gap-3 py-2`}>
        <Link to={info.hostname === "bardelli-presentation.preview.local" ? agencySiteHref("/") : agencyContextHref("/")} className="flex min-w-0 items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          {logo && <img src={preset.logoUrl ?? logo} alt="Destinos com a Ju" className="h-14 w-auto max-w-[130px] object-contain" />}
          <span className="hidden text-sm font-medium text-muted-foreground sm:inline">Voltar ao site</span>
        </Link>
        <nav aria-label="Nesta página" className="hidden items-center gap-5 lg:flex">
          {links.map((link) => <a key={link.to} href={link.to} className="text-sm font-medium text-foreground/75 hover:text-primary">{link.label}</a>)}
        </nav>
      </div>
    </header>
  );
}

export function HeroVideoButton({ compact = false }: { compact?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Assistir ao vídeo sobre o Xcaret"
          className={`group flex items-center justify-center rounded-full border border-background/60 bg-foreground/35 text-background shadow-lg backdrop-blur transition hover:scale-105 hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-background ${compact ? "size-14" : "h-20 w-20 md:h-24 md:w-24"}`}
        >
          <Play className={compact ? "ml-1 size-6" : "ml-1 h-8 w-8 md:h-10 md:w-10"} aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>{XCARET_HERO_VIDEO?.title ?? "Vídeo em breve"}</DialogTitle></DialogHeader>
        {XCARET_HERO_VIDEO ? (
          <video src={XCARET_HERO_VIDEO.src} poster={XCARET_HERO_VIDEO.poster} controls autoPlay playsInline className="aspect-video w-full rounded-md bg-foreground" />
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">O vídeo do Xcaret será exibido aqui assim que o arquivo for enviado.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function Hero({ slots = XCARET_MEDIA_SLOTS, showMascot = false }: { slots?: Slots; showMascot?: boolean }) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (!api) return;
    const update = () => setCurrent(api.selectedScrollSnap());
    update(); api.on("select", update); return () => { api.off("select", update); };
  }, [api]);
  const mascot = (className: string) => <img src="/images/xcaret/mascote-o-mundo-em-cores.webp" alt="" aria-hidden="true" width={850} height={850} decoding="async" fetchPriority="low" draggable={false} className={className} />;
  const total = XCARET_HERO_SLIDES.length;
  const slide = XCARET_HERO_SLIDES[current] ?? XCARET_HERO_SLIDES[0];
  return (
    <section id="inicio" className={`relative isolate flex flex-col bg-foreground text-background ${showMascot ? "overflow-clip lg:min-h-[560px] lg:overflow-visible" : "min-h-[640px] lg:h-[500px] lg:min-h-0"}`}>
      <Carousel setApi={setApi} opts={{ loop: true }} aria-label="Destaques dos parques Xcaret" className="absolute inset-0 -z-10 [&>div]:h-full">
        <CarouselContent className="ml-0 h-full">
          {XCARET_HERO_SLIDES.map((item, index) => (
            <CarouselItem key={item.name} className="relative h-full pl-0" aria-roledescription="slide" aria-label={`${index + 1} de ${total}: ${item.name}`}>
              <Photo image={item.image} priority={index === 0} className="absolute inset-0 h-full w-full object-cover" />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      <div className="wl-xcaret-hero-shade pointer-events-none absolute inset-0 -z-[5] bg-gradient-to-r from-foreground/90 via-foreground/60 to-foreground/20" aria-hidden />
      <div className="wl-xcaret-hero-shade pointer-events-none absolute inset-x-0 bottom-0 -z-[5] h-1/2 bg-gradient-to-t from-foreground/80 to-transparent" aria-hidden />
      <div className={`${contentWidth} pointer-events-none flex flex-1 ${showMascot ? "items-start pb-0 pt-28 lg:pt-14" : "items-center pb-52 pt-14 md:pb-56 lg:items-start lg:pb-0 lg:pt-14"}`}>
        <div className={`pointer-events-auto min-w-0 text-background ${showMascot ? "max-w-2xl lg:max-w-[63%]" : "max-w-3xl lg:max-w-5xl"}`}>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-background/80">Riviera Maya • México</p>
          <div className="mt-5 flex items-center gap-8">
            <h1 className={`font-semibold leading-[1.08] ${showMascot ? "text-balance text-[clamp(1.875rem,7vw,3.25rem)] lg:text-5xl xl:text-6xl" : "text-4xl md:text-6xl"}`}>
              <span className="block">Xcaret. Um destino</span>
              <span className={showMascot ? "block" : "block lg:whitespace-nowrap"}>inteiro para se apaixonar.</span>
            </h1>
            {!showMascot && <div className="hidden shrink-0 lg:block"><HeroVideoButton /></div>}
          </div>

          <p className="mt-5 max-w-xl text-[16px] leading-7 text-background/90 md:text-lg">Parques surpreendentes, hotéis à beira-mar e experiências mexicanas em uma viagem planejada para você pela Destinos com a Ju.</p>
          {showMascot && <div className="mt-5 hidden lg:block"><HeroVideoButton compact /></div>}
        </div>
      </div>
      {slots.expertBadge && (
        <div className={`${contentWidth} pointer-events-none absolute inset-x-0 top-4 z-10 sm:top-6`}>
          <img
            src={slots.expertBadge.src}
            alt={slots.expertBadge.alt}
            className="ml-auto w-28 rounded-lg bg-background/95 object-contain p-2 shadow-md sm:w-36 lg:w-40"
          />
        </div>
      )}
      {showMascot ? <>
        <div data-testid="xcaret-mascot-mobile-row" className={`${contentWidth} mt-5 flex justify-center lg:hidden`}>
          <HeroVideoButton compact />
          {mascot("pointer-events-none absolute bottom-0 right-0 z-[1] h-auto w-[clamp(11.475rem,56.7vw,18.5625rem)] translate-y-[3.8%] select-none object-contain")}
        </div>
        <div data-testid="xcaret-mascot-desktop" className={`${contentWidth} pointer-events-none absolute inset-x-0 bottom-[112px] hidden lg:flex lg:justify-end`}>
          {mascot("h-auto w-[clamp(16rem,27vw,22.5rem)] select-none object-contain")}
        </div>
      </> : (
        <div data-xcaret-mobile-play className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center lg:hidden">
          <div className="pointer-events-auto"><HeroVideoButton /></div>
        </div>
      )}
      <div className={showMascot ? "relative z-10 flex min-h-[clamp(11.75rem,57vw,18.75rem)] items-end pb-7 pt-4 lg:block lg:min-h-0 lg:pb-36 lg:pt-5" : "absolute inset-x-0 bottom-28 z-10 md:bottom-32 lg:bottom-[128px]"}>
        <div className={`${contentWidth} flex flex-col gap-3 ${showMascot ? "pr-[48%] sm:pr-[44%] lg:items-start lg:pr-8" : "lg:items-end"}`}>
          <p className={`text-sm font-medium text-background ${showMascot ? "max-w-lg" : "max-w-xl lg:text-right"}`} aria-live="polite"><strong>{slide.name}</strong> · {slide.caption} <span className="ml-2 text-xs text-background/75">{String(current + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span></p>

          <div className={`flex items-center ${showMascot ? "gap-1 lg:gap-2" : "gap-2"}`}>
            <Button type="button" variant="outline" size="icon" aria-label="Foto anterior" onClick={() => api?.scrollPrev()} className={`h-11 shrink-0 rounded-full border-background/60 bg-foreground/25 text-background hover:bg-foreground/50 hover:text-background ${showMascot ? "w-8 lg:w-11" : "w-11"}`}><ArrowLeft className="h-4 w-4" aria-hidden /></Button>
            <div className={showMascot ? "grid min-w-0 flex-1 grid-cols-6 lg:flex lg:flex-none" : "flex"} role="group" aria-label={`Slide ${current + 1} de ${total}`}>
              {XCARET_HERO_SLIDES.map((item, index) => (
                <button key={item.name} type="button" aria-label={`Ir para ${item.name}`} aria-current={index === current ? "true" : undefined} onClick={() => api?.scrollTo(index)} className={`flex h-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-background ${showMascot ? "w-full min-w-0 lg:w-9" : "w-7 sm:w-9"}`}>
                  <span className={`block h-2 rounded-full bg-background transition-[width,opacity] ${index === current ? (showMascot ? "w-3 opacity-100 lg:w-5" : "w-5 opacity-100") : (showMascot ? "w-1.5 opacity-50 lg:w-2" : "w-2 opacity-50")}`} aria-hidden />
                </button>
              ))}
            </div>
            <Button type="button" variant="outline" size="icon" aria-label="Próxima foto" onClick={() => api?.scrollNext()} className={`h-11 shrink-0 rounded-full border-background/60 bg-foreground/25 text-background hover:bg-foreground/50 hover:text-background ${showMascot ? "w-8 lg:w-11" : "w-11"}`}><ArrowRight className="h-4 w-4" aria-hidden /></Button>
          </div>
        </div>
      </div>

    </section>
  );
}

const unifiedCards = [
  ["Natureza que surpreende", "Rios subterrâneos, cavernas e águas cristalinas para explorar de um jeito diferente.", XCARET_IMAGES.undergroundRiver],
  ["Tempo para curtir o Caribe", "Entre uma descoberta e outra, aproveite a paisagem e os espaços para relaxar.", XCARET_IMAGES.xcaret],
  ["Um México que emociona", "Música, cores e tradições em um espetáculo para guardar na memória.", XCARET_IMAGES.mexicoShow],
  ["Aventura na selva", "Tirolesas, trilhas e percursos que levam a viagem para outro ritmo.", XCARET_IMAGES.xplor],
  ["Dias dentro d'água", "Snorkel, enseadas e piscinas naturais cercadas de vegetação.", XCARET_IMAGES.xelHa],
  ["Hotéis para cada estilo", "Em família, a dois ou em uma viagem com mais exclusividade.", XCARET_IMAGES.hotelMexico],
] as const;

const hotels = [
  ["Hotel Xcaret México", "Para compartilhar em família", "Natureza, piscinas e espaços para diferentes idades. Uma opção para combinar os dias de parque com momentos de descanso e diversão em família.", XCARET_IMAGES.hotelMexico],
  ["Hotel Xcaret Arte", "Para aproveitar a dois ou entre amigos", "Arte mexicana, experiências gastronômicas e oficinas criativas em uma hospedagem que recebe visitantes a partir de 16 anos.", XCARET_IMAGES.hotelArte],
  ["La Casa de la Playa", "Para uma viagem com mais exclusividade", "Um hotel boutique somente para adultos, com 63 suítes, piscinas privativas e experiências personalizadas. Um convite para celebrar e desacelerar.", XCARET_IMAGES.casaPlaya],
] as const;

const itinerary = [
  ["Dia 1", "Bem-vindo ao Caribe", "Chegada, acomodação e primeiros momentos para conhecer o hotel."],
  ["Dia 2", "Um dia no Xcaret", "Natureza, rios subterrâneos e o espetáculo mexicano para encerrar o dia."],
  ["Dia 3", "Aproveite o seu hotel", "Piscinas, gastronomia e tempo livre para descansar no seu ritmo."],
  ["Dia 4", "Mergulhe no Xel-Há", "Um dia de águas cristalinas, snorkel e paisagens para guardar na memória."],
  ["Dia 5", "Aventura no Xplor", "Tirolesas, trilhas e descobertas abaixo da terra."],
  ["Dia 6", "Escolha o seu último encantamento", "Xenses, um passeio de cenotes ou mais tempo no hotel. A escolha é sua."],
  ["Dia 7", "Até a próxima, México", "Despedida e retorno, conforme o horário do voo."],
] as const;

export function Specialist({ slots = XCARET_MEDIA_SLOTS }: { slots?: Slots }) {
  const media = [slots.portraitJuliana, slots.trainingPhoto, slots.julianaExtra].filter((m): m is XcaretImage => !!m);
  const intro = (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Atendimento pessoal</p>
      <h2 className={`${heading} mt-4`}>Eu fui conhecer o Xcaret para planejar a sua viagem com ainda mais cuidado.</h2>
    </>
  );
  const text = (
    <>
      <div className={`space-y-4 ${body}`}><p>Sou a Juliana, da Destinos com a Ju. Estive no Xcaret para conhecer o destino de perto e participar de uma capacitação especializada.</p><p>Voltei com o selo Expert e ainda mais preparada para ajudar você a escolher a hospedagem, os parques e as experiências que combinam com o seu jeito de viajar.</p><p>Quero ouvir o que você imagina para essas férias e transformar tantas possibilidades em uma viagem que faça sentido para você.</p></div>
      <p className="mt-6 font-semibold">Juliana<br/><span className="font-normal text-muted-foreground">Destinos com a Ju</span></p>
    </>
  );
  return (
    <section id="especialista" className="scroll-mt-24 bg-background pb-8 pt-16 md:pb-10 md:pt-24"><div className={contentWidth}>
      {media.length === 0 ? (
        <div className="mx-auto max-w-3xl">{intro}<div className="mt-6">{text}</div></div>
      ) : (
        <>
          {/* Mobile e tablet: título, galeria deslizável e depois o texto. */}
          <div className="lg:hidden">
            {intro}
            <Carousel opts={{ align: "start" }} className="mt-6" aria-label="Fotos da Juliana no Xcaret"><CarouselContent data-testid="specialist-media">{media.map((m) => <CarouselItem key={m.src} className="basis-full"><Photo image={m} className="aspect-[4/5] w-full rounded-md object-cover" /></CarouselItem>)}</CarouselContent><CarouselPrevious aria-label="Foto anterior" className="left-2 h-11 w-11" /><CarouselNext aria-label="Próxima foto" className="right-2 h-11 w-11" /></Carousel>
            <div className="mt-8">{text}</div>
          </div>
          {/* Desktop: composição em duas colunas. */}
          <div className="hidden items-center gap-10 lg:grid lg:grid-cols-2">
            <div className="grid gap-4 sm:grid-cols-2" data-testid="specialist-media-desktop">
              {media.map((m, index) => <Photo key={m.src} image={m} className={`aspect-[4/5] w-full rounded-md object-cover ${media.length === 3 && index === 2 ? "sm:col-span-2 sm:aspect-[16/9]" : ""}`} />)}
            </div>
            <div>{intro}<div className="mt-6">{text}</div></div>
          </div>
        </>
      )}
    </div></section>
  );
}


export function Closing({ slots = XCARET_MEDIA_SLOTS, whatsappNumber }: { slots?: Slots; whatsappNumber?: string | null }) {
  return (
    <section id="contato" className="scroll-mt-24 bg-foreground py-16 text-background md:py-24"><div className={`${contentWidth} text-center`}><div className="mx-auto max-w-3xl">
      {slots.julianaAtDestination && (
        <div className="relative mx-auto mb-8 w-full max-w-2xl">
          <Photo image={slots.julianaAtDestination} className="aspect-[16/9] w-full rounded-md object-cover" />
          {slots.expertBadge && (
            <img
              src={slots.expertBadge.src}
              alt={slots.expertBadge.alt}
              loading="lazy"
              className="absolute bottom-3 right-3 w-20 rounded-lg bg-background/95 object-contain p-1.5 shadow-lg sm:bottom-4 sm:right-4 sm:w-28"
            />
          )}
        </div>
      )}
      <h2 className="text-balance text-3xl font-semibold leading-tight md:text-5xl">Seu próximo destino pode ser Xcaret. Vamos planejar juntos?</h2>
      <div className="mt-6 space-y-4 text-pretty text-[16px] leading-7 text-background/80 md:text-[17px]"><p>Você já imaginou quais dessas experiências gostaria de viver? Agora, vamos combinar suas favoritas com a hospedagem e o ritmo que fazem sentido para você.</p><p>Conte quando pretende viajar, com quem e o que espera dessas férias. Eu ajudo você a transformar essa ideia em uma proposta personalizada.</p></div>
      <p className="mt-6 font-semibold">Juliana<br/><span className="font-normal text-background/70">Destinos com a Ju</span></p>
      <WaButton label="Quero planejar minha viagem com a Ju" message={`${whatsappNumber !== undefined ? "Oi, Vanessa!" : "Oi, Ju!"} Vi a página sobre Xcaret e quero planejar minha viagem. Gostaria de conversar sobre hotéis, experiências e valores.`} whatsappNumber={whatsappNumber} className="mt-7 w-full sm:w-auto"/>
      <p className="mt-4 text-sm text-background/70">Ainda não definiu as datas? Podemos começar pelas suas ideias.</p>
    </div></div></section>
  );
}

/**
 * Dados estruturados da página: serviço de consultoria da agência para o
 * destino, mais a trilha de navegação. Não declara preço nem avaliação.
 */
const XCARET_JSON_LD: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": "https://www.destinoscomaju.com.br/xcaret#service",
    name: "Planejamento de viagem para o Xcaret com a Destinos com a Ju",
    serviceType: "Consultoria de viagens para o universo Xcaret",
    description:
      "Consultoria especializada para escolher parques, hotéis e experiências Xcaret na Riviera Maya, com roteiro personalizado e acompanhamento antes, durante e depois da viagem.",
    url: "https://www.destinoscomaju.com.br/xcaret",
    provider: { "@type": "TravelAgency", name: "Destinos com a Ju", url: "https://www.destinoscomaju.com.br/" },
    areaServed: { "@type": "Place", name: "Riviera Maya, México" },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "https://www.destinoscomaju.com.br/" },
      { "@type": "ListItem", position: 2, name: "Xcaret", item: "https://www.destinoscomaju.com.br/xcaret" },
    ],
  },
];

const MUNDO_XCARET_JSON_LD: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${MUNDO_ORIGIN}/xcaret#service`,
    name: "Planejamento de viagem para o Xcaret com a O Mundo em Cores",
    serviceType: "Consultoria de viagens para o universo Xcaret",
    description: "Planejamento personalizado de viagens para conhecer parques, hotéis e experiências Xcaret na Riviera Maya com a O Mundo em Cores.",
    url: `${MUNDO_ORIGIN}/xcaret`,
    provider: { "@type": "TravelAgency", name: MUNDO_SITE_NAME, url: `${MUNDO_ORIGIN}/` },
    areaServed: { "@type": "Place", name: "Riviera Maya, México" },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: `${MUNDO_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "Xcaret", item: `${MUNDO_ORIGIN}/xcaret` },
    ],
  },
];


/**
 * Reescrita textual opcional (somente prévias técnicas): troca menções da
 * agência original no conteúdo renderizado, sem alterar a página da Ju.
 */
function useTextRewrite(ref: React.RefObject<HTMLElement>, rules?: [string, string][]) {
  useEffect(() => {
    const root = ref.current;
    if (!root || !rules?.length) return;
    const apply = (v: string) => rules.reduce((acc, [from, to]) => acc.split(from).join(to), v);
    const run = () => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const next = apply(n.nodeValue ?? "");
        if (next !== n.nodeValue) n.nodeValue = next;
      }
      root.querySelectorAll<HTMLElement>("[alt],[aria-label]").forEach((el) => {
        for (const attr of ["alt", "aria-label"]) {
          const v = el.getAttribute(attr);
          if (v) { const next = apply(v); if (next !== v) el.setAttribute(attr, next); }
        }
      });
    };
    run();
    const mo = new MutationObserver(run);
    mo.observe(root, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, [ref, rules]);
}

export default function XcaretLandingPage({ info, slots = XCARET_MEDIA_SLOTS, textRewrites, cardImages, noindex = false, showHeroMascot = false }: { info: AgencyDomainInfo; slots?: Slots; textRewrites?: [string, string][]; cardImages?: Record<string, { image: XcaretImage; position?: string }>; noindex?: boolean; showHeroMascot?: boolean }) {
  useAgencySiteThemeOnBody(info.hostname);
  const isMundo = isMundoSeoHost(info.hostname);
  const whatsappNumber = isMundo ? agencyWhatsappNumber(info) : undefined;
  const mundoJsonLd = MUNDO_XCARET_JSON_LD.map(entry => entry["@type"] === "Service" && whatsappNumber
    ? { ...entry, provider: { ...(entry.provider as Record<string, unknown>), telephone: `+${whatsappNumber}` } }
    : entry);
  const rootRef = useRef<HTMLDivElement>(null);
  useTextRewrite(rootRef, textRewrites);
  return (
    <div ref={rootRef} className={`min-h-screen overflow-x-clip bg-background text-foreground ${siteThemeRootClass(info.hostname)}`}>
      {!noindex && (isMundo
        ? <SEO exactTitle title="Xcaret: parques, hotéis e viagem personalizada | O Mundo em Cores" description="Descubra parques, hotéis e experiências Xcaret na Riviera Maya. Planeje sua viagem ao México com atendimento personalizado da O Mundo em Cores." canonical={`${MUNDO_ORIGIN}/xcaret`} siteName={MUNDO_SITE_NAME} image={XCARET_IMAGES.xcaret.src} imageAlt="Parque Xcaret na Riviera Maya, México" jsonLd={mundoJsonLd} />
        : <SEO exactTitle title="Xcaret com a Ju | Parques, Hotéis e Viagem Personalizada" description="Descubra parques, hotéis e experiências Xcaret na Riviera Maya com uma viagem personalizada pela Destinos com a Ju." canonical="https://www.destinoscomaju.com.br/xcaret" image={XCARET_IMAGES.xcaret.src} jsonLd={XCARET_JSON_LD} />)}
      <XcaretHeader info={info} />
      <main>
        <Hero slots={slots} showMascot={showHeroMascot} />

        <XcaretBookingBar hostname={info.hostname} agencyName={info.agency_name ?? "Destinos com a Ju"} />


        <Specialist slots={slots} />

        <section id="destino" className="scroll-mt-24 wl-alt-gradient py-16 md:py-24"><div className={contentWidth}>
          <SectionIntro title="Xcaret: um México inteiro para descobrir, sentir e se encantar.">
            <p>Na Riviera Maya, perto de Playa del Carmen, o universo Xcaret reúne parques, hotéis à beira-mar e experiências que unem natureza, aventura e cultura mexicana.</p>
            <p>Nade por rios subterrâneos, aproveite as águas do Caribe e encerre o dia com o Xcaret México Espectacular, um espetáculo de música, dança e tradições. Entre uma descoberta e outra, tempo para curtir o seu hotel no seu ritmo.</p>
          </SectionIntro>
          <Carousel opts={{ align: "start" }} className="mx-auto mt-10 max-w-[1120px]" aria-label="Descobertas do universo Xcaret"><CarouselContent>{unifiedCards.map(([title, text, image]) => <CarouselItem key={title} className="basis-[88%] sm:basis-1/2 lg:basis-1/3"><article className="h-full overflow-hidden rounded-md border border-border bg-card"><Photo image={cardImages?.[title]?.image ?? image} className={`aspect-[4/3] w-full object-cover ${cardImages?.[title]?.position ?? ""}`} /><div className="p-5"><h3 className="text-pretty text-xl font-semibold">{title}</h3><p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">{text}</p></div></article></CarouselItem>)}</CarouselContent><CarouselPrevious aria-label="Descoberta anterior" className="-left-2 top-[35%] h-11 w-11 md:-left-5"/><CarouselNext aria-label="Próxima descoberta" className="-right-2 top-[35%] h-11 w-11 md:-right-5"/></Carousel>
          <p className="mx-auto mt-8 max-w-3xl text-pretty text-center text-base leading-7 text-foreground">Com a Destinos com a Ju, você descobre quais dessas experiências combinam com você e como reuni-las em uma viagem planejada para o seu perfil.</p>
        </div></section>


        <section id="parques" className="scroll-mt-24 bg-background py-16 md:py-24"><div className={contentWidth}>
          <SectionIntro title="Qual dessas experiências tem a sua cara?"><p>Um mergulho em águas cristalinas, uma aventura sobre a selva ou uma noite de festa mexicana. Descubra outras formas de aproveitar o universo Xcaret e escolha suas favoritas com a ajuda da Ju.</p></SectionIntro>
          <Carousel opts={{ align: "start" }} className="mx-auto mt-10 max-w-[1120px]" aria-label="Outras experiências Xcaret"><CarouselContent>{XCARET_EXPERIENCES.map((item) => <CarouselItem key={item.title} className="basis-[88%] sm:basis-1/2 lg:basis-1/3"><article className="h-full overflow-hidden rounded-md bg-card shadow-sm"><Photo image={item.image} className="aspect-[4/3] w-full object-cover"/><div className="p-5"><h3 className="text-xl font-semibold">{item.title}</h3><p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">{item.text}</p></div></article></CarouselItem>)}</CarouselContent><CarouselPrevious aria-label="Experiência anterior" className="-left-2 top-[35%] h-11 w-11 md:-left-5"/><CarouselNext aria-label="Próxima experiência" className="-right-2 top-[35%] h-11 w-11 md:-right-5"/></Carousel>
          <div className="mx-auto mt-8 max-w-3xl text-center"><p className={body}>Você não precisa fazer tudo. A Ju ajuda a combinar suas experiências favoritas com tempo para aproveitar o hotel e descansar.</p></div>
        </div></section>

        <section id="passeios" className="scroll-mt-24 wl-alt-gradient py-16 md:py-24"><div className={contentWidth}>
          <SectionIntro title="Seu próximo encantamento pode estar em um cenote. Ou em uma antiga cidade maia."><p>O universo Xcaret também convida você a explorar outras paisagens e histórias da região. Entre águas cercadas de vegetação e construções que atravessaram séculos, descubra passeios que podem tornar sua viagem ainda mais especial.</p></SectionIntro>
          <div className="mt-10 grid gap-6 md:grid-cols-2">{[["Xenotes: conexão com a natureza", "Conheça cenotes, piscinas naturais formadas na rocha, em um passeio que combina água, vegetação e atividades como caiaque, natação e rapel assistido.", XCARET_IMAGES.xenotes], ["Cultura maia: histórias para descobrir", "Explore sítios arqueológicos como Chichén Itzá ou Tulum em passeios guiados. Uma oportunidade de conhecer outra dimensão do México e enriquecer a sua viagem.", XCARET_IMAGES.chichen]].map(([title,text,image]) => <article key={title as string} className="overflow-hidden rounded-md border border-border"><Photo image={cardImages?.[title as string]?.image ?? (image as XcaretImage)} className={`aspect-[16/9] w-full object-cover ${cardImages?.[title as string]?.position ?? ""}`}/><div className="p-6"><h3 className="text-2xl font-semibold">{title as string}</h3><p className="mt-3 text-pretty leading-7 text-muted-foreground">{text as string}</p></div></article>)}</div>
          <p className="mx-auto mt-8 max-w-3xl text-pretty text-center text-base leading-7 text-foreground">Conte à Ju o que mais desperta sua curiosidade. Ela ajuda a escolher os passeios e verificar como encaixá-los no seu roteiro.</p>
        </div></section>

        <section id="hoteis" className="scroll-mt-24 bg-background py-16 md:py-24"><div className={contentWidth}>
          <SectionIntro title="O hotel também faz parte da descoberta."><p>Imagine voltar de um dia de aventuras e encontrar piscinas, boa gastronomia e paisagens do Caribe esperando por você. Os três hotéis do Xcaret oferecem diferentes formas de viver o destino, com conforto e personalidade mexicana.</p></SectionIntro>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">{hotels.map(([name, label, text, image]) => <article key={name} className="overflow-hidden rounded-md bg-card shadow-sm"><Photo image={image} className="aspect-[4/3] w-full object-cover"/><div className="p-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{label}</p><h3 className="mt-2 text-2xl font-semibold">{name}</h3><p className="mt-3 text-pretty text-sm leading-6 text-muted-foreground">{text}</p></div></article>)}</div>
          <div className="mt-8 rounded-md bg-foreground px-6 py-7 text-background md:px-9"><p className="text-sm font-bold uppercase tracking-[0.16em] text-background/70">Muito além da hospedagem</p><p className="mt-3 max-w-4xl text-pretty text-lg leading-7">Nos Hotéis Xcaret, a estadia combina alimentação, acesso a parques e experiências e transporte, conforme o hotel e as condições da reserva. A Ju explica o que está incluído e ajuda você a aproveitar essa combinação.</p></div>
          <div className="mx-auto mt-8 max-w-3xl text-center"><p className={body}>Qual deles combina com a sua viagem? Conte à Ju com quem você vai viajar e o que mais valoriza na hospedagem.</p></div>
        </div></section>

        <section id="roteiro" className="scroll-mt-24 wl-alt-gradient py-16 md:py-24"><div className={contentWidth}>
          <SectionIntro title="Dias de descoberta. Tempo para aproveitar. Uma viagem com a sua cara."><p>Como combinar tantos lugares incríveis? Uma estadia de 6 noites pode ser o ponto de partida para conhecer alguns dos principais parques e ainda aproveitar o hotel. Veja uma ideia de como essa viagem pode acontecer.</p></SectionIntro>
          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr]"><Photo image={cardImages?.__roteiro?.image ?? XCARET_IMAGES.xelHa} className="aspect-[4/5] w-full rounded-md object-cover lg:sticky lg:top-28"/><div><p className="mb-4 text-sm font-bold uppercase tracking-[0.16em] text-primary">Roteiro sugerido · 7 dias / 6 noites</p><ol className="divide-y divide-border border-y border-border">{itinerary.map(([day,title,text]) => <li key={day} className="grid gap-2 py-4 sm:grid-cols-[72px_1fr]"><span className="text-sm font-bold text-primary">{day}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p></div></li>)}</ol><p className="mt-5 text-sm leading-6 text-muted-foreground">Uma inspiração para a sua viagem. A programação será ajustada às suas datas, ao perfil dos viajantes e à disponibilidade das experiências.</p></div></div>
          <div className="mt-8 rounded-md bg-card p-6 md:p-8"><h3 className="text-2xl font-semibold">Quer estender a viagem em Cancún?</h3><p className="mt-3 max-w-3xl text-pretty leading-7 text-muted-foreground">A Ju também pode combinar sua estadia no Xcaret com alguns dias em Cancún, organizando os hotéis e deslocamentos para você aproveitar os dois destinos.</p></div>
        </div></section>

        <section id="duvidas" className="scroll-mt-24 bg-background py-16 md:py-24"><div className={`${contentWidth} max-w-4xl`}><SectionIntro title="Pensando em conhecer o Xcaret? Tire suas primeiras dúvidas."/><Accordion type="single" collapsible className="mt-10 rounded-md border border-border bg-card px-5 md:px-7">{XCARET_FAQ.map(([q,a],index)=><AccordionItem value={`faq-${index}`} key={q}><AccordionTrigger className="min-h-14 text-left text-base hover:no-underline">{q}</AccordionTrigger><AccordionContent className="pr-8 text-[15px] leading-7 text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion></div></section>

        <Closing slots={slots} whatsappNumber={whatsappNumber} />
      </main>
      <AgencyFooter info={info} />
      <a href={agencySiteHref("/#destinos")} className="sr-only">Voltar aos destinos</a>
    </div>
  );
}