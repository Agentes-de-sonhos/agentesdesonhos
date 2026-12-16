import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { agencySiteHref } from "@/lib/agencyContextLink";

export const DREAM_TRIP_TESTIMONIALS_PATH = "/depoimentos";
const testimonials = [
  { image: "primeiro-voo", text: "Lucas e Paloma, queremos agradecer por nos ajudar em todos os momentos da viagem. Foi a nossa primeira de muitas! Pegamos um pouco de chuva mas nem por isso deixamos de curtir, foi incrível e as meninas amaram viajar de avião pela primeira vez." },
  { image: "vitoria", text: "Oi Lucas, tudo bem? Quero te agradecer pelo excelente atendimento e dedicação em organizar minha viagem para Vitória. Gostei muito da sua atenção aos detalhes, da agilidade em trazer as opções e do cuidado em deixar tudo bem alinhado. Isso faz toda a diferença e me deixa muito mais tranquila e confiante com a viagem. Parabéns pelo profissionalismo e obrigada mais uma vez pelo suporte!" },
  { image: "hotel-e-passeios", text: "Lucas, passando somente para agradecer e dizer que deu tudo certo nos passeios e hotel, hotel superou as expectativas, entregou muito mais do que esperávamos, tudo impecável, obrigada." },
  { image: "recife", text: "Boa tarde, Lucas! Só pra dizer que peguei meu kit hoje e adorei! Muito obrigada!!! Muito sucesso pra você! A viagem pro Recife foi maravilhosa! Ano que vem vamos repetir com outro destino!!" },
] as const;

const imageSrc = (image: string) => `/dream-trip/depoimentos/${image}.webp`;

export function DreamTripTestimonials({ full = false }: { full?: boolean }) {
  const Heading = full ? "h1" : "h2";
  const [active, setActive] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const review = active === null ? undefined : testimonials[active];
  function move(delta: number) {
    setActive(i => i === null ? i : (i + delta + testimonials.length) % testimonials.length);
  }
  return (
    <section id="depoimentos" aria-labelledby="dream-testimonials-title" className="scroll-mt-24 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20">
        {full && <a href={agencySiteHref("/#depoimentos")} className="mb-6 inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline"><ArrowLeft size={16} aria-hidden /> Voltar ao início</a>}
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#691446]"><MessageSquareQuote size={16} aria-hidden /> Depoimentos de clientes</p>
          <Heading id="dream-testimonials-title" className="mt-3 text-3xl font-semibold md:text-4xl">Histórias de quem viajou com a Dream Trip</Heading>
          <p className="mt-4 text-muted-foreground">Mensagens que nossos clientes compartilharam pelo WhatsApp. Deslize para ver mais ou toque na imagem para ampliar.</p>
        </div>
        <Carousel opts={{ align: "start" }} aria-label="Carrossel de depoimentos" className="mt-8">
          <CarouselContent className="touch-pan-y">
            {testimonials.map((item, i) => (
              <CarouselItem key={item.image} className="basis-[88%] sm:basis-1/2 lg:basis-1/3">
                <button type="button" aria-haspopup="dialog" aria-label={`Ampliar depoimento ${i + 1}`}
                  onClick={(e) => { opener.current = e.currentTarget; setActive(i); }}
                  className="group relative block h-[clamp(15rem,60vw,20rem)] w-full overflow-hidden rounded-2xl border border-border bg-[#faf8f9] hover:border-[#691446] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#691446]">
                  <img src={imageSrc(item.image)} alt={item.text} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 block h-full w-full object-contain p-2.5 sm:p-3" />
                  <span aria-hidden="true" className="absolute bottom-3 right-3 grid size-8 place-items-center rounded-full bg-white/95 text-[#691446] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand className="size-4" />
                  </span>
                </button>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="mt-4 flex justify-end gap-2">
            <CarouselPrevious type="button" aria-label="Depoimentos anteriores" className="static size-10 translate-y-0" />
            <CarouselNext type="button" aria-label="Próximos depoimentos" className="static size-10 translate-y-0" />
          </div>
        </Carousel>
        {!full && <Button asChild className="mt-5"><a href={agencySiteHref(DREAM_TRIP_TESTIMONIALS_PATH)}>Ver todos os depoimentos <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></a></Button>}
      </div>
      <Dialog open={active !== null} onOpenChange={open => { if (!open) setActive(null); }}>
        <DialogContent className="max-h-[94dvh] w-[calc(100%-1rem)] max-w-4xl gap-3 overflow-y-auto rounded-2xl p-3 pt-11 sm:p-5 sm:pt-11"
          onCloseAutoFocus={e => { e.preventDefault(); opener.current?.focus(); }}
          onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); move(e.key === "ArrowLeft" ? -1 : 1); } }}>
          <DialogTitle className="sr-only">Depoimento ampliado</DialogTitle>
          <DialogDescription className="sr-only">Mensagem de cliente no WhatsApp</DialogDescription>
          {review && <img src={imageSrc(review.image)} alt={review.text} className="mx-auto block max-h-[75dvh] w-full rounded-xl object-contain" />}
          <div className="flex items-center justify-center gap-4">
            <Button type="button" variant="outline" size="icon" className="size-10 rounded-full" aria-label="Depoimento anterior" onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden /></Button>
            <span className="min-w-10 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">{active === null ? "" : `${active + 1} / ${testimonials.length}`}</span>
            <Button type="button" variant="outline" size="icon" className="size-10 rounded-full" aria-label="Próximo depoimento" onClick={() => move(1)}><ChevronRight size={18} aria-hidden /></Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
