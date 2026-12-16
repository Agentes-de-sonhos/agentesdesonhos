import { futureFlightRows, type FlightSpotlightRow } from "@/lib/immFlightSpotlight";
import { offerInChannel, type PublicOffer } from "@/lib/offers";

export const DREAM_TRIP_PREVIEW_HOST = "briefing-13-v1.preview.local";
export const DREAM_TRIP_OFFICIAL_HOST = "dreamtripviagens.com.br";
export const isDreamTripOfficialHost = (hostname?: string | null) =>
  hostname === DREAM_TRIP_OFFICIAL_HOST || hostname === `www.${DREAM_TRIP_OFFICIAL_HOST}`;
export const isDreamTripSiteHost = (hostname?: string | null) =>
  isDreamTripOfficialHost(hostname) || isDreamTripPreviewHost(hostname);
export const isDreamTripPreviewHost = (hostname?: string | null) => hostname === DREAM_TRIP_PREVIEW_HOST;

/** Dream Trip's independent preview inventory. Never fall back to another agency or RCA. */
export const DREAM_TRIP_OFFERS: readonly PublicOffer[] = [];
export const DREAM_TRIP_FLIGHTS: readonly FlightSpotlightRow[] = [];

export function dreamTripAvailableOffers(offers = DREAM_TRIP_OFFERS, now = Date.now()) {
  return offers.filter(o => o.status === "published" && offerInChannel(o, "ofertas")
    && (!o.publish_at || Date.parse(o.publish_at) <= now)
    && (!o.expires_at || Date.parse(o.expires_at) > now));
}

export function dreamTripAvailableFlights(rows = DREAM_TRIP_FLIGHTS, now = new Date()) {
  return [...futureFlightRows(rows, "nacional", now), ...futureFlightRows(rows, "internacional", now)];
}
