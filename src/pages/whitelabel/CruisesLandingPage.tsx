import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { isBagagemServiceLanding, isCurtiServiceLanding, isImmServiceLanding, isMundoServiceLanding, isShoppingServiceLanding } from "@/lib/agencyServiceLandings";
import { ShoppingServiceFaq } from "@/components/agencyServiceLandings/ShoppingServiceFaq";
import { SEO } from "@/components/seo/SEO";
import CruisesContent, { cruiseQuestions } from "@/components/cruisesLanding/CruisesContent";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { agencySiteHref } from "@/lib/agencyContextLink";

function LiveCruises({ hostname, hideFaq }: { hostname: string; hideFaq: boolean }) {
  const request = useAgencySiteRequest(hostname);
  return <CruisesContent preview={false} submit={request.submit} error={request.error} hideFaq={hideFaq} privacyUrl={agencySiteHref("/politicasdeprivacidade")} />;
}

/** /cruzeiros: página geral de cruzeiros, no mesmo modelo de locação de carro e seguro viagem. */
export default function CruisesLandingPage({ hostname, preview, info }: { hostname: string; preview: boolean; info?: AgencyDomainInfo }) {
  const imm = isImmServiceLanding(hostname);
  const bagagem = isBagagemServiceLanding(hostname);
  const curti = isCurtiServiceLanding(hostname);
  const mundo = isMundoServiceLanding(hostname);
  const homeFaq = imm || bagagem || curti || mundo || isShoppingServiceLanding(hostname);
  return <><SEO title="Cruzeiros no Brasil e no exterior" description="Solicite uma cotação de cruzeiro com orientação para escolher o navio, o roteiro e a cabine ideais para a sua viagem." noindex={preview} />{preview ? <CruisesContent preview hideFaq={homeFaq} /> : <LiveCruises hostname={hostname} hideFaq={homeFaq} />}{homeFaq && <ShoppingServiceFaq agencyName={imm ? "IMM Viagens e Turismo" : bagagem ? "Bagagem na Mão" : curti ? "Curti Viagens" : mundo ? "O Mundo em Cores" : undefined} hostname={hostname} info={info} questions={cruiseQuestions} topic="cruzeiros" preview={preview} />}</>;
}
