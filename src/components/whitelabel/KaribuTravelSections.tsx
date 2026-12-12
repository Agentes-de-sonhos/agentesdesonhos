import { ArrowRight, Ship } from "lucide-react";
import { Button } from "@/components/ui/button";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { BAGAGEM_DISNEY_MENU } from "@/lib/cruiseShips/disneyAgencyRelease";
import { VILA_GALE_RESORTS } from "@/components/hotel-page/vilaGaleBrasil";

export function KaribuVilaGale({ container, onQuote }: { container: string; onQuote: () => void }) {
  return (
    <section id="vila-gale-brasil" aria-labelledby="karibu-vila-gale-title" className="scroll-mt-32 border-b border-border/60 bg-background py-12 md:py-16">
      <div className={container}>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Hospedagem no Brasil</p>
        <h2 id="karibu-vila-gale-title" className="mt-2 text-3xl font-semibold tracking-tight">Vila Galé no Brasil</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Do Vila Galé Marés, na praia de Guarajuba, ao Vila Galé Angra, na Costa Verde: conheça os seis resorts all-inclusive e escolha onde quer ficar.</p>
        <details className="mt-5 rounded-xl border border-border bg-card px-4 py-3">
          <summary className="cursor-pointer font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Ver os seis resorts all-inclusive</summary>
          <div className="mt-4 grid gap-5 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <ul className="col-span-full grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {VILA_GALE_RESORTS.map(({ hotel }) => (
                <li key={hotel.slug}>
                  <a href={agencySiteHref(`/resorts-brasil/${hotel.slug}`)} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 hover:border-primary">
                    <span><span className="block text-sm font-semibold">{hotel.name}</span><span className="block text-xs text-muted-foreground">{hotel.city} · {hotel.state}</span></span>
                    <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <a href="https://www.vilagale.com/pt-pt/hoteis-brasil/" target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs text-muted-foreground underline underline-offset-4">Fonte: Vila Galé</a>
        </details>
        <Button type="button" onClick={onQuote} className="mt-6 min-h-11">Cotar hospedagem com a Karibu <ArrowRight className="ml-2 size-4" aria-hidden /></Button>
      </div>
    </section>
  );
}

export function KaribuDisneyFleet({ container }: { container: string }) {
  return (
    <section id="cruzeiros-disney" aria-labelledby="karibu-disney-title" className="scroll-mt-32 border-y border-border/60 bg-background py-12 md:py-16">
      <div className={container}>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Cruzeiros em família</p>
        <h2 id="karibu-disney-title" className="mt-2 text-3xl font-semibold tracking-tight">Disney Cruise Line</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Conheça os navios, as experiências a bordo e os roteiros para escolher o cruzeiro que combina com sua viagem.</p>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {BAGAGEM_DISNEY_MENU.children.map(({ label, to }) => (
            <li key={to}>
              <a href={agencySiteHref(to)} className="flex min-h-14 items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-semibold text-foreground transition hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <Ship className="size-4 shrink-0 text-primary" aria-hidden /> <span className="min-w-0 flex-1">{label}</span> <ArrowRight className="size-3 shrink-0 text-primary" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
