import { formatOfferPrice, isProvenPromotion, offerExcludesBoardingFeesAndTaxes, offerPricing, type PublicOffer } from "@/lib/offers";

/** Shared by both offer cards and the detail view. */
export function OfferPublicPrice({ offer, size = "card", cashDiscount = false, feesNotice = false }: { offer: PublicOffer; size?: "card" | "detail"; cashDiscount?: boolean; feesNotice?: boolean }) {
  const pricing = offerPricing(offer, { cashDiscount });
  const detail = size === "detail";
  if (!pricing.headline) {
    return <p className={detail ? "text-xl font-semibold text-foreground" : "text-sm font-semibold text-foreground"}>Solicite uma cotação</p>;
  }
  return (
    <div>
      <p className={detail ? "text-xs text-muted-foreground" : "text-[11px] text-muted-foreground"}>A partir de</p>
      {detail && isProvenPromotion(offer) && (
        <p className="text-sm text-muted-foreground line-through">{formatOfferPrice(offer.compare_at_price, offer.currency)}</p>
      )}
      <p className={detail ? "text-3xl font-bold leading-tight text-foreground" : "text-xl font-bold leading-tight text-foreground"}>
        {pricing.headline}
      </p>
      {pricing.cashLine && <p className={detail ? "mt-1 text-sm font-medium text-foreground" : "mt-0.5 text-xs font-medium text-foreground"}>{pricing.cashLine}</p>}
      {pricing.basis && <p className="mt-0.5 text-xs text-muted-foreground">{pricing.basis}</p>}
      {pricing.installmentsLabel && <p className={detail ? "mt-1 text-sm font-medium text-primary" : "mt-0.5 text-xs font-medium text-primary"}>{pricing.installmentsLabel}</p>}
      {pricing.totalNote && <p className="mt-0.5 text-xs text-muted-foreground">{pricing.totalNote}</p>}
      {/* Opt-in por agência: no cartão, o aviso de taxas fica junto do preço. */}
      {!detail && feesNotice && offerExcludesBoardingFeesAndTaxes(offer.price_note) && (
        <p className="mt-1 text-xs font-medium text-foreground">+ taxas de embarque e impostos (consulte)</p>
      )}
      {detail && pricing.priceNote && <p className="mt-1 text-xs text-muted-foreground">{pricing.priceNote}</p>}
    </div>
  );
}
