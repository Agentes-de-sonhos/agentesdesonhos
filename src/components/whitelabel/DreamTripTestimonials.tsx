import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Expand, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { agencySiteHref } from "@/lib/agencyContextLink";

export const DREAM_TRIP_TESTIMONIALS_PATH = "/depoimentos";
const testimonials = [
  { title: "O primeiro voo em família", image: "primeiro-voo", text: "Lucas e Paloma, queremos agradecer por nos ajudar em todos os momentos da viagem. Foi a nossa primeira de muitas! Pegamos um pouco de chuva mas nem por isso deixamos de curtir, foi incrível e as meninas amaram viajar de avião pela primeira vez." },
  { title: "Uma viagem a Vitória", image: "vitoria", text: "Oi Lucas, tudo bem? Quero te agradecer pelo excelente atendimento e dedicação em organizar minha viagem para Vitória. Gostei muito da sua atenção aos detalhes, da agilidade em trazer as opções e do cuidado em deixar tudo bem alinhado. Isso faz toda a diferença e me deixa muito mais tranquila e confiante com a viagem. Parabéns pelo profissionalismo e obrigada mais uma vez pelo suporte!" },
  { title: "Hospedagem e passeios", image: "hotel-e-passeios", text: "Lucas, passando somente para agradecer e dizer que deu tudo certo nos passeios e hotel, hotel superou as expectativas, entregou muito mais do que esperávamos, tudo impecável, obrigada." },
  { title: "Uma viagem a Recife", image: "recife", text: "Boa tarde, Lucas! Só pra dizer que peguei meu kit hoje e adorei! Muito obrigada!!! Muito sucesso pra você! A viagem pro Recife foi maravilhosa! Ano que vem vamos repetir com outro destino!!" },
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
          <p className="mt-4 text-muted-foreground">Mensagens que nossos clientes compartilharam pelo WhatsApp. Toque em um depoimento para ler a mensagem completa.</p>
        </div>
        <ul className={full ? "mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" : "mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible"}>
          {testimonials.map((item, i) => (
            <li key={item.image} className={full ? "min-w-0" : "w-[78%] max-w-80 shrink-0 snap-start md:w-auto md:max-w-none"}>
              <button type="button" aria-haspopup="dialog" aria-label={`Ampliar depoimento: ${item.title}`}
                onClick={(e) => { opener.current = e.currentTarget; setActive(i); }}
                className="group h-full w-full overflow-hidden rounded-2xl border border-border bg-white text-left transition hover:border-[#691446] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#691446]">
                <div className="grid h-44 place-items-center bg-[#f9f6f8] p-3 sm:h-48">
                  <img src={imageSrc(item.image)} alt="" loading="lazy" decoding="async" className="max-h-full w-full rounded-lg object-contain" />
                </div>
                <span className="flex min-h-16 items-center justify-between gap-2 border-t border-border/60 px-4 py-3 text-sm font-semibold">
                  {item.title}<Expand className="h-4 w-4 shrink-0 text-[#691446]" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {!full && <Button asChild className="mt-5"><a href={agencySiteHref(DREAM_TRIP_TESTIMONIALS_PATH)}>Ver todos os depoimentos <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></a></Button>}
      </div>
      <Dialog open={active !== null} onOpenChange={open => { if (!open) setActive(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto p-4 sm:p-6"
          onCloseAutoFocus={e => { e.preventDefault(); opener.current?.focus(); }}
          onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); move(e.key === "ArrowLeft" ? -1 : 1); } }}>
          <DialogTitle className="pr-7">{review?.title}</DialogTitle>
          <DialogDescription aria-live="polite">Mensagem de cliente no WhatsApp · {active === null ? "" : `${active + 1} de ${testimonials.length}`}</DialogDescription>
          {review && <img src={imageSrc(review.image)} alt="Captura da mensagem; versão em texto disponível abaixo" className="mx-auto max-h-[57dvh] w-full rounded-xl object-contain" />}
          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="outline" size="sm" onClick={() => move(-1)}><ChevronLeft size={16} aria-hidden /> Anterior</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => move(1)}>Próximo <ChevronRight size={16} aria-hidden /></Button>
          </div>
          <details key={review?.image} className="rounded-xl border border-border p-3 text-sm">
            <summary className="cursor-pointer font-medium">Ler como texto</summary>
            <p className="mt-3 leading-relaxed text-muted-foreground">{review?.text}</p>
          </details>
        </DialogContent>
      </Dialog>
    </section>
  );
}
