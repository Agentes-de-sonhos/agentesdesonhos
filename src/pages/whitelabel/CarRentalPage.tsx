import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { isBagagemServiceLanding, isCurtiServiceLanding, isImmServiceLanding, isMundoServiceLanding, isShoppingServiceLanding } from "@/lib/agencyServiceLandings";
import { ShoppingServiceFaq } from "@/components/agencyServiceLandings/ShoppingServiceFaq";
import { SEO } from "@/components/seo/SEO";
import CarRentalContent, { carRentalQuestions } from "@/components/carRental/CarRentalContent";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { agencySiteHref } from "@/lib/agencyContextLink";

function LiveCarRental({ hostname, hideFaq }: { hostname: string; hideFaq: boolean }) {
  const request = useAgencySiteRequest(hostname);
  return <CarRentalContent preview={false} submit={request.submit} error={request.error} hideFaq={hideFaq} privacyUrl={agencySiteHref("/politicasdeprivacidade")} />;
}

export default function CarRentalPage({ hostname, preview, info }: { hostname: string; preview: boolean; info?: AgencyDomainInfo }) {
  const imm = isImmServiceLanding(hostname);
  const bagagem = isBagagemServiceLanding(hostname);
  const curti = isCurtiServiceLanding(hostname);
  const mundo = isMundoServiceLanding(hostname);
  const homeFaq = imm || bagagem || curti || mundo || isShoppingServiceLanding(hostname);
  return <><SEO title="Locação de carro no Brasil e no exterior" description="Solicite uma cotação de aluguel de carro para o seu roteiro, com orientação para comparar as condições da locação." noindex={preview} />{preview ? <CarRentalContent preview hideFaq={homeFaq} /> : <LiveCarRental hostname={hostname} hideFaq={homeFaq} />}{homeFaq && <ShoppingServiceFaq agencyName={imm ? "IMM Viagens e Turismo" : bagagem ? "Bagagem na Mão" : curti ? "Curti Viagens" : mundo ? "O Mundo em Cores" : undefined} hostname={hostname} info={info} questions={carRentalQuestions} topic="locação de carro" preview={preview} />}</>;
}
