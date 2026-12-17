import { getQuoteOptionLabel } from "@/lib/quoteOptionLabel";
import { useAgencyStartupContent } from "@/components/public/PublicAgencyStartup";
import { isInfoOnlyService, countCommercialServices } from "@/lib/quoteInfoOnly";
import { ModernQuoteShell } from "@/components/quote/modern/ModernQuoteShell";
import { isModernQuotePreview } from "@/lib/quoteModernPreview";
import { ModernFlightTickets } from "@/components/quote/modern/ModernFlightTickets";
import { hotelRefundLabel } from "@/lib/hotelRefundPolicy";
import { getHotelRateChoice, hotelRates, mealPlanLabel, setHotelRateChoice, subscribeHotelRateChoice } from "@/lib/hotelRates";
import { useState, useEffect, useRef } from "react";
import { setOgMeta, GENERIC_PUBLIC_META } from "@/lib/ogMeta";
import { useToolSharePreview } from "@/lib/toolSharePreview";
import { useParams } from "react-router-dom";
import { usePublicQuote } from "@/hooks/useQuotes";
import { buildQuoteSectionLayout, visibleSectionGroups, sectionIconKindForGroup, type SectionIconKind } from "@/lib/quoteSections";
import { PublicSectionAccordion } from "@/components/quote/PublicSectionAccordion";
import { ORCAMENTO_DOMAIN } from "@/lib/orcamento-domain";

import { normalizePublicLocale, resolvePublicLocale, formatPublicDate, formatPublicShortDate, formatPublicLongDate, formatPublicNumber, pluralize, type PublicLocale, DEFAULT_PUBLIC_LOCALE } from "@/i18n/publicMaterials/locale";
import { translateQuote } from "@/i18n/publicMaterials/quote";
import { Loader2, MapPin, Calendar, Users, Plane, PlaneTakeoff, PlaneLanding, Hotel, Car, ArrowRightLeft, Ticket, Shield, Ship, Package, Briefcase, CreditCard, Tag, ChevronDown, Map, FileText, Image as ImageIcon, FileSpreadsheet, FileType, Download, Paperclip, Eye, Sparkles, Moon, HeartHandshake, Headphones, ShieldCheck, Compass, Award, MessageCircle, Clock, BedDouble, UtensilsCrossed, CheckCircle2, Check, AlertTriangle, ArrowRight, TramFront, Wallet, ChevronsRight, Layers, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Quote, QuoteService, ServiceType } from "@/types/quote";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AgentProfile } from "@/hooks/useAgentProfile";
import { ServiceImageCarousel } from "@/components/quote/ServiceImageCarousel";
import { AgencyBrandLoader, useBrandLoaderHold } from "@/components/public/AgencyBrandLoader";
import { useResolvedServiceImage } from "@/components/shared/ResolvedServiceImage";
import { resolveServicePlaceId } from "@/lib/serviceImages";
import { extractServicePaymentConfig, extractFlightFeeInfo, getServicePaymentDisplay, getRoomPaymentSimulation, calculateServicePayment } from "@/lib/servicePayment";
import { formatQuoteCurrency, getQuoteCurrencyInfo, getCurrencySymbol, type QuoteCurrency } from "@/lib/quoteCurrency";
import { formatPaymentMethodsInline } from "@/lib/paymentMethods";
import { DestinationIntroPublic } from "@/components/quote/DestinationIntroPublic";
import { PublicDocumentViewer } from "@/components/quote/PublicDocumentViewer";
import { cn } from "@/lib/utils";
import { canPreviewInline, SIGNED_URL_TTL_SECONDS, displayDocumentName, resolveDocumentPreviewKind } from "@/lib/publicDocumentViewer";
import { BrandText } from "@/components/ui/brand-text";
import { FormattedText } from "@/components/ui/formatted-text";
import { isRichHotelRoomDescription } from "@/lib/quoteHotelRoomDescription";
import { descriptionToPlainText } from "@/lib/richDescription";
import { splitFlightLegs } from "@/lib/flightSegments";
import { resolveWhatsIncludedItems, effectiveIncludedIconId } from "@/lib/whatsIncluded";
import { includedIconComponent, includedIconLabel, sanitizeIncludedIconId } from "@/lib/includedIcons";
import { resolveSignatureContact, buildWhatsAppUrl } from "@/lib/commercialSignature";
import { PublicInvestmentSummary } from "@/components/quote/PublicInvestmentSummary";
import CruiseItineraryTimeline from "@/components/quote/CruiseItineraryTimeline";
import CruiseCabinOptions from "@/components/quote/CruiseCabinOptions";
import ShipVideoEmbed from "@/components/quote/ShipVideoEmbed";
import { normalizeCruiseCabins, cabinOptionLabel } from "@/lib/cruiseCabins";
import { buildPassengerLabel, buildServicePassengerLabel } from "@/lib/quotePassengers";
import { formatCompositionLabel, readCompositionCounts } from "@/lib/attractionFareComposition";
import {
  computeExtrasTotal,
  computeExtraAmount,
  ENTRY_EXTRA_TYPE_LABELS,
  type QuoteEntryExtra,
} from "@/lib/quoteEntryExtras";
import {
  getEffectiveQuoteTotal,
  hidesIndividualAmounts,
  isPerPersonPricing,
} from "@/lib/quotePricing";
import { buildServicePaymentConditions } from "@/lib/servicePaymentConditions";

import { usesPerServicePaymentBlocks } from "@/lib/quoteInvestmentDisplay";

import { BookingCartProvider, useBookingCart } from "@/components/quote/booking/BookingCartContext";
import { BookingCartLauncher } from "@/components/quote/booking/BookingCartLauncher";
import { BookingCartDialog } from "@/components/quote/booking/BookingCartDialog";
import { BookingCartCta } from "@/components/quote/booking/BookingCartCta";
import { InlineBookingAction } from "@/components/quote/booking/InlineBookingAction";
import { useAgencyBrandTheme } from "@/lib/useAgencyBrandTheme";
import { agencyBrandInputFromProfile, brandThemeStyle, pickBrandProfile } from "@/lib/brandTheme";
import { resolvePublicAgencyUserId, usePublicAgencyBrand } from "@/lib/usePublicAgencyBrand";
import { publicAirportText } from "@/lib/airportDisplay";

// Descrição/observações dos serviços: 6% da terciária sobre branco (todas as agências).
const SERVICE_NOTE_BOX_STYLE = { background: "color-mix(in srgb, var(--brand-tertiary, #f4f4f5) 6%, #ffffff)" } as const;
import { AirlineLogo } from "@/components/shared/AirlineLogo";

function getServiceLabel(service: QuoteService): string {
  if (service.service_type === "other") {
    const customTitle = (service.service_data as any)?.custom_title?.trim();
    if (customTitle) return customTitle;
  }
  const key = `svc_${service.service_type}` as any;
  return t(key) || t("svc_default");
}

const SERVICE_ICONS: Record<ServiceType, React.ReactNode> = {
  flight: <Plane className="h-5 w-5" />, hotel: <Hotel className="h-5 w-5" />,
  car_rental: <Car className="h-5 w-5" />, transfer: <ArrowRightLeft className="h-5 w-5" />,
  attraction: <Ticket className="h-5 w-5" />, insurance: <Shield className="h-5 w-5" />,
  cruise: <Ship className="h-5 w-5" />, rail_transport: <TramFront className="h-5 w-5" />, circuit: <Map className="h-5 w-5" />, other: <Package className="h-5 w-5" />,
};

function getServiceIcon(service: QuoteService): React.ReactNode {
  if (service.service_type !== "other") return SERVICE_ICONS[service.service_type as ServiceType] || SERVICE_ICONS.other;
  const iconId = sanitizeIncludedIconId((service.service_data as any)?.icon_id);
  if (!iconId) return SERVICE_ICONS.other;
  const Icon = includedIconComponent(iconId);
  return <Icon className="h-5 w-5" aria-hidden="true" />;
}

/** Ícone do cabeçalho de cada seção: segue o tipo de serviço do grupo. */
const SECTION_ICONS: Record<SectionIconKind, LucideIcon> = {
  flight: Plane, hotel: Hotel, car_rental: Car, transfer: ArrowRightLeft,
  attraction: Ticket, insurance: Shield, cruise: Ship, rail_transport: TramFront,
  circuit: Map, other: Layers, layers: Layers,
};

/**
 * Cabeçalho do serviço no orçamento WEB: mantém o degradê histórico do
 * sistema, agora entre as cores primária e secundária da agência. Texto e
 * controles usam a cor configurada para leitura sobre a secundária; o
 * pictograma fica sobre uma pastilha branca, padrão para todas as agências.
 */
const SERVICE_HEADER_STYLE: React.CSSProperties = {
  background: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-secondary) 100%)",
  color: "var(--brand-on-secondary, hsl(var(--primary-foreground)))",
};

// Pastilha do ícone do título de cada serviço: fundo branco padrão para todas
// as agências (o PDF já usava branco); a cor da marca segue nas bordas e no
// degradê do cabeçalho.
const SERVICE_ICON_STYLE: React.CSSProperties = {
  background: "#ffffff",
  color: "#000000",
};

const SERVICE_COLORS: Record<ServiceType, string> = {
  // Unified agency-theme: every service inherits the agency primary color.
  // Differentiation comes from icon + content, not color.
  flight: "",
  hotel: "",
  car_rental: "",
  transfer: "",
  attraction: "",
  insurance: "",
  cruise: "",
  rail_transport: "",
  circuit: "",
  other: "",
};

let quoteCurrency: QuoteCurrency = 'BRL';
// Locale dos materiais públicos (definido pela agência); módulo-level seguindo
// o mesmo padrão já usado por `quoteCurrency` acima.
let publicLocale: PublicLocale = DEFAULT_PUBLIC_LOCALE;
const t = (key: Parameters<ReturnType<typeof translateQuote>>[0], vars?: Record<string, string | number>) => translateQuote(publicLocale)(key, vars);

function formatCurrency(value: number, currency?: QuoteCurrency) {
  return formatQuoteCurrency(value, currency ?? quoteCurrency, publicLocale);
}

function formatLabel(value: string) {
  if (!value) return value;
  return value.replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase());
}

function parseLocalDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDate(dateStr: string) {
  try { return formatPublicLongDate(dateStr, publicLocale) || dateStr; } catch { return dateStr; }
}

function formatDateShort(dateStr: string) {
  try { return formatPublicShortDate(dateStr, publicLocale) || dateStr; } catch { return dateStr; }
}

function getServiceSummary(service: QuoteService): string {
  const data = service.service_data as any;
  switch (service.service_type) {
    case "flight": return `${data.airline} | ${data.origin_city} → ${data.destination_city}`;
    case "hotel": return `${data.hotel_name} — ${data.city}`;
    case "car_rental": return `${data.car_model?.trim() ? `${data.car_model.trim()} | ` : ""}${carTypeLabel(data.car_type)} | ${data.days} ${pluralize(publicLocale, data.days || 1, { one: t("dailyRateOne"), other: t("dailyRateOther") })}`;
    case "transfer": return `${data.transfer_type === "round_trip" ? t("roundTrip") : data.transfer_type === "arrival" ? t("chegada") : t("saida")} — ${data.location}`;
    case "attraction": return [data.product_name, data.ticket_type].filter(Boolean).join(" | ") || data.name;
    case "insurance": return data.provider;
    case "cruise": return `${data.ship_name} — ${data.route}`;
    case "rail_transport": return `${data.origin_city || ""} → ${data.destination_city || ""}`;
    case "circuit": return data.circuit_name || t("svc_circuit");
    case "other": {
      // Subtítulo só quando a empresa foi informada; nunca repetir a descrição.
      if (data.company_name) return data.company_name;
      if (data.custom_title?.trim()) return "";
      const firstLine = descriptionToPlainText(data.description || "").split("\n")[0].trim();
      return firstLine.length > 80 ? firstLine.slice(0, 77) + "..." : (firstLine || t("svc_other"));
    }
    default: return t("svc_default");
  }
}

function getServiceName(service: QuoteService): string {
  const data = service.service_data as any;
  switch (service.service_type) {
    case "flight": return `${data.airline} — ${data.origin_city} → ${data.destination_city}`;
    case "hotel": return data.hotel_name;
    case "car_rental": return data.car_model?.trim() || carTypeLabel(data.car_type);
    case "transfer": return data.location;
    case "attraction": return data.product_name || data.name;
    case "insurance": return data.provider;
    case "cruise": return data.ship_name;
    case "rail_transport": return `${data.origin_city || ""} → ${data.destination_city || ""}`.trim();
    case "circuit": return data.circuit_name || t("svc_circuit");
    case "other": return data.company_name || t("svc_other");
    default: return t("svc_default");
  }
}

function getServiceDetails(service: QuoteService): string[] {
  const data = service.service_data as any;
  const details: string[] = [];
  switch (service.service_type) {
    case "flight":
      if (data.return_date && !data.is_one_way) {
        details.push(`${t("ida")}: ${formatDateShort(data.departure_date)} | ${t("volta")}: ${formatDateShort(data.return_date)}`);
      } else {
        details.push(`${t("ida")}: ${formatDateShort(data.departure_date)} (${t("somenteIda")})`);
      }
      // Multi-leg with internal-segment support
      const { outbound: outLegs, internal: intLegs, return_: retLegs } = splitFlightLegs(data);
      outLegs.forEach((ob: any, i: number) => {
        const parts: string[] = [];
        if (ob.leg_date) parts.push(formatDateShort(ob.leg_date));
        if (ob.flight_number) parts.push(`${t("voo")} ${ob.flight_number}`);
        if (ob.airport_origin && ob.airport_destination) parts.push(`${ob.airport_origin} → ${ob.airport_destination}`);
        if (ob.departure_time) parts.push(`${t("saida")}: ${ob.departure_time}`);
        if (ob.arrival_time) parts.push(`${t("chegada")}: ${ob.arrival_time}`);
        const label = outLegs.length > 1 ? `✈ ${t("ida")} (${t("internalLeg").toLowerCase()} ${i + 1})` : `✈ ${t("ida")}`;
        if (parts.length) details.push(`${label}: ${parts.join(" | ")}`);
      });
      intLegs.forEach((it: any, i: number) => {
        const parts: string[] = [];
        if (it.leg_date) parts.push(formatDateShort(it.leg_date));
        if (it.flight_number) parts.push(`${t("voo")} ${it.flight_number}`);
        if (it.airport_origin && it.airport_destination) parts.push(`${it.airport_origin} → ${it.airport_destination}`);
        if (it.departure_time) parts.push(`${t("saida")}: ${it.departure_time}`);
        if (it.arrival_time) parts.push(`${t("chegada")}: ${it.arrival_time}`);
        const label = intLegs.length > 1 ? `✈ ${t("internalLeg")} (${i + 1})` : `✈ ${t("internalLeg")}`;
        if (parts.length) details.push(`${label}: ${parts.join(" | ")}`);
      });
      retLegs.forEach((rt: any, i: number) => {
        const parts: string[] = [];
        if (rt.leg_date) parts.push(formatDateShort(rt.leg_date));
        if (rt.flight_number) parts.push(`${t("voo")} ${rt.flight_number}`);
        if (rt.airport_origin && rt.airport_destination) parts.push(`${rt.airport_origin} → ${rt.airport_destination}`);
        if (rt.departure_time) parts.push(`${t("saida")}: ${rt.departure_time}`);
        if (rt.arrival_time) parts.push(`${t("chegada")}: ${rt.arrival_time}`);
        const label = retLegs.length > 1 ? `✈ ${t("volta")} (${t("internalLeg").toLowerCase()} ${i + 1})` : `✈ ${t("volta")}`;
        if (parts.length) details.push(`${label}: ${parts.join(" | ")}`);
      });
      if (data.includes_baggage) details.push(`✓ ${t("baggageIncluded")}`);
      if (data.includes_boarding_fee) details.push(`✓ ${t("boardingFeeIncluded")}`);
      if (data.notes) details.push(data.notes);
      break;
    case "hotel":
      details.push(`${t("checkIn")}: ${formatDateShort(data.check_in)} | ${t("checkOut")}: ${formatDateShort(data.check_out)}`);
      if (data.meal_plan) details.push(`${t("regime")}: ${formatLabel(data.meal_plan)}`);
      if (hotelRefundLabel(data, publicLocale)) details.push(hotelRefundLabel(data, publicLocale) as string);
      if (Array.isArray(data.rooms) && data.rooms.length > 0) {
        data.rooms.forEach((r: any) => {
          const paxParts: string[] = [];
          if (r.adults) paxParts.push(`${r.adults} ${pluralize(publicLocale, r.adults, { one: t("adultOne"), other: t("adultOther") })}`);
          if (r.children) {
            const ages = Array.isArray(r.children_ages) && r.children_ages.length
              ? ` (${r.children_ages.join(", ")} ${pluralize(publicLocale, r.children_ages.length, { one: t("yearOne"), other: t("yearOther") })})`
              : "";
            paxParts.push(`${r.children} ${pluralize(publicLocale, r.children, { one: t("childOne"), other: t("childOther") })}${ages}`);
          }
          details.push(`${r.quantity || 1}x ${r.room_type}${paxParts.length ? ` — ${paxParts.join(" + ")}` : ""}`);
        });
      } else if (data.room_type) {
        details.push(`${t("quarto")}: ${formatLabel(data.room_type)}`);
      }
      if (data.notes) details.push(data.notes);
      break;
    case "car_rental":
      details.push(`${t("retirada")}: ${data.pickup_location}`);
      details.push(`${t("devolucao")}: ${data.dropoff_location}`);
      if (data.notes) details.push(data.notes);
      break;
    case "transfer":
      details.push(`${t("local")}: ${data.location}`);
      if (data.transfer_type === "round_trip") {
        details.push(`${t("chegada")}: ${formatDateShort(data.arrival_date || data.date)}`);
        if (data.departure_date) details.push(`${t("saida")}: ${formatDateShort(data.departure_date)}`);
      } else {
        details.push(`${t("data")}: ${formatDateShort(data.date)}`);
      }
      if (data.service_category) details.push(`${t("tipo")}: ${data.service_category === "private" ? t("privateType") : t("regularType")}`);
      if (data.notes) details.push(data.notes);
      break;
    case "attraction":
      if (data.ticket_type) details.push(`${t("tipo")}: ${data.ticket_type}`);
      details.push(`${t("data")}: ${formatDateShort(data.date)} | ${t("qty")}: ${data.quantity || 1}`);
      if (data.adult_price > 0) details.push(`${t("adultLabel")}: ${getCurrencySymbol(quoteCurrency)} ${formatPublicNumber(Number(data.adult_price), publicLocale, { minimumFractionDigits: 2 })}`);
      if (data.child_price > 0) details.push(`${t("childLabel")}: ${getCurrencySymbol(quoteCurrency)} ${formatPublicNumber(Number(data.child_price), publicLocale, { minimumFractionDigits: 2 })}`);
      break;
    case "insurance":
      details.push(`${t("seguradora")}: ${data.provider}`);
      details.push(`${formatDateShort(data.start_date)} a ${formatDateShort(data.end_date)}`);
      details.push(`${t("cobertura")}: ${data.coverage}`);
      if (data.notes) details.push(data.notes);
      break;
    case "cruise":
      details.push(`${t("navio")}: ${data.ship_name}`);
      details.push(`${t("rota")}: ${data.route}`);
      details.push(`${formatDateShort(data.start_date)} a ${formatDateShort(data.end_date)}`);
      {
        const cabins = normalizeCruiseCabins(data, service.amount);
        if (cabins.length === 1) details.push(`${t("cabine")}: ${cabinOptionLabel(cabins[0])}`);
        else if (cabins.length > 1) details.push(`${t("cabines")}: ${cabins.map(cabinOptionLabel).join(" | ")}`);
      }
      break;
    case "rail_transport": {
      const railTypeLbl: Record<string, string> = { high_speed: t("railHighSpeed"), regional: t("railRegional"), night: t("railNight"), panoramic: t("railPanoramic"), other: t("railOther") };
      const railClassLbl: Record<string, string> = { economy: t("railClassEconomy"), second: t("railClassSecond"), first: t("railClassFirst"), executive: t("railClassExecutive"), sleeper: t("railClassSleeper") };
      details.push(`${t("trajeto")}: ${data.origin_city || ""} → ${data.destination_city || ""}`);
      if (data.origin_station || data.destination_station) details.push(`${t("stations")}: ${data.origin_station || "—"} → ${data.destination_station || "—"}`);
      if (data.travel_date) details.push(`${t("data")}: ${formatDateShort(data.travel_date)}`);
      if (data.departure_time || data.arrival_time) {
        details.push(`${t("schedule")}: ${data.departure_time || "—"} → ${data.arrival_time || "—"}`);
      }
      if (data.operator) details.push(`${t("operator")}: ${data.operator}`);
      if (data.rail_type) details.push(`${t("tipo")}: ${railTypeLbl[data.rail_type] || data.rail_type}`);
      if (data.travel_class) details.push(`${t("classe")}: ${railClassLbl[data.travel_class] || data.travel_class}`);
      const pax = (Number(data.adults_count) || 0) + (Number(data.children_count) || 0) + (Number(data.infants_count) || 0);
      if (pax > 0) details.push(`${t("passengersLabel")}: ${pax}`);
      if (data.whats_included) details.push(`${t("included")}: ${data.whats_included}`);
      if (data.notes) details.push(data.notes);
      break;
    }
    case "circuit":
      if (data.duration) details.push(`${t("duration")}: ${data.duration}`);
      if (data.itinerary) details.push(data.itinerary);
      if (data.notes) details.push(data.notes);
      break;
    case "other":
      if (data.description) details.push(data.description);
      break;
  }
  return details;
}

// ===================== Premium service body renderers =====================

function parseTimeMin(t?: string): number | null {
  if (!t) return null;
  const m = t.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function formatLayover(prevArr?: string, nextDep?: string): string | null {
  const a = parseTimeMin(prevArr);
  const b = parseTimeMin(nextDep);
  if (a == null || b == null) return null;
  let diff = b - a;
  if (diff < 0) diff += 24 * 60; // overnight layover
  if (diff <= 0 || diff > 18 * 60) return null;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}min` : ""}` : `${m}min`;
}

function formatLegDate(s?: string): string {
  if (!s) return "";
  try {
    return formatPublicDate(s, publicLocale, { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  } catch {
    return s;
  }
}

function FlightLegRow({ leg }: { leg: any }) {
  const dep = leg.departure_time || "—";
  const arr = leg.arrival_time || "—";
  return (
    <div className="flex items-center gap-3 py-1.5">
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 text-foreground">
          <span className="text-base font-semibold tabular-nums tracking-tight">{dep}</span>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-base font-semibold tabular-nums tracking-tight">{arr}</span>
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground tracking-wide">
          <span className="font-medium text-foreground/80">{publicAirportText({ code: leg.airport_origin, customName: leg.origin_airport_name, city: leg.origin_city }) || "—"}</span>
          <span className="mx-1.5 opacity-50">→</span>
          <span className="font-medium text-foreground/80">{publicAirportText({ code: leg.airport_destination, customName: leg.destination_airport_name, city: leg.destination_city }) || "—"}</span>
          {leg.flight_number && <span className="ml-2 opacity-70">• {t("voo")} {leg.flight_number}</span>}
        </div>
      </div>
    </div>
  );
}

function FlightDirectionGroup({ title, icon, legs, fallbackDate }: { title: string; icon: React.ReactNode; legs: any[]; fallbackDate?: string }) {
  if (!legs.length) return null;
  // Group legs by date for clean separation when overnight or multi-day
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-foreground/60">
        <span className="text-primary">{icon}</span>
        <span>{title}</span>
      </div>
      <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 divide-y divide-border/30">
        {legs.map((leg, i) => {
          const date = leg.leg_date || (i === 0 ? fallbackDate : undefined);
          const layover = i > 0 ? formatLayover(legs[i - 1].arrival_time, leg.departure_time) : null;
          return (
            <div key={i} className="py-1">
              {layover && (
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground my-1.5">
                  <Clock className="h-3 w-3" />
                  <span>{t("connection")} • {layover}</span>
                </div>
              )}
              {date && i === 0 && (
                <div className="text-[11px] font-semibold tracking-wider text-foreground/50 mb-1">{formatLegDate(date)}</div>
              )}
              {date && i > 0 && legs[i - 1].leg_date && legs[i - 1].leg_date !== leg.leg_date && (
                <div className="text-[11px] font-semibold tracking-wider text-foreground/50 mb-1 mt-1">{formatLegDate(date)}</div>
              )}
              <FlightLegRow leg={leg} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InclusionBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/10 text-amber-700 dark:text-amber-400"}`}>
      {ok ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
      {label}
    </div>
  );
}

function FlightBody({ data }: { data: any }) {
  const { outbound: outLegs, internal: intLegs, return_: retLegs } = splitFlightLegs(data) as { outbound: any[]; internal: any[]; return_: any[] };
  if (typeof window !== "undefined" && isModernQuotePreview(window.location.search)) {
    return (
      <div className="space-y-4">
        <ModernFlightTickets locale={publicLocale} data={data} outbound={outLegs} return_={retLegs} internal={intLegs} />
        {data.notes && (
          <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
            <p className="text-sm leading-relaxed whitespace-pre-wrap"><FormattedText>{data.notes}</FormattedText></p>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {/* Header: airline + route */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-base font-semibold text-foreground tracking-tight min-w-0"><AirlineLogo airline={data.airline} flightNumber={data.flight_number} /><span className="truncate">{data.airline || t("airlineDefault")}</span></div>
          <div className="text-xs text-muted-foreground mt-0.5">
            <span className="font-medium text-foreground/80">{data.origin_city}</span>
            <span className="mx-1.5 opacity-50">→</span>
            <span className="font-medium text-foreground/80">{data.destination_city}</span>
          </div>
        </div>
      </div>

      {/* Ida e volta lado a lado também no mobile, quando houver trecho de volta */}
      <div className={`grid gap-3 md:gap-4 ${!data.is_one_way && retLegs.length > 0 ? "grid-cols-2" : "grid-cols-1"}`}>
        <FlightDirectionGroup title={t("ida")} icon={<PlaneTakeoff className="h-3.5 w-3.5" />} legs={outLegs} fallbackDate={data.departure_date} />
        {!data.is_one_way && retLegs.length > 0 && (
          <FlightDirectionGroup title={t("volta")} icon={<PlaneLanding className="h-3.5 w-3.5" />} legs={retLegs} fallbackDate={data.return_date} />
        )}
      </div>
      {intLegs.length > 0 && (
        <FlightDirectionGroup title={t("internalLeg")} icon={<Plane className="h-3.5 w-3.5" />} legs={intLegs} />
      )}

      {/* Inclusions */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <InclusionBadge ok={!!data.includes_baggage} label={data.includes_baggage ? t("baggageIncluded") : t("noCheckedBaggage")} />
        <InclusionBadge ok={!!data.includes_boarding_fee} label={data.includes_boarding_fee ? t("boardingFeeIncluded") : t("boardingFeeNotIncluded")} />
      </div>

      {data.notes && (
        <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            <FormattedText>{data.notes}</FormattedText>
          </p>
        </div>
      )}
    </div>
  );
}

function StayRow({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground/60">
        {icon}{label}
      </div>
      <div className="mt-1 text-base font-semibold text-foreground tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

function nightsBetween(a?: string, b?: string): number | null {
  if (!a || !b) return null;
  try {
    const ms = parseLocalDate(b).getTime() - parseLocalDate(a).getTime();
    const n = Math.round(ms / (1000 * 60 * 60 * 24));
    return n > 0 ? n : null;
  } catch { return null; }
}

function HotelBody({ data, service, quote }: { data: any; service?: QuoteService; quote?: Quote }) {
  const nights = nightsBetween(data.check_in, data.check_out);
  const rooms: any[] = Array.isArray(data.rooms) ? data.rooms : [];
  const hasMultipleRooms = rooms.length > 1;
  const showPrices = quote ? (quote as any).show_detailed_prices !== false : true;
  const fmt = (v: number) => formatQuoteCurrency(v, quoteCurrency, publicLocale);
  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <div className="text-base font-semibold text-foreground tracking-tight">{data.hotel_name}</div>
        {data.city && (
          <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
            <MapPin className="h-3 w-3" />{data.city}
          </div>
        )}
      </div>
      <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 flex items-center gap-4">
        <StayRow icon={<BedDouble className="h-3 w-3 mr-1" />} label={t("checkIn")} value={formatDateShort(data.check_in)} />
        <div className="flex flex-col items-center text-muted-foreground">
          <ArrowRight className="h-4 w-4" />
          {nights && <span className="text-[10px] font-semibold mt-0.5">{nights} {pluralize(publicLocale, nights, { one: t("nightOne"), other: t("nightOther") })}</span>}
        </div>
        <StayRow icon={<BedDouble className="h-3 w-3 mr-1" />} label={t("checkOut")} value={formatDateShort(data.check_out)} />
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        {rooms.length === 0 && data.room_type && (
          <div className="flex items-center gap-1.5 text-foreground/80">
            <BedDouble className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-medium">{formatLabel(data.room_type)}</span>
          </div>
        )}
        {data.meal_plan && (
          <div className="flex items-center gap-1.5 text-foreground/80">
            <UtensilsCrossed className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-medium">{formatLabel(data.meal_plan)}</span>
          </div>
        )}
        {hotelRefundLabel(data, publicLocale) && (
          <span className={data.refund_policy === "refundable"
            ? "rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
            : "rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"}>
            {hotelRefundLabel(data, publicLocale)}
          </span>
        )}
      </div>
      {rooms.length > 0 && !hasMultipleRooms && (
        <div className="rounded-xl border border-border/40 bg-muted/10 p-3 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("accommodations")}</div>
          <ul className="space-y-1.5">
            {rooms.map((r: any, i: number) => {
              const paxParts: string[] = [];
              if (r.adults) paxParts.push(`${r.adults} ${pluralize(publicLocale, r.adults, { one: t("adultOne"), other: t("adultOther") })}`);
              if (r.children) {
                const ages = Array.isArray(r.children_ages) && r.children_ages.length
                  ? ` (${r.children_ages.join(", ")} ${pluralize(publicLocale, r.children_ages.length, { one: t("yearOne"), other: t("yearOther") })})`
                  : "";
                paxParts.push(`${r.children} ${pluralize(publicLocale, r.children, { one: t("childOne"), other: t("childOther") })}${ages}`);
              }
              return (
                <li key={i} className="flex items-start gap-2 text-sm text-foreground/85">
                  <BedDouble className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                  <span>
                    <span className="font-medium">{r.quantity || 1}x {r.room_type}</span>
                    {paxParts.length ? <span className="text-muted-foreground"> — {paxParts.join(" + ")}</span> : null}
                    {isRichHotelRoomDescription(r) ? (
                      <FormattedText className="block text-xs text-muted-foreground mt-0.5">{r.notes}</FormattedText>
                    ) : r.notes ? <span className="block text-xs text-muted-foreground mt-0.5">{r.notes}</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {hasMultipleRooms && (
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("accommodations")}</div>
          {rooms.map((r: any, i: number) => {
            const paxParts: string[] = [];
            if (r.adults) paxParts.push(`${r.adults} ${pluralize(publicLocale, r.adults, { one: t("adultOne"), other: t("adultOther") })}`);
            if (r.children) {
              const ages = Array.isArray(r.children_ages) && r.children_ages.length
                ? ` (${r.children_ages.join(", ")} ${pluralize(publicLocale, r.children_ages.length, { one: t("yearOne"), other: t("yearOther") })})`
                : "";
              paxParts.push(`${r.children} ${pluralize(publicLocale, r.children, { one: t("childOne"), other: t("childOther") })}${ages}`);
            }
            const qty = Number(r.quantity) || 1;
            const unit = Number(r.unit_price) || 0;
            const total = Number(r.total_price) || unit * qty;
            const sim = showPrices && service ? getRoomPaymentSimulation(total, service, quote) : null;
            return (
              <div key={i} className="rounded-xl border border-border/40 bg-muted/10 p-3 space-y-1.5">
                <div className="flex items-start gap-2">
                  <BedDouble className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground">{qty}x {r.room_type}</div>
                    {paxParts.length > 0 && (
                      <div className="text-xs text-muted-foreground">{paxParts.join(" + ")}</div>
                    )}
                    {isRichHotelRoomDescription(r) ? (
                      <FormattedText className="block text-xs text-muted-foreground mt-0.5">{r.notes}</FormattedText>
                    ) : r.notes && <div className="text-xs text-muted-foreground italic mt-0.5">{r.notes}</div>}
                  </div>
                </div>
                {sim && (
                  <div className="pl-6 pt-1.5 border-t border-border/30 mt-1.5 space-y-0.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("value")}</span>
                      <span className="font-semibold text-foreground tabular-nums">{fmt(sim.total)}</span>
                    </div>
                    {sim.installmentValue != null && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("orInstallmentsCountOf", { count: sim.installmentsCount })}</span>
                        <span className="font-medium text-primary tabular-nums">{fmt(sim.installmentValue)}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {service && <HotelRatePicker data={data} service={service} showPrices={showPrices} fmt={fmt} />}
      {data.notes && (
        <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            <FormattedText>{data.notes}</FormattedText>
          </p>
        </div>
      )}
    </div>
  );
}

function HotelRatePicker({ data, service, showPrices, fmt }: { data: any; service: QuoteService; showPrices: boolean; fmt: (v: number) => string }) {
  const rates = hotelRates(data, Number(service.amount) || 0, publicLocale);
  const [choice, setChoice] = useState(() => getHotelRateChoice(service.id));
  useEffect(() => {
    const unsub = subscribeHotelRateChoice(() => setChoice(getHotelRateChoice(service.id)));
    return () => { unsub(); };
  }, [service.id]);
  if (!rates.length) return null;
  return (
    <div className="space-y-2" data-hotel-rates>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("chooseRate")}</div>
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
        {rates.map((r) => {
          const active = choice === r.id;
          return (
            <button key={r.id} type="button" role="radio" aria-checked={active}
              onClick={() => setHotelRateChoice(service.id, r.id)}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border/60 hover:border-primary/50"}`}>
              <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-primary" : "border-muted-foreground/40"}`}>
                {active && <span className="h-2 w-2 rounded-full bg-primary" />}
              </span>
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block text-sm font-semibold text-foreground">{r.label}</span>
                {r.meal_plan && (
                  <span className="flex items-center gap-1.5 text-xs text-foreground/80">
                    <UtensilsCrossed className="h-3 w-3 text-muted-foreground" />{mealPlanLabel(r.meal_plan, publicLocale)}
                  </span>
                )}
                {r.refundLabel && (
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.refundable ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{r.refundLabel}</span>
                )}
                {showPrices && <span className="block pt-1 text-base font-bold tabular-nums text-foreground">{fmt(r.price)}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CarBody({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <div className="text-base font-semibold text-foreground tracking-tight">{data.car_model?.trim() || carTypeLabel(data.car_type)}</div>
        {data.car_model?.trim() && carTypeLabel(data.car_type) && <div className="text-xs text-muted-foreground mt-0.5">{carTypeLabel(data.car_type)}</div>}
        {data.rental_company && <div className="text-xs text-muted-foreground mt-0.5">{data.rental_company}</div>}
      </div>
      <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 space-y-3">
        <div className="flex items-start gap-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 w-20 shrink-0 pt-0.5">{t("retirada")}</div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-foreground break-words">{data.pickup_location}</div>
            {(data.pickup_date || data.pickup_time) && (
              <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                {data.pickup_date && formatDateShort(data.pickup_date)}{data.pickup_time ? ` • ${data.pickup_time}` : ""}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 w-20 shrink-0 pt-0.5">{t("devolucao")}</div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-foreground break-words">{data.dropoff_location}</div>
            {(data.dropoff_date || data.dropoff_time) && (
              <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                {data.dropoff_date && formatDateShort(data.dropoff_date)}{data.dropoff_time ? ` • ${data.dropoff_time}` : ""}
              </div>
            )}
          </div>
        </div>
      </div>
      {data.days && (
        <div className="text-xs text-muted-foreground">{data.days} {pluralize(publicLocale, data.days, { one: t("dailyRateOne"), other: t("dailyRateOther") })}</div>
      )}
      {data.notes && (
        <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            <FormattedText>{data.notes}</FormattedText>
          </p>
        </div>
      )}
    </div>
  );
}

function TransferBody({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
          {data.transfer_type === "round_trip" ? t("roundTrip") : data.transfer_type === "arrival" ? t("chegada") : t("saida")}
        </span>
        {data.service_category && (
          <span className="text-[11px] text-muted-foreground uppercase tracking-wider">
            {data.service_category === "private" ? t("privateType") : t("regularType")}
          </span>
        )}
      </div>
      <div className="text-base font-semibold text-foreground tracking-tight">{data.location}</div>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
        <Calendar className="h-3.5 w-3.5" />
        {data.transfer_type === "round_trip"
          ? `${formatDateShort(data.arrival_date || data.date)}${data.departure_date ? ` → ${formatDateShort(data.departure_date)}` : ""}`
          : formatDateShort(data.date)}
      </div>
      {data.notes && (
        <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            <FormattedText>{data.notes}</FormattedText>
          </p>
        </div>
      )}
    </div>
  );
}

function AttractionBody({ data }: { data: any }) {
  const fareCounts = readCompositionCounts(data);
  return (
    <div className="space-y-3">
      <div>
        <div className="text-base font-semibold text-foreground tracking-tight">{data.product_name || data.name}</div>
        {data.ticket_type && <div className="text-xs text-muted-foreground mt-0.5">{data.ticket_type}</div>}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 tabular-nums"><Calendar className="h-3.5 w-3.5" />{formatDateShort(data.date)}</span>
        <span className="inline-flex items-center gap-1">
          <Ticket className="h-3.5 w-3.5" />
          {fareCounts ? formatCompositionLabel(fareCounts, publicLocale) : `${t("qty")}: ${data.quantity || 1}`}
        </span>
      </div>
      {(data.adult_price > 0 || data.child_price > 0) && (
        <div className="flex flex-wrap gap-2">
          {data.adult_price > 0 && (
            <span className="text-[11px] rounded-full bg-muted px-2.5 py-0.5 text-foreground/80">{t("adultLabel")} {getCurrencySymbol(quoteCurrency)} {formatPublicNumber(Number(data.adult_price), publicLocale, { minimumFractionDigits: 2 })}</span>
          )}
          {data.child_price > 0 && (
            <span className="text-[11px] rounded-full bg-muted px-2.5 py-0.5 text-foreground/80">{t("childLabel")} {getCurrencySymbol(quoteCurrency)} {formatPublicNumber(Number(data.child_price), publicLocale, { minimumFractionDigits: 2 })}</span>
          )}
        </div>
      )}
    </div>
  );
}

function PeriodBody({ title, sub, data }: { title: string; sub?: string; data: any }) {
  return (
    <div className="space-y-3">
      <div>
        <div className="text-base font-semibold text-foreground tracking-tight">{title}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </div>
      <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 flex items-center gap-4 tabular-nums">
        <div className="flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground/60">{t("start")}</div>
          <div className="text-sm font-semibold text-foreground mt-0.5">{formatDateShort(data.start_date)}</div>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
        <div className="flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground/60">{t("end")}</div>
          <div className="text-sm font-semibold text-foreground mt-0.5">{formatDateShort(data.end_date)}</div>
        </div>
      </div>
    </div>
  );
}

function InsuranceBody({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <PeriodBody title={data.provider} sub={data.coverage ? `${t("cobertura")}: ${data.coverage}` : undefined} data={data} />
      {data.notes && (
        <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            <FormattedText>{data.notes}</FormattedText>
          </p>
        </div>
      )}
    </div>
  );
}

function CruiseBody({ data, service, quote }: { data: any; service?: QuoteService; quote?: Quote }) {
  const cabins = normalizeCruiseCabins(data, service?.amount);
  const showPrices = quote ? (quote as any).show_detailed_prices !== false : true;
  return (
    <div className="space-y-3">
      <PeriodBody title={data.ship_name} sub={data.route} data={data} />
      <ShipVideoEmbed url={data.ship_video_url} title={data.ship_name} />
      <CruiseItineraryTimeline itinerary={data.itinerary} />
      <CruiseCabinOptions
        cabins={cabins}
        service={service}
        quote={quote}
        showPrices={showPrices}
        formatValue={(v) => formatCurrency(v)}
      />
      {data.notes && (
        <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            <FormattedText>{data.notes}</FormattedText>
          </p>
        </div>
      )}
    </div>
  );
}

function ServiceBody({ service, quote }: { service: QuoteService; quote?: Quote }) {
  const data = service.service_data as any;
  switch (service.service_type) {
    case "flight": return <FlightBody data={data} />;
    case "hotel": return <HotelBody data={data} service={service} quote={quote} />;
    case "car_rental": return <CarBody data={data} />;
    case "transfer": return <TransferBody data={data} />;
    case "attraction": return <AttractionBody data={data} />;
    case "insurance": return <InsuranceBody data={data} />;
    case "cruise": return <CruiseBody data={data} service={service} quote={quote} />;
    default: return null;
  }
}

/**
 * Bloco de "Condições de pagamento" apresentado dentro do card de serviço.
 * Reutiliza a mesma lógica global/custom por serviço já usada em
 * PublicInvestmentSummary, aplicada sobre o valor exato do serviço.
 */
function hasServiceInvestmentBand(service: QuoteService, quote?: Quote) {
  if (quote && hidesIndividualAmounts(quote)) return true;
  return (Number(service.amount) || 0) > 0;
}

function ServiceInvestmentInline({ service, quote }: { service: QuoteService; quote?: Quote }) {
  const passengerLabel = buildServicePassengerLabel(service, quote, publicLocale);
  const fmt = (v: number) => formatCurrency(v);
  const conditions = buildServicePaymentConditions(service as any, quote as any, fmt, publicLocale);
  const amount = conditions.amount;

  // Valor fechado de pacote: nenhum valor individual é exibido ao cliente.
  if (conditions.packageMode) {
    return (
      <div
        className="border-t border-primary/25 bg-primary/[0.07] px-5 py-4 text-center relative"
        data-service-investment-inline={service.id}
      >
        <p className="text-xs font-medium text-muted-foreground">{t("includedInPackageAmount")}</p>
      <div className="mt-3 flex justify-center sm:mt-0 sm:absolute sm:right-4 sm:top-1/2 sm:-translate-y-1/2" data-booking-in-payment>
        <InlineBookingAction service={service} />
      </div>
      </div>
    );
  }
  if (amount <= 0) return null;

  const rows = conditions.rows;
  const methodLabel = conditions.methodLabel;


  return (
    <div
      className="border-t border-primary/25 bg-primary/[0.07] px-5 py-4 space-y-3 text-center relative"
      data-service-investment-inline={service.id}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary/80">
        {t("paymentConditions")}
      </p>
      {rows.length > 0 && (
        <div className="space-y-2">
          {rows.map((r, i) => (
            <p key={i} className="leading-snug flex flex-wrap items-baseline justify-center gap-x-2">
              <span className="text-sm sm:text-base text-muted-foreground">{r.label}:</span>
              <span
                className={
                  r.emphasis
                    ? "text-lg sm:text-xl font-bold tracking-tight text-primary tabular-nums"
                    : "text-base font-semibold text-foreground tabular-nums"
                }
              >
                {r.value}
              </span>
            </p>
          ))}
        </div>
      )}
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline justify-center gap-x-2 text-sm sm:text-base text-foreground/80">
          <span className="text-muted-foreground">{t("serviceValueLabel")}:</span>
          <span className="font-semibold text-foreground tabular-nums">{fmt(amount)}</span>
        </div>
        {isPerPersonPricing(quote) ? (
          <p className="text-xs sm:text-[13px] font-semibold text-primary" data-price-basis="per_person">
            {t("perPersonNote")}
          </p>
        ) : passengerLabel && (
          <p
            className="text-xs sm:text-[13px] font-medium text-muted-foreground break-words [overflow-wrap:anywhere]"
            data-service-passenger-label={service.id}
          >
            {t("forWhomLabel", { label: passengerLabel })}
          </p>
        )}
      </div>
      {methodLabel && (
        <div className="flex flex-wrap items-baseline justify-center gap-x-2 text-xs sm:text-sm text-foreground/80">
          <span className="text-muted-foreground">{t("paymentMethodLabel")}:</span>
          <span className="font-medium text-foreground">{methodLabel}</span>
        </div>
      )}
      <div className="flex justify-center pt-1 sm:pt-0 sm:absolute sm:right-4 sm:top-1/2 sm:-translate-y-1/2" data-booking-in-payment>
        <InlineBookingAction service={service} />
      </div>
    </div>
  );
}


function CollapsibleServiceCard({
  service, showPrice, isOpen, onToggle, showPaymentPerService = false, quote, showInvestmentInline = false,
  collapsible = true,
}: {
  service: QuoteService; showPrice: boolean; isOpen: boolean; onToggle: () => void; showPaymentPerService?: boolean; quote?: Quote; showInvestmentInline?: boolean;
  /**
   * Quando false (serviços dentro de grupos/seções reais), o card não colapsa:
   * o cabeçalho deixa de ser interativo, o ChevronDown desaparece e o conteúdo
   * é sempre completo. Abrir/fechar passa a ser papel do PublicSectionAccordion.
   */
  collapsible?: boolean;
}) {
  const choiceRole = useBookingCart().stateFor(service.id)?.choiceRole ?? null;
  const expanded = collapsible ? isOpen : true;

  const type = service.service_type as ServiceType;
  const details = getServiceDetails(service);
  const colorClass = SERVICE_COLORS[type] || SERVICE_COLORS.other;
  const summary = getServiceSummary(service);

  // Parse a detail string into structured key/value chips.
  // - "Ida: X | Volta: Y" -> [{label:"Ida",value:"X"},{label:"Volta",value:"Y"}]
  // - "Check-in: 12/01/2025" -> [{label:"Check-in",value:"12/01/2025"}]
  // - "Notas longas..." -> [{value:"Notas longas..."}]
  const parseDetail = (line: string): Array<{ label?: string; value: string }> => {
    if (!line) return [];
    // Multi-line text → render as a single free-form block (notes, itineraries)
    if (line.includes("\n") || /<\/?(p|ul|ol|img|h[1-6]|br)\b/i.test(line)) return [{ value: line }];
    const parts = line.split(" | ").map(p => p.trim()).filter(Boolean);
    const out: Array<{ label?: string; value: string }> = [];
    for (const p of parts) {
      const m = p.match(/^([^:]{1,40}):\s*(.+)$/);
      if (m) out.push({ label: m[1].trim(), value: m[2].trim() });
      else out.push({ value: p });
    }
    return out;
  };

  const optionLabel = getQuoteOptionLabel(service);
  const detailItems = details.flatMap(parseDetail);
  const chipItems = detailItems.filter(d => d.label);
  const freeItems = detailItems.filter(d => !d.label);

  const hasCustomLayout = ["flight", "hotel", "car_rental", "transfer", "attraction", "insurance", "cruise"].includes(type);
  // Quando o hotel tem múltiplos apartamentos, os valores são exibidos por
  // apartamento dentro do corpo do serviço. Suprimimos o preço no cabeçalho
  // para evitar destacar o total somado do hotel como informação principal.
  const hotelRooms = type === "hotel" ? ((service.service_data as any)?.rooms || []) : [];
  const hotelHasMultipleRooms = type === "hotel" && Array.isArray(hotelRooms) && hotelRooms.length > 1;
  const effectiveShowPrice = showPrice && !hotelHasMultipleRooms;
  // A faixa azul-clara de pagamento existe? Quando sim, a ação do carrinho é
  // colada nela (sem divisória) formando um único bloco azul contínuo.
  const investmentBandVisible =
    expanded && showInvestmentInline && !hotelHasMultipleRooms && hasServiceInvestmentBand(service, quote);

  const headerInner = (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
        <div
          className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ring-1 ring-black/10"
          style={SERVICE_ICON_STYLE}
        >
          {getServiceIcon(service)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
          <div className="flex w-full min-w-0 flex-row flex-wrap items-center gap-x-1 gap-y-1 sm:gap-x-2">
            <span className="min-w-0 max-w-full shrink-0 break-words text-[13px] sm:text-sm font-bold uppercase tracking-normal text-left leading-snug" data-service-title>{getServiceLabel(service)}</span>
            {optionLabel && (
              <Badge variant="secondary" className="max-w-full shrink-0 px-2 sm:px-2.5 text-[11px] sm:text-xs gap-1 tracking-normal ring-1 ring-black/10" style={{ background: "var(--brand-tertiary)", color: "var(--brand-on-tertiary)" }}>
                <Tag className="h-3 w-3 shrink-0" />
                {optionLabel}
              </Badge>
            )}
          </div>
          {summary && (
            <span className="text-xs font-medium break-words whitespace-pre-wrap text-left">
              {summary}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {effectiveShowPrice && (
          <span className="text-lg font-extrabold whitespace-nowrap">{formatCurrency(service.amount)}</span>
        )}
        {collapsible && (
          <ChevronDown className={`h-5 w-5 text-foreground opacity-70 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} />
        )}
      </div>
    </>
  );

  return (
    <div
      className={`relative rounded-2xl bg-card overflow-hidden transition-all duration-300 hover:shadow-lg ${
        choiceRole === "chosen"
          ? "border-2 border-primary shadow-lg ring-4 ring-primary/10"
          : choiceRole === "other"
            ? "border border-border/40 opacity-60 hover:opacity-100"
            : "border border-border/40 hover:border-border/80"
      }`}
      data-service-card={service.id}
      data-choice-role={choiceRole ?? undefined}
      data-collapsible={collapsible ? "true" : "false"}
    >
      {choiceRole === "chosen" && (
        <div className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-md" data-choice-badge>
          <Check className="h-3.5 w-3.5" /> {t("chosenOption")}
        </div>
      )}
      {collapsible ? (
        <button
          type="button"
          onClick={onToggle}
          className={`w-full ${colorClass} px-3 sm:px-5 py-3 flex items-center justify-between cursor-pointer transition-colors`}
          style={SERVICE_HEADER_STYLE}
        >
          {headerInner}
        </button>
      ) : (
        <div
          className={`w-full ${colorClass} px-3 sm:px-5 py-3 flex items-center justify-between`}
          style={SERVICE_HEADER_STYLE}
          data-service-card-header="static"
        >
          {headerInner}
        </div>
      )}
      {/* Collapsible body */}
      <div
        className="grid transition-all duration-300 ease-in-out"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr", opacity: expanded ? 1 : 0 }}
      >

        <div className="overflow-hidden">
        <div className="px-5 py-4 space-y-4">
          {expanded && (() => {
            const imgs = (service as any).image_urls?.length ? (service as any).image_urls : (service.image_url ? [service.image_url] : []);
            return imgs.length > 0 ? (
              <ServiceImageCarousel locale={publicLocale} images={imgs} alt={getServiceLabel(service)} disableExpand placeId={resolveServicePlaceId(service)} />
            ) : null;
          })()}
          {expanded && (() => {
            const name = getServiceName(service);
            // Para "other" sem company_name, evita exibir título genérico duplicado
            if (service.service_type === "other" && !((service.service_data as any)?.company_name)) return null;
            // Para tipos com layout próprio, o nome já vem destacado dentro do corpo
            if (hasCustomLayout) return null;
            return <p className="text-base font-semibold text-foreground tracking-tight">{name}</p>;
          })()}
          {expanded && hasCustomLayout && (
            <ServiceBody service={service} quote={quote} />
          )}
          {expanded && !hasCustomLayout && chipItems.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {chipItems.map((d, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-muted/40 border border-border/40 px-3 py-2"
                >
                  <div className="text-[11px] font-bold uppercase tracking-wide text-foreground/70">
                    {d.label}
                  </div>
                  <div className="text-sm font-medium text-foreground mt-0.5 break-words [&_*]:whitespace-normal">
                    <span className={/^\d{1,2}:\d{2}$/.test(d.value) ? "whitespace-nowrap" : ""}>
                      <FormattedText>{d.value}</FormattedText>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {expanded && !hasCustomLayout && freeItems.length > 0 && (
            <div className="space-y-2">
              {freeItems.map((d, i) => (
                <p key={i} className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  <FormattedText>{d.value}</FormattedText>
                </p>
              ))}
            </div>
          )}
          {expanded && service.description && (
            <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                <FormattedText>{service.description}</FormattedText>
              </p>
            </div>
          )}
          {expanded && service.service_type === "attraction" && (service.service_data as any)?.notes && (
            <div className="rounded-lg border-l-2 border-primary/40 px-4 py-3 text-foreground" style={SERVICE_NOTE_BOX_STYLE} data-service-note-box="true">
              <p className="text-sm leading-relaxed italic whitespace-pre-wrap">
                <FormattedText>{(service.service_data as any).notes}</FormattedText>
              </p>
            </div>
          )}
        </div>
          {expanded && showInvestmentInline && !hotelHasMultipleRooms && !isInfoOnlyService(service) && (
            <ServiceInvestmentInline service={service} quote={quote} />
          )}
          {collapsible && expanded && (
            <BookingServiceActionRow service={service} attached={investmentBandVisible} />
          )}
        </div>
      </div>
      {/* Per-service payment footer — always visible (open or collapsed) */}
      {showPaymentPerService && !showInvestmentInline && !hotelHasMultipleRooms && !isInfoOnlyService(service) && (() => {
        const payConfig = extractServicePaymentConfig(service);
        if (!payConfig.is_custom_payment) return null;
        const feeInfo = extractFlightFeeInfo(service);
        const display = getServicePaymentDisplay(service.amount, payConfig, feeInfo);
        if (!display) return null;
        return (
          <div
            className="border-t border-primary/15 bg-gradient-to-r from-primary/[0.06] via-primary/[0.04] to-transparent px-5 py-4 flex flex-col items-center gap-2 text-center"
            data-service-payment-footer={service.id}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                <CreditCard className="h-4 w-4 text-primary" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary/70">{t("paymentConditions")}</span>
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-primary break-words leading-snug tabular-nums">
              {display}
            </span>
          </div>
        );

      })()}
      {/* Ação inline de seleção — canto inferior direito do serviço.
          Para serviços avulsos (collapsible=true), a ação fica dentro do corpo
          colapsável e só aparece quando o card está expandido. */}
      {!collapsible && <BookingServiceActionRow service={service} attached={investmentBandVisible} />}
    </div>
  );
}

/**
 * Faixa discreta com a ação de seleção do serviço. Só existe quando o
 * orçamento tem solicitação de reserva habilitada (o provider decide).
 */
function BookingServiceActionRow({
  service,
  attached = false,
}: { service: QuoteService; attached?: boolean }) {
  const cart = useBookingCart();
  if (!cart.enabled || !cart.stateFor(service.id)) return null;
  // Colado à faixa de pagamento: a ação já aparece dentro dela.
  if (attached) return null;
  return (
    <div
      data-booking-action-row
      data-attached={attached ? "true" : "false"}
      className={`flex w-full items-center justify-end gap-2 bg-white px-4 ${
        attached ? "pb-3.5 pt-1" : "border-t-2 border-primary/25 py-3.5"
      }`}
    >
      <InlineBookingAction service={service} />
    </div>
  );
}


const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

/**
 * Floating CTA — mobile only. Aparece quando o usuário rola para baixo
 * (> 200px) e desaparece suavemente ao voltar ao topo. Ocupa ~metade da
 * largura, fixado no canto inferior esquerdo, respeitando safe-area do iOS.
 */
function MobileFloatingCta({ href }: { href: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 200);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      data-mobile-position="bottom-center"
      className={`fixed inset-x-0 z-40 flex justify-center px-4 sm:hidden transition-all duration-300 ease-out ${
        visible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-3 pointer-events-none"
      }`}
      style={{
        bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))",
      }}
      aria-hidden={!visible}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("reserveThisTrip")}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] text-white px-5 py-3.5 font-semibold text-sm shadow-[0_12px_30px_-8px_rgba(37,211,102,0.6)] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366] min-h-12 w-[50vw] max-w-[260px]"
      >
        <WhatsAppIcon className="h-4 w-4" />
        <span>{t("reserveWanted")}</span>
      </a>
    </div>
  );
}

interface PublicDocument {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  file_size: number | null;
}

function getDocIcon(fileType: string | null, fileName: string) {
  const t = (fileType || "").toLowerCase();
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  if (t.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return ImageIcon;
  if (t.includes("pdf") || ext === "pdf") return FileType;
  if (t.includes("sheet") || t.includes("excel") || ["xls", "xlsx", "csv"].includes(ext)) return FileSpreadsheet;
  return FileText;
}

function formatDocSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function PublicQuoteDocuments({
  shareToken,
  agencySlug,
  accessCode,
}: {
  shareToken?: string;
  agencySlug?: string;
  accessCode?: string;
}) {
  const hasCredential = Boolean(shareToken) || Boolean(agencySlug && accessCode);
  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["public-quote-documents", shareToken ?? null, agencySlug ?? null, accessCode ?? null],
    enabled: hasCredential,
    queryFn: async () => {
      // Segurança: leitura via RPC SECURITY DEFINER exigindo posse do link (token ou slug+código).
      const { data, error } = shareToken
        ? await (supabase as any).rpc("get_public_quote_documents_by_share_token", {
            p_share_token: shareToken,
          })
        : await (supabase as any).rpc("get_public_quote_documents_by_public_code", {
            p_agency_slug: agencySlug,
            p_code: accessCode,
          });
      if (error) return [] as PublicDocument[];
      return (data || []) as PublicDocument[];
    },
  });

  // Visualização dentro do próprio orçamento: o endereço de armazenamento não
  // entra na navegação e o bucket continua privado (endereço assinado curto).
  const [viewerDoc, setViewerDoc] = useState<PublicDocument | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);

  const signDoc = async (doc: PublicDocument, download: boolean) => {
    const { data, error } = await supabase.storage
      .from("quote-documents")
      .createSignedUrl(doc.file_path, SIGNED_URL_TTL_SECONDS, {
        download: download ? doc.file_name : undefined,
      });
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  };

  const downloadDoc = async (doc: PublicDocument) => {
    const url = await signDoc(doc, true);
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = doc.file_name;
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const openDoc = async (doc: PublicDocument) => {
    if (!canPreviewInline(doc.file_type, doc.file_name)) {
      await downloadDoc(doc);
      return;
    }
    const isPdf = resolveDocumentPreviewKind(doc.file_type, doc.file_name) === "pdf";
    const isMobile = typeof window !== "undefined" && window.matchMedia?.("(max-width: 767px), (pointer: coarse)").matches;
    if (isPdf && isMobile) {
      // Celular: abre o PDF direto no leitor do navegador, sem a tela "Abrir".
      const win = window.open("", "_blank");
      const url = await signDoc(doc, false);
      if (!url) { win?.close(); return; }
      if (win) win.location.href = url;
      else window.location.href = url;
      return;
    }
    setViewerDoc(doc);
    setViewerUrl(null);
    setViewerLoading(true);
    const url = await signDoc(doc, false);
    setViewerUrl(url);
    setViewerLoading(false);
  };

  const closeViewer = () => {
    setViewerDoc(null);
    setViewerUrl(null);
    setViewerLoading(false);
  };

  if (isLoading || documents.length === 0) return null;

  return (
    <section className="space-y-3 animate-fade-up">
      <div className="rounded-2xl border border-border/40 bg-white shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setAttachmentsOpen((v) => !v)}
          aria-expanded={attachmentsOpen}
          className="w-full flex items-center gap-3 px-5 sm:px-6 py-4 bg-gradient-to-r from-primary/10 to-primary/5 border-b border-border/40 text-left hover:bg-primary/10 transition-colors"
        >
          <div className="h-9 w-9 rounded-xl bg-white/80 backdrop-blur flex items-center justify-center shadow-sm">
            <Paperclip className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary/80">{t("attachments")}</p>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
              {t("quoteDocuments")}
            </h3>
          </div>
          <span className="text-xs text-muted-foreground hidden sm:inline">
            {documents.length} {documents.length === 1 ? "arquivo" : "arquivos"}
          </span>
          <ChevronDown
            className={cn(
              "h-5 w-5 text-muted-foreground transition-transform duration-200 shrink-0",
              attachmentsOpen && "rotate-180",
            )}
          />
        </button>
        {attachmentsOpen && (
        <ul className="divide-y divide-border/40">
          {documents.map((doc) => {
            const Icon = getDocIcon(doc.file_type, doc.file_name);
            const isPdf = resolveDocumentPreviewKind(doc.file_type, doc.file_name) === "pdf";
            return (
              <li
                key={doc.id}
                className="flex items-center gap-2 pr-3 sm:pr-4 bg-white hover:bg-muted/30 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => openDoc(doc)}
                  title={t("viewTitle")}
                  data-testid="public-document-row"
                  className="flex flex-1 min-w-0 items-center gap-3 pl-5 sm:pl-6 py-4 text-left"
                >
                  <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    {isPdf ? (
                      <span className="flex flex-col items-center leading-none text-primary">
                        <FileText className="h-4 w-4" />
                        <span className="mt-0.5 text-[9px] font-bold tracking-wide">PDF</span>
                      </span>
                    ) : (
                      <Icon className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground line-clamp-3 break-words leading-snug">
                      {displayDocumentName(doc.file_name)}
                    </p>
                    {doc.file_size ? (
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDocSize(doc.file_size)}</p>
                    ) : null}
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2.5 text-xs shrink-0"
                  onClick={() => downloadDoc(doc)}
                  title={t("downloadTitle")}
                  aria-label={t("downloadTitle")}
                >
                  <Download className="h-4 w-4 sm:mr-1.5" />
                  <span className="hidden sm:inline">{t("downloadLabel")}</span>
                </Button>
              </li>
            );
          })}
        </ul>
        )}
      </div>
      <PublicDocumentViewer
        doc={viewerDoc}
        signedUrl={viewerUrl}
        loading={viewerLoading}
        allowDownload
        onClose={closeViewer}
        onDownload={viewerDoc ? () => downloadDoc(viewerDoc) : undefined}
        locale={publicLocale}
        closeLabel={t("close")}
        downloadLabel={t("downloadLabel")}
      />
    </section>
  );
}

const CAR_TYPE_LABELS: Record<string, string> = {
  economico: "Econômico", compacto: "Compacto", intermediario: "Intermediário", suv: "SUV",
  premium: "Premium", luxo: "Luxo", van: "Van", motorhome: "Motorhome",
};
function carTypeLabel(value: unknown): string {
  const v = typeof value === "string" ? value : "";
  return CAR_TYPE_LABELS[v.trim().toLowerCase()] ?? v;
}

export default function OrcamentoPublico({ tokenOverride, quoteOverride, agentProfileOverride, agencySlugOverride, accessCodeOverride }: { tokenOverride?: string; quoteOverride?: Quote; agentProfileOverride?: AgentProfile | null; agencySlugOverride?: string; accessCodeOverride?: string } = {}) {
  const params = useParams<{ token: string }>();
  const token = tokenOverride ?? params.token;
  const { quote: fetchedQuote, agentProfile: fetchedTokenAgentProfile, isLoading: isFetching } = usePublicQuote(quoteOverride ? undefined : token);
  const quote = quoteOverride ?? fetchedQuote;
  const isLoading = quoteOverride ? false : isFetching;
  const [openServiceIndices, setOpenServiceIndices] = useState<Set<number>>(new Set());
  const servicesInitialized = useRef(false);


  // UX: auto-open single service; keep all closed when multiple services
  useEffect(() => {
    if (!servicesInitialized.current && quote?.services?.length) {
      const count = quote.services.length;
      const initial = new Set<number>();
      if (count === 1) {
        initial.add(0);
      }
      setOpenServiceIndices(initial);
      servicesInitialized.current = true;
    }
  }, [quote?.services]);

  // Links LEGADOS `vitrine.tur.br/orcamento/:token` (sem slug de agência) vão
  // para o domínio especializado. As URLs amigáveis do host compartilhado
  // (`/{agency_slug}/orcamento/:codigo`) NUNCA são redirecionadas: elas são
  // renderizadas no próprio host, preservando o contexto do tenant.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const host = window.location.hostname;
    const isSharedHost = host === "vitrine.tur.br" || host === "www.vitrine.tur.br";
    const isLegacyRootPath = /^\/orcamento\/[^/]+\/?$/.test(window.location.pathname);
    if (isSharedHost && isLegacyRootPath) {
      const target = `${ORCAMENTO_DOMAIN}${window.location.pathname}${window.location.search}${window.location.hash}`;
      window.location.replace(target);
    }
  }, []);

  useEffect(() => {
    setOgMeta(GENERIC_PUBLIC_META.quote);
  }, []);

  const { data: fetchedAgentProfile } = useQuery({
    queryKey: ["agent-profile-public", quote?.user_id],
    queryFn: async () => {
      if (!quote?.user_id) return null;
      const { data, error } = await supabase
        .rpc("get_public_profile", { _user_id: quote.user_id });
      if (error || !data || (Array.isArray(data) && data.length === 0)) return null;
      return (Array.isArray(data) ? data[0] : data) as AgentProfile;
    },
    enabled: !!quote?.user_id && !agentProfileOverride,
  });
  const agentProfile = agentProfileOverride ?? fetchedTokenAgentProfile ?? fetchedAgentProfile;

  // Hooks precisam vir ANTES de qualquer retorno antecipado: a resolução do
  // hero é calculada aqui para manter a ordem de hooks estável entre o estado
  // de carregamento e o orçamento carregado.
  const introImagesRaw: string[] = ((quote as any)?.destination_intro_images || []) as string[];
  const heroFallbackService =
    quote?.services?.find((s) => s.image_url) ||
    quote?.services?.find((s) => (s as any).image_urls?.length) ||
    null;
  const heroFallbackRef: string | null =
    (heroFallbackService as any)?.image_url ||
    (heroFallbackService as any)?.image_urls?.[0] ||
    null;
  const { src: resolvedHeroFallback, onError: onHeroFallbackError } = useResolvedServiceImage(
    introImagesRaw[0] ? null : heroFallbackRef,
    heroFallbackService ? resolveServicePlaceId(heroFallbackService) : null,
  );

  // Timeline horizontal scroll: show a right arrow only when there are hidden items.
  const journeyScrollRef = useRef<HTMLDivElement>(null);
  const [journeyCanScrollRight, setJourneyCanScrollRight] = useState(false);
  useEffect(() => {
    const el = journeyScrollRef.current;
    if (!el) return;
    const check = () => {
      const hasOverflow = el.scrollWidth > el.clientWidth + 4;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      setJourneyCanScrollRight(hasOverflow && !atEnd);
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [quote?.services?.length, quote?.destination]);

  // O payload público do orçamento (token/código) NÃO carrega os campos de
  // marca — apenas o cadastro vivo (`get_public_profile`) traz as cores. Por
  // isso a paleta é resolvida a partir do primeiro perfil que realmente possui
  // cores configuradas, e o resolvedor compartilhado garante que o orçamento
  // web gere os mesmos tokens do PDF (incluindo o texto sobre a secundária).
  // Links legados por token omitem `quote.user_id`; a identidade já presente
  // no payload público permite buscar a configuração viva sem ampliar dados.
  const publicAgencyUserId = resolvePublicAgencyUserId(
    quote as unknown as Record<string, unknown> | null,
    agentProfile as unknown as Record<string, unknown> | null,
  );

  // O perfil embutido no link pode ser um snapshot anterior à última alteração
  // de identidade visual. Sempre consultar a marca viva e dar prioridade a ela.
  const publicBrand = usePublicAgencyBrand(publicAgencyUserId);
  const brandProfile =
    pickBrandProfile([
      publicBrand,
      agentProfileOverride,
      fetchedAgentProfile,
      fetchedTokenAgentProfile,
    ]) ?? agentProfile;
  const brandInput = agencyBrandInputFromProfile(brandProfile as any);
  useAgencyBrandTheme(brandInput);
  useToolSharePreview(quote ? {
    kind: "quote",
    locale: (quote as any)?.public_locale ? normalizePublicLocale((quote as any).public_locale) : resolvePublicLocale(agentProfile),
    destination: quote.destination,
    clientName: quote.client_name,
    agencyName: (brandProfile as any)?.agency_name ?? null,
    startDate: quote.start_date,
    endDate: quote.end_date,
    coverImage: ((quote as any).destination_intro_images || [])[0] || resolvedHeroFallback || null,
    agencyLogo: (brandProfile as any)?.agency_logo_url ?? null,
  } : null);

  const loaderLogo = (brandProfile as any)?.agency_logo_url ?? null;
  useAgencyStartupContent(!isLoading, loaderLogo);
  const showBrandLoader = useBrandLoaderHold(isLoading, loaderLogo);

  if (showBrandLoader) {
    return (
      <AgencyBrandLoader
        logoUrl={loaderLogo}
        agencyName={(brandProfile as any)?.agency_name ?? null}
        brandColor={(brandProfile as any)?.agency_primary_color ?? null}
        cacheKey={token ? `q:${token}` : null}
      />
    );
  }

  publicLocale = (quote as any)?.public_locale
    ? normalizePublicLocale((quote as any).public_locale)
    : resolvePublicLocale(agentProfile);

  if (!quote) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">{t("notFoundTitle")}</h1>
          <p className="text-muted-foreground">{t("notFoundBody")}</p>
        </div>
      </div>
    );
  }

  // Set module-level currency for helper functions
  const { currency: qCurrency } = getQuoteCurrencyInfo(quote);
  quoteCurrency = qCurrency;

  // No modo pacote nenhum valor individual é exibido, independentemente da configuração.
  const showDetailedPrices = (quote as any).show_detailed_prices !== false && !hidesIndividualAmounts(quote);
  const paymentTerms = (quote as any).payment_terms as string | null;
  const validUntil = (quote as any).valid_until as string | null;
  const validityDisclaimer = (quote as any).validity_disclaimer as string | null;
  const useServicePayment = (quote as any).use_service_payment || quote.services?.some((s: any) => s.is_custom_payment === true) || false;
  const investmentLayout =
    ((quote as any).investment_summary_layout as
      | "legacy"
      | "consolidated"
      | "grouped"
      | "ungrouped"
      | null) || "legacy";
  // Os 3 novos layouts compartilham a regra: cards de serviços nunca
  // exibem preços/parcelamentos, e o resumo financeiro fica centralizado
  // no bloco de Investimento. O modo "legacy" preserva o comportamento
  // antigo de orçamentos já publicados.
  const isNewLayout =
    investmentLayout === "consolidated" ||
    investmentLayout === "grouped" ||
    investmentLayout === "ungrouped";
  const useNewInvestmentLayout =
    (investmentLayout === "grouped" || investmentLayout === "ungrouped") &&
    (quote.services?.length ?? 0) > 0;
  // Modo de preços detalhados por serviço: parcelas, valor e forma de pagamento
  // já aparecem dentro do card de cada serviço (faixa azul-clara), então o bloco
  // geral "Condições de Pagamento" não é renderizado (sem espaço vazio).
  // Modo investimento total / valor fechado de pacote mantém o bloco geral.
  const perServicePaymentMode = usesPerServicePaymentBlocks(quote);


  const startDate = parseLocalDate(quote.start_date);
  const endDate = parseLocalDate(quote.end_date);
  const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  const signatureContact = resolveSignatureContact((quote as any).signature_snapshot, agentProfile as any);
  const whatsappUrl = buildWhatsAppUrl(
    signatureContact.whatsapp || signatureContact.phone,
    t("whatsappGreeting", { destination: quote.destination }),
  );

  const handleToggleService = (index: number) => {
    setOpenServiceIndices(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  // ── Smart trip summary derived from services
  const introImages: string[] = (quote as any).destination_intro_images || [];
  const introText: string | null = (quote as any).destination_intro_text || null;
  // Fallback do hero resolvido acima (hooks antes dos retornos antecipados).
  const heroImage = introImages[0] || resolvedHeroFallback || null;
  const tripTitle = (quote as any).trip_title as string | undefined;

  const totalForBar = getEffectiveQuoteTotal(quote, quote.services);
  // Novo visual: somente prévia via ?visual=novo (não afeta links atuais).
  const modernPreview = typeof window !== "undefined" && isModernQuotePreview(window.location.search);

  // Highlights: custom edited list (if any) or auto-generated from services.
  const svcTypes = new Set((quote.services || []).map(s => s.service_type));
  const hotelSvc = (quote.services || []).find(s => s.service_type === "hotel") as any;
  const flightSvc = (quote.services || []).find(s => s.service_type === "flight") as any;
  const includedItems = resolveWhatsIncludedItems(quote);
  const highlights = includedItems.map((item) => {
    const iconId = effectiveIncludedIconId(item);
    const Icon = includedIconComponent(iconId);
    return {
      icon: <Icon className="h-4 w-4" aria-hidden="true" />,
      iconLabel: includedIconLabel(iconId),
      text: item.text,
    };
  });

  // Timeline nodes
  const timelineNodes: { icon: React.ReactNode; label: string }[] = [];
  if (flightSvc?.service_data?.origin_city) timelineNodes.push({ icon: <MapPin className="h-4 w-4" />, label: flightSvc.service_data.origin_city });
  if (flightSvc?.service_data?.destination_city || quote.destination) timelineNodes.push({ icon: <Plane className="h-4 w-4" />, label: flightSvc?.service_data?.destination_city || quote.destination });
  if (hotelSvc) timelineNodes.push({ icon: <Hotel className="h-4 w-4" />, label: `${days - 1 > 0 ? days - 1 : days} ${pluralize(publicLocale, days - 1 > 0 ? days - 1 : days, { one: t("nightOne"), other: t("nightOther") })}` });
  if (svcTypes.has("car_rental")) timelineNodes.push({ icon: <Car className="h-4 w-4" />, label: t("svc_car_rental") });
  if (svcTypes.has("attraction")) timelineNodes.push({ icon: <Ticket className="h-4 w-4" />, label: t("svc_attraction") });
  if (flightSvc?.service_data?.origin_city) timelineNodes.push({ icon: <Plane className="h-4 w-4 rotate-180" />, label: t("retorno") });


  return (
    <BookingCartProvider
      quote={quote as any}
      agentProfile={agentProfile as any}
      agencySlugOverride={agencySlugOverride}
      accessCodeOverride={accessCodeOverride}
      locale={publicLocale}
    >
    <div
      className="min-h-screen bg-[hsl(var(--background))]"
      style={brandThemeStyle(brandInput)}
    >
      {/* ─── Slim Premium Header ─── */}
      <header className="border-b border-border/20 bg-white/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-5 py-3 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            <FileText className="h-3.5 w-3.5 text-primary" /> {t("proposalBadge")}
          </span>
          <BrandText as="span" className="text-sm sm:text-base font-semibold tracking-tight text-foreground/85 truncate max-w-[55%] text-right">
            {agentProfile?.agency_name || t("exclusiveProposal")}
          </BrandText>
        </div>
      </header>

      {/* ─── HERO PREMIUM ─── */}
      <section className="relative w-full overflow-hidden">
        <div className="relative min-h-[520px] sm:min-h-[600px] w-full">
          {heroImage ? (
            <>
              <img
                src={heroImage}
                alt={quote.destination}
                className="absolute inset-0 h-full w-full object-cover scale-[1.02]"
                loading="eager"
                onError={heroImage === resolvedHeroFallback ? onHeroFallbackError : undefined}
              />
              {/* cinematic gradient overlay (only with image) */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/85" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(0,0,0,0.55),transparent_65%)]" />
            </>
          ) : (
            <>
              {/* Solid primary-blue base (no image) */}
              <div className="absolute inset-0 bg-primary" />
              {/* Subtle top sheen for depth */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-transparent" />
              {/* Soft dark wash only near the bottom for text contrast */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/55" />
            </>
          )}

          {/* floating agency logo badge — premium circular signature */}
          {agentProfile?.agency_logo_url && (
            <div className="absolute top-6 sm:top-8 left-1/2 -translate-x-1/2 z-10 h-28 w-28 sm:h-36 sm:w-36 overflow-hidden rounded-full bg-white shadow-[0_20px_60px_-12px_rgba(0,0,0,0.55)] ring-1 ring-black/[0.06] flex items-center justify-center">
              <img
                src={agentProfile.agency_logo_url}
                alt={agentProfile.agency_name || t("agencyAlt")}
                className="h-full w-full object-cover object-center"
              />
            </div>
          )}

          <div className="relative max-w-4xl mx-auto px-5 sm:px-8 pt-40 sm:pt-52 pb-20 sm:pb-24 flex flex-col items-center text-center text-white animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em]">
              <MapPin className="h-3 w-3" /> {quote.destination}
            </span>
            <h1 className="mt-4 text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-[-0.02em] max-w-3xl break-words text-balance drop-shadow-[0_2px_24px_rgba(0,0,0,0.45)]">
              {tripTitle || quote.destination}
            </h1>
            <p className="mt-4 text-base sm:text-xl font-light text-white/90 max-w-2xl leading-relaxed text-pretty">
              {tripTitle
                ? t("heroWithTitle", { name: quote.client_name })
                : t("heroNoTitle", {
                    days: `${days} ${pluralize(publicLocale, days, { one: "dia", other: "dias" })}`,
                    destination: quote.destination,
                    name: quote.client_name,
                  })}
            </p>

            {/* meta chips */}
            <div className="mt-7 flex flex-wrap justify-center gap-2 sm:gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-xs sm:text-sm font-medium">
                <Calendar className="h-4 w-4 opacity-80" />
                {formatDateShort(quote.start_date)} – {formatDateShort(quote.end_date)}
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-xs sm:text-sm font-medium">
                <Moon className="h-4 w-4 opacity-80" />
                {days > 1 && `${days - 1} ${pluralize(publicLocale, days - 1, { one: t("nightOne"), other: t("nightOther") })} / `}
                {days} {pluralize(publicLocale, days, publicLocale === "en-US" ? { one: "day", other: "days" } : publicLocale === "it-IT" ? { one: "giorno", other: "giorni" } : { one: "dia", other: "dias" })}
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-xs sm:text-sm font-medium">
                <Users className="h-4 w-4 opacity-80" />
                {quote.adults_count} {pluralize(publicLocale, quote.adults_count, { one: t("adultOne"), other: t("adultOther") })}
                {quote.children_count > 0 && ` + ${quote.children_count} ${pluralize(publicLocale, quote.children_count, { one: t("childOne"), other: t("childOther") })}`}
              </div>
              {flightSvc?.service_data?.origin_city && (
                <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-xs sm:text-sm font-medium">
                  <Plane className="h-4 w-4 opacity-80" />
                  {t("leavingFrom", { city: flightSvc.service_data.origin_city })}
                </div>
              )}
            </div>

          </div>

        </div>
      </section>

      <ModernQuoteShell
        enabled={modernPreview}
        className={cn("max-w-4xl mx-auto px-5 sm:px-8 pt-16 sm:pt-20 sm:pb-10 space-y-8 sm:space-y-10", modernPreview ? "pb-4" : "pb-12")}
        sidebar={null}
      >
        {/* ─── Smart Trip Highlights ─── */}
        <section className="-mt-32 sm:-mt-40 relative z-10 animate-fade-up">
          <div className="rounded-3xl bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)] border border-border/40 p-7 sm:p-9 transition-shadow duration-500 hover:shadow-[0_40px_100px_-30px_rgba(0,0,0,0.3)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80 mb-4">{t("whatsIncluded")}</p>
            <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-3 text-[15px] text-foreground/90 leading-snug">
                  <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
                    {h.icon}
                  </span>
                  <span className="font-medium">{h.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ─── Timeline visual ─── */}
        {timelineNodes.length >= 2 && (
          <section>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground text-center mb-5">{t("yourJourney")}</p>
            {/* Mobile: single-line horizontal scroll with edge fade indicating more items.
                Tablet/desktop: classic centered flex when space allows. */}
            <div className="relative">
              {/* Edge fade (mobile only) — sinaliza continuidade horizontal */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background to-transparent z-10 sm:hidden" />
              {/* Right arrow hint: appears only on mobile when more items are hidden. */}
              {journeyCanScrollRight && (
                <button
                  type="button"
                  onClick={() => {
                    const el = journeyScrollRef.current;
                    if (el) el.scrollBy({ left: el.clientWidth * 0.6, behavior: "smooth" });
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 z-20 sm:hidden h-8 w-8 rounded-full bg-background/90 border border-border shadow-sm flex items-center justify-center text-primary/80 animate-pulse"
                  aria-label={t("moreJourneySteps")}
                >
                  <ChevronsRight className="h-4 w-4" />
                </button>
              )}
              <div
                ref={journeyScrollRef}
                className="flex items-center gap-1 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none sm:justify-center sm:flex-wrap gap-y-3 px-1 -mx-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                role="list"
                aria-label={t("journeySteps")}
              >
                {timelineNodes.map((n, i) => (
                  <div key={i} className="flex items-center snap-start" role="listitem">
                    {/* Largura calculada para mostrar 3 itens inteiros + ~50% do 4º no mobile */}
                    <div className="flex flex-col items-center gap-1.5 w-[28vw] max-w-[110px] shrink-0 sm:w-auto sm:min-w-[110px]">
                      <div className="h-11 w-11 rounded-full border border-border shadow-sm flex items-center justify-center" style={{ background: "#ffffff", color: "hsl(var(--foreground))" }}>
                        {n.icon}
                      </div>
                      <span className="text-[11px] sm:text-xs font-medium text-foreground/80 text-center leading-tight">{n.label}</span>
                    </div>
                    {i < timelineNodes.length - 1 && (
                      <div className="h-px w-4 sm:w-10 bg-gradient-to-r from-border via-foreground/20 to-border mx-1 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ─── Destination Intro (auto-shown when content exists) ─── */}
        {(introText || introImages.length > 1) && (
          <DestinationIntroPublic
            text={introText}
            images={introImages.slice(1)}
            destination={quote.destination}
          />
        )}

        {/* ─── Services Section (collapsed by default) ─── */}
        {quote.services && quote.services.length > 0 && (
          <section className="space-y-5 animate-fade-up">
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary/80">{t("yourExperience")}</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("servicesIncludedHeading")}</h2>
              <p className="text-sm text-muted-foreground">{t("checkDetailsBelow")}</p>
            </div>
            {(() => {
              const renderCard = (service: QuoteService, collapsible = true) => {
                const index = quote.services?.findIndex((s) => s.id === service.id);
                return (
                  <CollapsibleServiceCard
                    key={service.id}
                    service={service}
                    showPrice={isNewLayout ? false : showDetailedPrices}
                    isOpen={openServiceIndices.has(index)}
                    onToggle={() => handleToggleService(index)}
                    showPaymentPerService={isNewLayout ? false : useServicePayment}
                    quote={quote}
                    collapsible={collapsible}
                    showInvestmentInline={
                      investmentLayout === "ungrouped" && showDetailedPrices
                    }
                  />
                );
              };

              const layout = buildQuoteSectionLayout((quote as any).sections, quote.services);
              const groups = visibleSectionGroups(layout);

              // Sem seções manuais → comportamento atual, inalterado.
              if (groups.length === 0) {
                return <div className="space-y-3">{quote.services?.map((s) => renderCard(s))}</div>;
              }

              return (
                <div className="space-y-3">
                  {groups.map((group) => (
                    <PublicSectionAccordion
                      key={group.section.id}
                      title={group.section.title}
                      locale={publicLocale}
                      count={countCommercialServices(group.services)}
                      icon={SECTION_ICONS[sectionIconKindForGroup(group.services)]}
                    >
                      {/* Seção com mais de um serviço: cada card vem recolhido e
                          abre ao clicar. Com um único serviço, o card fica aberto
                          e o colapso fica a cargo do acordeão da seção. */}
                      <div className="space-y-3">
                        {group.services.map((s) => renderCard(s, group.services.length > 1))}
                      </div>
                    </PublicSectionAccordion>
                  ))}
                  {layout.unsectioned.length > 0 && (
                    <div className="space-y-3 pt-1">{layout.unsectioned.map((s) => renderCard(s))}</div>
                  )}
                </div>

              );
            })()}
          </section>
        )}

        {/* ─── Documentos anexados (integrados ao roteiro, logo após os serviços) ─── */}
        <PublicQuoteDocuments
          shareToken={agencySlugOverride && accessCodeOverride ? undefined : token}
          agencySlug={agencySlugOverride}
          accessCode={accessCodeOverride}
        />

        {/* ─── Investment Highlight — premium, inverted hierarchy ─── */}
        {useNewInvestmentLayout && (!perServicePaymentMode || (quote as any).hide_investment_total !== true) && (
          <PublicInvestmentSummary
            quote={quote}
            services={quote.services || []}
            displayMode={
              (quote as any).hide_investment_total ? "detailed" : "both"
            }
            groupingMode={investmentLayout === "ungrouped" ? "ungrouped" : "grouped"}
            globalPayment={{
              mode: ((quote as any).payment_display_mode || "full_payment") as any,
              installments: (quote as any).installments_count || 10,
              entryPercentage: (quote as any).entry_percentage || 0,
              fullPaymentDiscountPercent: (quote as any).full_payment_discount_percent || 0,
              methodLabel: ((quote as any).payment_method_label as string | null) || null,
            }}
            useServicePayment={useServicePayment}
            paymentTerms={paymentTerms}
            hideServiceList={
              perServicePaymentMode ||
              (investmentLayout === "ungrouped" && showDetailedPrices)
            }
          />
        )}


        {!useNewInvestmentLayout && (quote as any).show_investment_section !== false && (() => {
          const mode = (quote as any).payment_display_mode || "full_payment";
          const installments = (quote as any).installments_count || 10;
          const entryPct = (quote as any).entry_percentage || 0;
          const discountPct = (quote as any).full_payment_discount_percent || 0;
          const methodLabel = formatPaymentMethodsInline((quote as any).payment_method_label) || null;
          const total = totalForBar;
          // "Por pessoa" é só leitura do valor: nada é multiplicado nem dividido.
          const perPerson = isPerPersonPricing(quote);
          const basisSuffix = perPerson ? ` ${t("perPersonNote")}` : "";
          // Adicionais na entrada (somente no modo consolidado + parcelado com entrada)
          const entryExtras: QuoteEntryExtra[] =
            investmentLayout === "consolidated" && mode === "installments_with_entry"
              ? ((quote as any).entry_extras as QuoteEntryExtra[] | undefined) || []
              : [];
          const extrasTotal = computeExtrasTotal(entryExtras, total);
          const visibleExtras = entryExtras.filter((e) => e.visible_to_client);
          const investimentoTotal = total + extrasTotal;

          const headlineTotal = mode === "full_payment" && discountPct > 0
            ? total * (1 - discountPct / 100)
            : investimentoTotal;
          const isTotalOnly = mode === "total_only";

          let primaryDisplay: React.ReactNode = null;
          let secondaryDisplay: React.ReactNode = null;

          if (mode === "installments") {
            const installmentValue = total / (installments || 1);
            primaryDisplay = (
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  A partir de
                </span>
                <span className="text-[1.75rem] sm:text-[2.5rem] font-bold tracking-tight text-primary leading-tight">
                  {installments}x de {formatCurrency(installmentValue)}
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  sem juros{methodLabel ? ` • ${methodLabel}` : ""}
                </span>
              </div>
            );
            secondaryDisplay = (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mt-4">
                <span>{t("cashValueLabel")}</span>
                <span className="font-medium text-foreground/80">{formatCurrency(headlineTotal)}{basisSuffix}</span>
                {discountPct > 0 && (
                  <span className="line-through text-muted-foreground/60">{formatCurrency(total)}</span>
                )}
              </div>
            );
          } else if (mode === "installments_with_entry") {
            const baseEntry = total * (entryPct / 100);
            const entryValue = baseEntry + extrasTotal;
            const remainder = Math.max(0, investimentoTotal - entryValue);
            const installmentValue = remainder / (installments || 1);
            primaryDisplay = (
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  Condição especial
                </span>
                <span className="text-[1.5rem] sm:text-[2.25rem] font-bold tracking-tight text-primary leading-tight text-center">
                  Entrada de {formatCurrency(entryValue)} + {installments}x de {formatCurrency(installmentValue)}
                </span>
                {methodLabel && (
                  <span className="text-xs text-muted-foreground mt-1">{methodLabel}</span>
                )}
              </div>
            );
            secondaryDisplay = (
              <div className="flex flex-col items-center justify-center gap-1 text-sm text-muted-foreground">
                <div className="flex items-center justify-center gap-2">
                  <span>{perPerson ? t("perPersonValueLabel") : t("totalValueLabel")}</span>
                  <span className="font-medium text-foreground/80">{formatCurrency(investimentoTotal)}</span>
                </div>
                {visibleExtras.length > 0 && (
                  <ul className="text-xs text-muted-foreground/90 space-y-0.5">
                    {visibleExtras.map((e) => (
                      <li key={e.id}>
                        + {e.description?.trim() || ENTRY_EXTRA_TYPE_LABELS[e.type]}:{" "}
                        <span className="font-medium text-foreground/80">
                          {formatCurrency(computeExtraAmount(e, total))}
                        </span>
                        {" "}na entrada
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          } else if (!isTotalOnly && discountPct > 0) {
            primaryDisplay = (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-primary/80">
                  {t("specialCashCondition")}
                </span>
                <span className="text-[1.75rem] sm:text-[2.25rem] font-bold tracking-tight text-foreground leading-tight">
                  {formatCurrency(headlineTotal)}
                </span>
                <span className="text-sm text-muted-foreground line-through mt-1">{formatCurrency(total)}</span>
              </div>
            );
            secondaryDisplay = (
              <p className="text-sm font-medium text-primary">
                {t("discountApplied", { percent: discountPct })}{methodLabel ? ` • ${methodLabel}` : ""}
              </p>
            );
          } else {
            primaryDisplay = (
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  {perPerson ? t("perPersonValue") : isTotalOnly ? t("totalTripValue") : t("investment")}
                </span>
                <span className="text-[1.75rem] sm:text-[2.5rem] font-bold tracking-tight text-primary leading-tight">
                  {formatCurrency(total)}
                </span>
                {!isTotalOnly && methodLabel && (
                  <span className="text-xs text-muted-foreground mt-1">{methodLabel}</span>
                )}
              </div>
            );
            secondaryDisplay = isTotalOnly
              ? null
              : <p className="text-sm text-muted-foreground mt-4">{t("installmentsAvailable")}</p>;
          }

          return (
            <section
              className="rounded-2xl border border-primary/25 bg-white p-6 sm:p-7 animate-fade-up"
              aria-labelledby="investimento-total-title"
            >
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center gap-5 md:gap-8">
                <div className="flex flex-col items-center text-center">
                  <span
                    className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
                    aria-hidden="true"
                  >
                    <Wallet className="h-5 w-5" />
                  </span>
                  <p
                    id="investimento-total-title"
                    className="mt-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-primary/80"
                  >
                    {perPerson ? t("perPersonInvestmentTitle") : t("totalInvestmentTitle")}
                  </p>
                  <div className="mt-4 flex flex-col items-center gap-1">
                    <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                      {t("passengerCount")}
                    </p>
                    <p className="text-base sm:text-lg font-semibold text-primary">
                      {buildPassengerLabel(quote, publicLocale)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-full rounded-2xl border border-primary/20 bg-white shadow-sm px-6 sm:px-8 py-5 sm:py-6 text-center">
                    {primaryDisplay}
                    {perPerson && (
                      <p
                        data-price-basis="per_person"
                        className="mt-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-primary"
                      >
                        {t("perPersonNote")}
                      </p>
                    )}
                  </div>
                  {secondaryDisplay && <div className="mt-3">{secondaryDisplay}</div>}
                </div>
              </div>
            </section>
          );
        })()}

        {/* ─── Commercial CTA block (Scenario B: no total) ─── */}
        {!useNewInvestmentLayout && (quote as any).show_investment_section === false && !useServicePayment && (
          <section className="relative overflow-hidden rounded-3xl border border-border/40 bg-gradient-to-b from-white to-muted/30 p-8 sm:p-12 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.18)] animate-fade-up">
            <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
            <div className="relative text-center space-y-5 max-w-xl mx-auto">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary/80">{t("flexibleConditionsTag")}</p>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {t("buildBestPaymentTitle")}
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t("buildBestPaymentBody")}
              </p>
              {whatsappUrl && (
                <div className="pt-3 flex justify-center">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white px-9 py-4 font-semibold text-sm shadow-[0_10px_30px_-8px_rgba(37,211,102,0.55)] transition-all hover:scale-[1.02] w-full sm:w-auto"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>{t("talkToConsultant")}</span>
                  </a>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── Payment terms ─── */}
        {!useNewInvestmentLayout && paymentTerms && (
          <div className="rounded-2xl border border-border/40 bg-card p-6 sm:p-8 animate-fade-up">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="h-4 w-4 text-primary" />
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{t("paymentConditions")}</h3>
            </div>
            <div className="text-sm text-foreground/85 leading-relaxed"><FormattedText preserveBlankLines>{paymentTerms}</FormattedText></div>
          </div>
        )}

        {/* ─── Acesso ao carrinho (mesma revisão do carrinho fixo) ─── */}
        <BookingCartCta />

        {/* ─── Validity ─── */}
        <div className="text-center space-y-1">
          {validUntil && (
            <p className="text-sm font-medium text-foreground">
              {t("validUntil", { date: formatDate(validUntil) })}
            </p>
          )}
          {validityDisclaimer && (
            <div className="text-xs text-muted-foreground">
              <FormattedText preserveBlankLines>{validityDisclaimer}</FormattedText>
            </div>
          )}
          {!validUntil && !validityDisclaimer && (
            <p className="text-xs text-muted-foreground">
              {t("defaultValidityDisclaimer")}
            </p>
          )}
        </div>

        {/* ─── Agent Signature ─── */}
        {(agentProfile || (quote as any).signature_snapshot) && (
          <section className="relative overflow-hidden rounded-3xl border border-border/30 bg-white shadow-[0_12px_40px_-16px_rgba(0,0,0,0.12)] animate-fade-up">
            <div className="relative px-5 sm:px-7 py-6 sm:py-7">
              {/* Title: centered relative to the entire white card */}
              <p className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.28em] text-primary/80 whitespace-nowrap text-center mb-4 sm:mb-5">
                {!signatureContact.title || /^(Sua consultora de viagens|Seu consultor de viagens)$/i.test(signatureContact.title.trim()) ? t("defaultConsultantTitle") : signatureContact.title}
              </p>

              {/* MOBILE: horizontal layout matching reference image */}
              <div className="sm:hidden flex items-center gap-4">
                {/* Avatar */}
                <div className="shrink-0">
                  {signatureContact.photo_url ? (
                    <img
                      src={signatureContact.photo_url}
                      alt={signatureContact.name}
                      className="h-16 w-16 rounded-full object-cover shadow-[0_4px_14px_-4px_rgba(0,0,0,0.18)] ring-[3px] ring-white"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground text-xl font-bold shadow-[0_4px_14px_-4px_rgba(0,0,0,0.18)] ring-[3px] ring-white">
                      {signatureContact.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 space-y-0.5 pt-0.5">
                  <p className="text-lg font-bold tracking-tight text-foreground leading-tight">
                    {signatureContact.name}
                  </p>
                  {agentProfile?.agency_name && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Briefcase className="h-3 w-3 text-primary/70 shrink-0" />
                      <BrandText as="span" className="font-medium">{agentProfile.agency_name}</BrandText>
                    </div>
                  )}
                  {agentProfile && (agentProfile.city || agentProfile.state) && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground/80">
                      <MapPin className="h-3 w-3 text-primary/60 shrink-0" />
                      <span>{[agentProfile.city, agentProfile.state].filter(Boolean).join(", ")}</span>
                    </div>
                  )}
                  <p className="pt-1 text-xs text-foreground/60 leading-snug italic">
                    "{signatureContact.custom_message || t("defaultSignatureMessage")}"
                  </p>
                  {signatureContact.email && (
                    <p className="text-[11px] text-muted-foreground">{signatureContact.email}</p>
                  )}
                </div>
              </div>

              {modernPreview && whatsappUrl && (
                <div className="mt-5 sm:hidden">
                  <Button asChild className="w-full gap-2 rounded-full">
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                      <WhatsAppIcon className="h-4 w-4 shrink-0" />
                      {t("talkOnWhatsApp")}
                    </a>
                  </Button>
                </div>
              )}

              {/* DESKTOP/TABLET: 3-col horizontal layout */}
              <div className="hidden sm:flex items-center gap-5 lg:gap-7">
                {/* ── Col 1: Logo / Avatar ── */}
                <div className="shrink-0 flex items-center justify-center">
                  {signatureContact.photo_url ? (
                    <img
                      src={signatureContact.photo_url}
                      alt={signatureContact.name}
                      className="h-[72px] w-[72px] lg:h-20 lg:w-20 rounded-full object-cover shadow-[0_4px_14px_-4px_rgba(0,0,0,0.18)] ring-[3px] ring-white"
                    />
                  ) : (
                    <div className="h-[72px] w-[72px] lg:h-20 lg:w-20 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground text-2xl font-bold shadow-[0_4px_14px_-4px_rgba(0,0,0,0.18)] ring-[3px] ring-white">
                      {signatureContact.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Divider */}
                <div className="w-px h-14 lg:h-16 bg-border/40 shrink-0" />

                {/* ── Col 2: Info ── */}
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xl lg:text-[1.65rem] font-bold tracking-tight text-foreground leading-tight">
                    {signatureContact.name}
                  </p>
                  {agentProfile?.agency_name && (
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Briefcase className="h-3.5 w-3.5 text-primary/70 shrink-0" />
                      <BrandText as="span" className="font-medium">{agentProfile.agency_name}</BrandText>
                    </div>
                  )}
                  {agentProfile && (agentProfile.city || agentProfile.state) && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground/80">
                      <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                      <span>{[agentProfile.city, agentProfile.state].filter(Boolean).join(", ")}</span>
                    </div>
                  )}
                  <p className="pt-1 text-sm text-foreground/60 leading-snug italic">
                    "{signatureContact.custom_message || t("defaultSignatureMessage")}"
                  </p>
                  {signatureContact.email && (
                    <p className="text-[11px] text-muted-foreground">{signatureContact.email}</p>
                  )}
                </div>

                {/* Divider */}
                <div className="w-px h-14 lg:h-16 bg-border/40 shrink-0" />

                {/* ── Col 3: CTA ── */}
                <div className="shrink-0 flex items-center">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white px-6 lg:px-7 py-3 font-semibold text-sm shadow-[0_6px_20px_-6px_rgba(37,211,102,0.45)] transition-all hover:scale-[1.03] whitespace-nowrap"
                    >
                      <WhatsAppIcon className="h-5 w-5 shrink-0" />
                      <span>{t("talkOnWhatsApp")}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </ModernQuoteShell>

      {/* No novo visual, o contato fica na assinatura; só o carrinho permanece fixo. */}
      {!modernPreview && whatsappUrl && <MobileFloatingCta href={whatsappUrl} />}

      {/* ─── Carrinho persistente + modal amplo de solicitação ─── */}
      <BookingCartLauncher />
      <BookingCartDialog />
    </div>
    </BookingCartProvider>
  );
}
