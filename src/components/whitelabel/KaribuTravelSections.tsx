import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Ship } from "lucide-react";
import { Button } from "@/components/ui/button";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { BAGAGEM_DISNEY_MENU } from "@/lib/cruiseShips/disneyAgencyRelease";
import { VILA_GALE_RESORTS } from "@/components/hotel-page/vilaGaleBrasil";
import { VILA_GALE_BRAND_IMAGE } from "@/lib/vilaGaleResortBrand";
import { AgencyQuoteJourney } from "@/components/whitelabel/AgencyQuoteJourney";

// Use only already-published photos from the shared official resort catalog.
const VILA_GALE_HOME_PHOTO: Readonly<Record<string, number>> = {
  "vila-gale-angra": 0, "vila-gale-cabo": 1, "vila-gale-cumbuco": 0,
  "vila-gale-mares": 1, "vila-gale-touros": 0, "vila-gale-alagoas": 0,
};

const VILA_GALE_QUOTE_OPTIONS = VILA_GALE_RESORTS.map(({ hotel, uf }) => `${hotel.name} — ${hotel.city} · ${uf}`);
const VILA_GALE_QUOTE_DEFAULTS = { tipo_hospedagem: "Resort", regime: "All inclusive" };

export function KaribuVilaGale({ container, hostname, agencyName }: { container: string; hostname: string; agencyName: string }) {
  const [active, setActive] = useState(0);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const count = VILA_GALE_RESORTS.length;
  const { hotel, uf } = VILA_GALE_RESORTS[active];
  const photo = hotel.photos[VILA_GALE_HOME_PHOTO[hotel.slug] ?? 0] ?? hotel.photos[0];
  const move = (step: number) => setActive(index => (index + step + count) % count);
  return (
    <section id="vila-gale-brasil" aria-labelledby="karibu-vila-gale-title" className="scroll-mt-32 border-b border-border/60 bg-background py-12 md:py-16">
      <div className={container}>
        <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-12">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Resorts all-inclusive</p>
            <h2 id="karibu-vila-gale-title" className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Vila Galé no Brasil</h2>
            <div className="mt-4 max-w-prose space-y-4 text-base leading-relaxed text-muted-foreground">
              <p>Fundada em Portugal em 1986, a Vila Galé abriu seu primeiro hotel no Algarve, em 1988. A rede chegou ao Brasil pelo Ceará e hoje tem resorts que vão da Costa Verde, em Angra dos Reis, ao litoral do Nordeste.</p>
              <p>Num resort all-inclusive, refeições e bebidas previstas na diária ajudam a planejar o orçamento e deixam mais tempo para aproveitar a viagem. São seis destinos com paisagens e estruturas diferentes. A Karibu ajuda você a comparar o que cada resort inclui e a escolher o que combina com a sua família.</p>
            </div>
            <Button type="button" onClick={() => setQuoteOpen(true)} className="mt-6 min-h-11 max-w-full whitespace-normal text-left">Cotar hospedagem com a Karibu <ArrowRight className="ml-2 size-4 shrink-0" aria-hidden /></Button>
          </div>
          <div className="min-w-0">
            <div role="region" aria-roledescription="carrossel" aria-label="Resorts Vila Galé" className="min-w-0">
              <article id="karibu-vila-gale-card" className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-card">
                {photo && <img key={photo.url} src={photo.url} alt={photo.alt} loading="lazy" decoding="async" width={640} height={360} className="aspect-video w-full bg-muted object-cover" />}
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-3 bg-white p-4 sm:gap-5">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{hotel.city} · {uf}</p>
                    <h3 className="mt-1 font-semibold leading-snug">{hotel.name}</h3>
                    <a href={agencySiteHref(`/resorts-brasil/${hotel.slug}`)} aria-label={`Ver mais sobre o hotel: ${hotel.name}`} className="mt-2 inline-flex min-h-11 max-w-full items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                      Ver mais sobre o hotel <ArrowRight className="size-4 shrink-0" aria-hidden />
                    </a>
                  </div>
                  <img data-karibu-vila-gale-logo src={VILA_GALE_BRAND_IMAGE} alt="Logotipo Vila Galé" loading="lazy" decoding="async" className="h-12 w-[4.25rem] shrink-0 object-contain object-right-bottom sm:h-[4.75rem] sm:w-32" />
                </div>
              </article>
              <div className="mt-3 flex items-center justify-between gap-2">
                <Button type="button" variant="outline" aria-label="Resort anterior" aria-controls="karibu-vila-gale-card" className="min-h-11 gap-1 px-2 sm:px-3" onClick={() => move(-1)}>
                  <ChevronLeft className="size-4 shrink-0" aria-hidden /> Anterior
                </Button>
                <p aria-live="polite" aria-atomic="true" className="shrink-0 text-center text-sm font-medium tabular-nums text-muted-foreground">
                  {active + 1} de {count}<span className="sr-only">: {hotel.name}</span>
                </p>
                <Button type="button" variant="outline" aria-label="Próximo resort" aria-controls="karibu-vila-gale-card" className="min-h-11 gap-1 px-2 sm:px-3" onClick={() => move(1)}>
                  Próximo <ChevronRight className="size-4 shrink-0" aria-hidden />
                </Button>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Fotos: Acervo oficial Vila Galé.</p>
          </div>
        </div>
      </div>
      <AgencyQuoteJourney hostname={hostname} agencyName={agencyName} open={quoteOpen} onOpenChange={setQuoteOpen} primaryService="hospedagem" quickValues={VILA_GALE_QUOTE_DEFAULTS} resortChoices={VILA_GALE_QUOTE_OPTIONS} />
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
