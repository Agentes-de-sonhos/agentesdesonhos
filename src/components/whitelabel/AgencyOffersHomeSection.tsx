import { isJeOfficialHost } from "@/lib/jeViagensReview";
import { isSharedRcaPreview, isViajeRcaHost } from "@/lib/agencySharedRcaShowcase";
import { isMundoSeoHost } from "@/lib/mundoSeo";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OfferCard, usePublicOffers } from "@/pages/whitelabel/AgencyOffersPage";
import { offerInChannel } from "@/lib/offers";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { usesSiteStandard } from "@/lib/siteStandard";
import { isImmHostname } from "@/lib/agencyDomains";
import { hasReplicatedOffersHome } from "@/lib/offerReplicaPresentation";
import { isKaribuServiceLanding } from "@/lib/agencyServiceLandings";
import { agencyContextHref, agencySiteHref } from "@/lib/agencyContextLink";

/** Ofertas que a Karibu pediu para abrir a vitrine da home, na ordem escolhida. */
const KARIBU_FIRST_SLUGS = [
  "dubai-sob-o-ceu-das-arabias-2027",
  "vila-gale-mares-guarajuba-janeiro-2027",
];
const KARIBU_RCA_CARNIVAL_SLUGS = new Set([
  "carnaval-2027-gramado", "carnaval-2027-bonito", "carnaval-2027-foz-do-iguacu",
  "carnaval-2027-jericoacoara", "carnaval-2027-buenos-aires", "carnaval-2027-santiago-do-chile",
]);

export function AgencyOffersHomeSection({ hostname, container }: { hostname: string; container: string }) {
  const { data = [], isLoading, isError } = usePublicOffers(hostname);
  const replica = hasReplicatedOffersHome(hostname);
  // O padrão compartilhado só exibe ofertas publicadas e dentro da validade.
  const standard = usesSiteStandard(resolveSiteProfile(hostname).key);
  const karibu = isKaribuServiceLanding(hostname);
  const useImmStyle = isImmHostname(hostname) || replica || karibu || isSharedRcaPreview(hostname) || isViajeRcaHost(hostname) || isJeOfficialHost(hostname);
  const eligible = data.filter((offer) => offerInChannel(offer, "ofertas")
    && (!(replica || standard) || (offer.status === "published"
      && (!offer.expires_at || Date.parse(offer.expires_at) > Date.now()))));
  // Preserve catalogue order within each group; never pull offers from another domain.
  const karibuFirst = karibu ? KARIBU_FIRST_SLUGS.flatMap((slug) => eligible.filter((offer) => offer.slug === slug)) : [];
  const karibuRest = eligible.filter((offer) => !karibuFirst.includes(offer));
  const prioritized = karibu ? [
    ...karibuFirst,
    ...karibuRest.filter(({ slug }) => KARIBU_RCA_CARNIVAL_SLUGS.has(slug)),
    ...karibuRest.filter(({ slug }) => !KARIBU_RCA_CARNIVAL_SLUGS.has(slug)),
  ] : eligible;
  const offers = prioritized.slice(0, 3);
  return (
    <section id="ofertas" className="wl-soft-gradient scroll-mt-24">
      <div className={`${container} py-14 md:py-24`}>
        <p className="wl-kicker text-xs font-semibold uppercase text-primary">OPORTUNIDADES</p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-foreground md:text-4xl">Ofertas selecionadas</h2>
        <p className="mt-4 text-muted-foreground">Encontre sua próxima viagem entre as oportunidades selecionadas pela nossa equipe.</p>
        {isLoading ? <p className="mt-8 text-muted-foreground">Carregando ofertas…</p> : isError ? (
          <p className="mt-8 text-muted-foreground">Não foi possível carregar as ofertas agora. Tente novamente mais tarde.</p>
        ) : offers.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => <OfferCard key={offer.slug} offer={offer} creditBelow={isMundoSeoHost(hostname)} creditOnPhoto={useImmStyle} fixedDeparture={useImmStyle} largeServiceIcons={useImmStyle} feesNotice={karibu} href={agencyContextHref(`/ofertas/${offer.slug}`)} />)}
          </div>
        ) : <p className="mt-8 text-muted-foreground">Novas ofertas em breve.</p>}
        {offers.length > 0 && <Button asChild size="lg" className="mt-8"><a href={agencySiteHref("/ofertas")}>Ver todas as ofertas <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></a></Button>}
      </div>
    </section>
  );
}