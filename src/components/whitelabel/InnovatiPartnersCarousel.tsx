import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel";

const controls = "static h-10 w-10 shrink-0 translate-y-0 border-[#254F87]/25 text-[#254F87] hover:bg-[#254F87]/10 hover:text-[#254F87]";

export function InnovatiPartnersCarousel({ container, partners, agencyName = "Innovati" }: {
  container: string;
  agencyName?: string;
  partners: { name: string; logo: string }[];
}) {
  const [api, setApi] = useState<CarouselApi>();
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    if (!window.matchMedia) return;
    const match = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(match.matches);
    sync();
    match.addEventListener("change", sync);
    return () => match.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!api) return;
    const down = () => setDragging(true);
    const up = () => setDragging(false);
    api.on("pointerDown", down).on("pointerUp", up);
    return () => { api.off("pointerDown", down).off("pointerUp", up); };
  }, [api]);
  useEffect(() => {
    if (!api || paused || hovered || focused || dragging || reduce) return;
    const id = window.setInterval(() => { if (!document.hidden) api.scrollNext(); }, 3500);
    return () => window.clearInterval(id);
  }, [api, paused, hovered, focused, dragging, reduce]);

  return (
    <section id="parceiros" aria-labelledby="innovati-partners-title" className="scroll-mt-28 bg-white">
      <div className={`${container} grid items-center gap-5 py-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10`}>
        <h2 id="innovati-partners-title" className="text-3xl font-semibold leading-tight text-[#254F87]">Parceiros</h2>
        <Carousel setApi={setApi} opts={{ align: "start", loop: true }}
          className="min-w-0" aria-label={`Galeria dos parceiros de ${agencyName}`}
          onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
          <CarouselContent className="-ml-3 touch-pan-y" data-testid="innovati-partner-track">
            {partners.map((partner) => (
              <CarouselItem key={partner.name} className="basis-1/3 pl-3 sm:basis-1/4 xl:basis-1/5">
                <div className="flex h-20 items-center justify-center rounded-xl border border-border/60 bg-white px-1.5 sm:h-24 sm:px-3">
                  <img src={partner.logo} alt={partner.name} loading="lazy"
                    className={`block h-14 w-full object-contain sm:h-[4.25rem] ${partner.name === "Schultz" ? "rounded-lg bg-[#183654] p-2" : ""}`} />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="mt-3 flex justify-end gap-2">
            <CarouselPrevious className={`${controls} left-auto top-auto`} />
            {!reduce && <Button type="button" size="icon" variant="ghost" className="h-10 w-10 shrink-0 rounded-full text-[#254F87]/75 hover:bg-[#254F87]/5 hover:text-[#254F87]"
              aria-label={paused ? "Retomar rotação automática" : "Pausar rotação automática"}
              onClick={() => setPaused((value) => !value)}>
              {paused ? <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden /> : <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />}
            </Button>}
            <CarouselNext className={`${controls} right-auto top-auto`} />
          </div>
        </Carousel>
      </div>
    </section>
  );
}
