import { SEO } from "@/components/seo/SEO";
import CarRentalContent from "@/components/carRental/CarRentalContent";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { agencySiteHref } from "@/lib/agencyContextLink";

function LiveCarRental({ hostname }: { hostname: string }) {
  const request = useAgencySiteRequest(hostname);
  return <CarRentalContent preview={false} submit={request.submit} error={request.error} privacyUrl={agencySiteHref("/politicasdeprivacidade")} />;
}

export default function CarRentalPage({ hostname, preview }: { hostname: string; preview: boolean }) {
  return <><SEO title="Locação de carro no Brasil e no exterior" description="Solicite uma cotação de aluguel de carro para o seu roteiro, com orientação para comparar as condições da locação." noindex={preview} />{preview ? <CarRentalContent preview /> : <LiveCarRental hostname={hostname} />}</>;
}
