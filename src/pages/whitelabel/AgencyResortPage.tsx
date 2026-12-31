import { useCallback, useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { mundoSeoPage } from "@/lib/mundoSeo";
import { HotelDetailsView } from "@/components/hotel-page/HotelDetailsView";
import { getResortPage } from "@/components/hotel-page/resortsCatalog";
import type { HotelPageData, HotelQuoteRequest } from "@/components/hotel-page/types";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { agencySiteHref } from "@/lib/agencyContextLink";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

const fmt = (iso: string) => iso.split("-").reverse().join("/");

function describe(req: HotelQuoteRequest) {
  const kids = req.childrenAges.length;
  const pax = `${req.adults} ${req.adults === 1 ? "adulto" : "adultos"}` +
    (kids ? ` e ${kids} ${kids === 1 ? "criança" : "crianças"} (${req.childrenAges.join(", ")} anos)` : "");
  return { pax, period: `${fmt(req.checkIn)} a ${fmt(req.checkOut)}` };
}

/**
 * Página de resort dentro do site da agência: mesmo modelo visual, porém o
 * pedido de orçamento entra no CRM da agência dona do domínio (o servidor
 * resolve a agência pelo hostname) e dispara as notificações da fila.
 */
export default function AgencyResortPage({ info, slug: slugProp, resolve = getResortPage, backHref = "/resorts-brasil", kind = "Resort" }: {
  info: AgencyDomainInfo; slug?: string;
  resolve?: (slug: string) => HotelPageData | null; backHref?: string; kind?: string;
}) {
  const params = useParams();
  const slug = slugProp ?? params.slug ?? "";
  const hotel = useMemo(() => resolve(slug), [slug, resolve]);
  const { submit } = useAgencySiteRequest(info.hostname);

  useEffect(() => {
    const hotelPath = backHref === "/universal" ? `/universal/hoteis/${slug}` : `${backHref}/${slug}`;
    if (hotel && !mundoSeoPage(info.hostname, hotelPath)) document.title = `${hotel.name} · ${info.agency_name ?? "Resorts"}`;
    window.scrollTo(0, 0);
  }, [hotel, info.agency_name, info.hostname, backHref, slug]);

  /** Serviço, destino e resumo: iguais no pedido avulso e no item da cesta. */
  const tripRequest = useCallback((req: HotelQuoteRequest) => {
    const { pax, period } = describe(req);
    return {
      service_key: "hospedagem",
      service_label: "Hospedagem",
      destination: hotel ? [hotel.name, hotel.city, hotel.state].filter(Boolean).join(" · ") : "",
      summary: `Serviços solicitados: Hospedagem | ${kind}: ${hotel?.name ?? ""} | Período: ${period} | Viajantes: ${pax}`,
    };
  }, [hotel, kind]);

  const onSubmitQuote = useCallback(async (req: HotelQuoteRequest) => {
    if (!hotel) return;
    const base = tripRequest(req);
    const destination = base.destination;
    const res = await submit({
      ...base,
      notes: `Solicitação pela página do ${kind.toLowerCase()} ${hotel.name}.`,
      lead_name: req.contact.name,
      lead_phone: req.contact.whatsapp,
      lead_email: req.contact.email,
      preferred_channel: "WhatsApp",
      best_time: "Qualquer horário",
      consent: true,
      consent_version: "v1",
      details: {
        hotel: hotel.name,
        hotel_slug: hotel.slug,
        destino: destination,
        check_in: req.checkIn,
        check_out: req.checkOut,
        adultos: String(req.adults),
        criancas: String(req.childrenAges.length),
        idades_criancas: req.childrenAges.join(", "),
        tipo_hospedagem: kind,
        servicos: "Hospedagem",
        servicos_keys: "hospedagem",
      },
    });
    if ("error" in res) throw new Error("Não foi possível enviar agora. Tente novamente.");
  }, [hotel, submit, kind, tripRequest]);

  const whatsappUrl = useCallback((req: HotelQuoteRequest) => {
    const digits = (info.phone ?? "").replace(/\D/g, "");
    if (digits.length < 10 || !hotel) return null;
    const phone = digits.startsWith("55") ? digits : `55${digits}`;
    const { pax, period } = describe(req);
    const text = `Olá! Acabei de solicitar um orçamento para o ${hotel.name}, de ${period}, para ${pax}.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }, [hotel, info.phone]);

  return (
    <div className="bg-background px-4 py-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        {hotel ? (
          <HotelDetailsView hotel={hotel} onSubmitQuote={onSubmitQuote} quoteWhatsappUrl={whatsappUrl} quoteTripRequest={tripRequest} />
        ) : (
          <p className="py-20 text-center text-muted-foreground">
            {kind} não encontrado. <a href={agencySiteHref(backHref)} className="text-primary underline">Ver todos</a>
          </p>
        )}
      </div>
    </div>
  );
}
