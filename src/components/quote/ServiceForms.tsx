import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { analyzeFlight, computeFlightStatus, formatMissingFlightFields, resolveFlightSaveTotal } from "./flight-wizard/flightStatus";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Plus, ImageIcon, X, Loader2, Pencil, ChevronDown, ChevronUp, ArrowUp, ArrowDown, Plane, Trash2, Hotel, MapPin, CheckCircle2, DollarSign, Settings2, Car, ImageOff } from "lucide-react";
import { PlacesAutocomplete } from "@/components/ui/PlacesAutocomplete";
import { Badge } from "@/components/ui/badge";
import { GoogleHotelPhotos } from "@/components/shared/GoogleHotelPhotos";
import { InternetPhotosPicker } from "@/components/shared/InternetPhotosPicker";
import {
  useImageUrlImport,
  ImageUrlImportTrigger,
  ImageUrlImportPanel,
} from "@/components/shared/ImageUrlImportField";
import { AttractionAISuggestions } from "@/components/quote/AttractionAISuggestions";
import { MAX_ATTRACTION_PHOTOS } from "@/lib/attractionSuggestions";
import { HotelPhotoSearch } from "@/components/quote/HotelPhotoSearch";
import { HotelPhotoGallery } from "@/components/quote/HotelPhotoGallery";
import { AgencyLibraryPicker } from "@/components/image-library/AgencyLibraryPicker";
import { AirportSearchInput } from "@/components/quote/AirportSearchInput";
import { RequiredFieldsScope, ServiceFormActions } from "@/components/quote/RequiredFieldsScope";
import { focusFirstInvalidField } from "@/lib/serviceFormRequired";
import { buildServicePrefill, type ServicePrefill } from "@/lib/serviceFormPrefill";
import { AttractionFareCompositionEditor } from "@/components/quote/AttractionFareCompositionEditor";
import {
  autoSyncDefaultComposition,
  billableQuantity,
  computeAttractionTotal,
  formatCompositionLabel,
  needsReview,
  normalizeComposition,
  totalQuantity as fareTotalQuantity,
  type AttractionFareComposition,
} from "@/lib/attractionFareComposition";
import { useServiceImages } from "@/hooks/useServiceImages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MAX_HOTEL_RATES, MEAL_PLAN_LABELS, sanitizeExtraRates, type HotelExtraRate } from "@/lib/hotelRates";
import { Textarea } from "@/components/ui/textarea";
import { RichTextareaWithTemplate } from "@/components/notes/RichTextareaWithTemplate";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type {
  ServiceType, FlightData, HotelData, CarRentalData, TransferData,
  AttractionData, InsuranceData, CruiseData, OtherServiceData,
  RailTransportData, RailTransportType, RailTransportClass,
} from "@/types/quote";
import { RAIL_TYPE_LABELS, RAIL_CLASS_LABELS } from "@/types/quote";
import {
  CRUISE_CABIN_TYPES,
  baseCabinPrice,
  cabinOptionLabel,
  ensureSingleBase,
  newCabinId,
  normalizeCruiseCabins,
  parseShipVideoUrl,
  type CruiseCabinOption,
} from "@/lib/cruiseCabins";
import { FlightWizard, FlightModeChooser, type WizardFlightDraft } from "./flight-wizard/FlightWizard";
import { syncFirstLegDate } from "@/lib/flightLegDateSync";
import { AirfareSmartImport } from "./flight-wizard/AirfareSmartImport";
import { HotelSmartImport } from "./hotel-import/HotelSmartImport";
import { CarRentalSmartImport } from "./car-rental-import/CarRentalSmartImport";
import { Sparkles, Ticket, Shield, Ship, Map as MapIcon, Package, TramFront } from "lucide-react";
import { GenericServiceSmartImport, type GenericServiceKey } from "./service-import/GenericServiceSmartImport";
import { SERVICE_IMPORT_CONFIGS } from "./service-import/serviceImportConfigs";
import { ServiceModeChooser } from "./ServiceModeChooser";
import { SEGMENT_TYPE_OPTIONS, classifySegments, classifyReturnSegments, splitFlightLegs } from "@/lib/flightSegments";
import type { SegmentType } from "@/types/quote";
import { useAirports } from "@/hooks/useAirports";
import { fetchPlaceMetadata, extractPlaceDescription } from "@/lib/hotelMetadata";
import { suggestServiceDescription } from "@/lib/serviceDescriptionSuggestion";
import { TripPeriodField, parseYMD, toYMD } from "@/components/shared/TripPeriodField";
import { IncludedIconPicker } from "@/components/quote/IncludedIconPicker";
import { includedIconComponent, includedIconLabel, sanitizeIncludedIconId, type IncludedIconId } from "@/lib/includedIcons";


/** Parse "YYYY-MM-DD" as a local date to avoid UTC-shift bug (-1 day).
 * Returns undefined for empty/invalid input (e.g. "25 Set" from AI import
 * when the year is not visible in the document) so downstream date-fns
 * `format()` calls don't throw RangeError: Invalid time value. */
function parseLocalDate(dateStr: string | null | undefined): Date | undefined {
  if (!dateStr || typeof dateStr !== "string") return undefined;
  const datePart = dateStr.length > 10 ? dateStr.slice(0, 10) : dateStr;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!m) return undefined;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (isNaN(dt.getTime()) || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
    return undefined;
  }
  return dt;
}

interface ServiceFormProps {
  serviceType: ServiceType;
  onSubmit: (data: any, amount: number, optionLabel?: string, description?: string, imageUrl?: string, imageUrls?: string[]) => Promise<void> | void;
  /** Opcional: adiciona vários serviços de uma vez (usado pela importação de documento com vários hotéis). */
  onSubmitMany?: (items: Array<{ service_data: any; amount: number; option_label?: string; description?: string }>) => Promise<void> | void;

  onCancel: () => void;
  isLoading?: boolean;
  showOptionLabel?: boolean;
  tripStartDate?: Date;
  tripEndDate?: Date;
  adultsCount?: number;
  childrenCount?: number;
  /** When editing, pass the existing service data to pre-fill the form */
  initialData?: { service_data: any; amount: number; option_label?: string | null; description?: string | null; image_url?: string | null; image_urls?: string[] };
  /** Optional slot rendered between total/notes and action buttons — receives live computed amount */
  paymentSlot?: ((liveAmount: number) => React.ReactNode) | React.ReactNode;
  /** Optional slot for photo upload */
  photoSlot?: React.ReactNode;
  /** Optional slot rendered immediately before the actions in Outros Serviços. */
  supplierSlot?: React.ReactNode;
  /** Destino/contexto do orçamento — usado para priorizar buscas de lugares. */
  destinationContext?: string | null;
  /** Sugestões editáveis derivadas do orçamento/oportunidade (destino, datas, passageiros). */
  prefill?: ServicePrefill;
  /** Called when the service mode chooser becomes active/inactive so the parent modal can adapt its layout */
  onChooserActiveChange?: (active: boolean) => void;

}

/** Resolve paymentSlot: if it's a function, call with amount; otherwise render as-is */
function renderPaymentSlot(slot: ServiceFormProps['paymentSlot'], amount: number): React.ReactNode {
  if (typeof slot === 'function') return slot(amount);
  return slot;
}

/** Helper: disable dates outside trip range */
/** Etiqueta opcional compartilhada — mesmo padrão visual de aéreo/hospedagem. */
function OptionLabelField({ control, visible, placeholder }: { control: any; visible?: boolean; placeholder?: string }) {
  if (!visible) return null;
  return (
    <FormField control={control} name="option_label" render={({ field }) => (
      <FormItem><FormLabel>Etiqueta (opcional)</FormLabel><FormControl><Input placeholder={placeholder || "Ex: Opção recomendada"} {...field} /></FormControl><FormMessage /></FormItem>
    )} />
  );
}

function makeDateDisabler(tripStart?: Date, tripEnd?: Date) {
  if (!tripStart || !tripEnd) return undefined;
  return (date: Date) => date < tripStart || date > tripEnd;
}

/** Helper: default month for calendar to show trip start */
function defaultMonth(tripStart?: Date) {
  return tripStart || undefined;
}

/* ━━━━━━━━━━━━━━━━━━━ FLIGHT FORM ━━━━━━━━━━━━━━━━━━━ */
function formatCurrencyInline(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

const flightLegSchema = z.object({
  leg_date: z.string().optional(),
  airport_origin: z.string().optional(),
  airport_destination: z.string().optional(),
  origin_airport_name: z.string().optional(),
  destination_airport_name: z.string().optional(),
  departure_time: z.string().optional(),
  arrival_time: z.string().optional(),
  flight_number: z.string().optional(),
  // Extended fields from AI import (passthrough — not rendered but preserved)
  airline: z.string().optional(),
  origin_city: z.string().optional(),
  destination_city: z.string().optional(),
  duration: z.string().optional(),
  stops: z.union([z.number(), z.string()]).nullable().optional(),
  equipment: z.string().optional(),
  cabin: z.string().optional(),
  fare_basis: z.string().optional(),
  baggage_text: z.string().optional(),
  // Metadados de bagagem podem chegar como texto ("1 mala de 23kg"), número ou
  // booleano (importador de voos e pacotes). Nunca devem travar o salvamento.
  baggage_carry_on: z.union([z.boolean(), z.string(), z.number()]).nullable().optional(),
  baggage_hand: z.union([z.boolean(), z.string(), z.number()]).nullable().optional(),
  baggage_checked: z.union([z.boolean(), z.string(), z.number()]).nullable().optional(),
  baggage_checked_count: z.union([z.number(), z.string()]).nullable().optional(),
  alert: z.string().optional(),
  segment_type: z.string().optional(),
}).passthrough();

const emptyLeg = (): z.infer<typeof flightLegSchema> => ({ leg_date: "", airport_origin: "", airport_destination: "", departure_time: "", arrival_time: "", flight_number: "" });

/** Normalize old single-leg data to multi-leg arrays */
function normalizeLegs(init: any): {
  outbound: z.infer<typeof flightLegSchema>[];
  internal: z.infer<typeof flightLegSchema>[];
  return_: z.infer<typeof flightLegSchema>[];
} {
  const split = splitFlightLegs(init) as unknown as {
    outbound: z.infer<typeof flightLegSchema>[];
    internal: z.infer<typeof flightLegSchema>[];
    return_: z.infer<typeof flightLegSchema>[];
  };
  let { outbound, internal, return_ } = split;
  if (!outbound.length) outbound = [emptyLeg()];
  if (!return_.length) return_ = [emptyLeg()];
  // internal stays empty by default — section only appears when user adds a leg
  return { outbound, internal, return_ };
}

/**
 * Valores por pessoa nunca são obrigatórios: um pacote fechado pode ser salvo
 * sem detalhar preço por serviço. Campo vazio, nulo ou inválido vira 0.
 */
const optionalPriceField = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}, z.number().min(0)).optional().default(0);

const flightSchema = z.object({
  option_label: z.string().optional(),
  service_description: z.string().optional(),
  origin_city: z.string().optional(),
  destination_city: z.string().optional(),
  airline: z.string().optional(),
  departure_date: z.date().optional().nullable(),
  return_date: z.date().optional().nullable(),
  is_one_way: z.boolean(),
  includes_baggage: z.boolean(),
  includes_boarding_fee: z.boolean(),
  fees_amount: optionalPriceField,
  charge_fees_first_installment: z.boolean().optional(),
  adult_price: optionalPriceField,
  child_price: optionalPriceField,
  is_unit_price: z.boolean(),
  notes: z.string().optional(),
  outbound_legs: z.array(flightLegSchema),
  return_legs: z.array(flightLegSchema),
  internal_legs: z.array(flightLegSchema),
});

function FlightLegFields({ legs, onChange, label, direction, defaultSegmentType }: { legs: z.infer<typeof flightLegSchema>[]; onChange: (legs: z.infer<typeof flightLegSchema>[]) => void; label: string; direction: "outbound" | "return" | "internal"; defaultSegmentType?: SegmentType }) {
  const { getAirport } = useAirports();
  const airportHint = (code?: string, fallbackCity?: string) => {
    const c = (code || "").toUpperCase().trim();
    if (c.length !== 3) return "";
    const info = getAirport(c);
    if (info) return `${c} • ${info.city} • ${info.name}`;
    if (fallbackCity) return `${c} • ${fallbackCity}`;
    return "";
  };
  const updateLeg = (idx: number, field: string, value: any) => {
    const updated = legs.map((l, i) => i === idx ? { ...l, [field]: value } : l);
    onChange(updated);
  };
  /** Grava vários campos do trecho de uma vez (seleção estruturada de aeroporto). */
  const updateLegFields = (idx: number, fields: Record<string, any>) => {
    onChange(legs.map((l, i) => i === idx ? { ...l, ...fields } : l));
  };
  const addLeg = () => {
    const leg = emptyLeg();
    if (defaultSegmentType) (leg as any).segment_type = defaultSegmentType;
    onChange([...legs, leg]);
  };
  const removeLeg = (idx: number) => {
    if (legs.length <= 1) return;
    onChange(legs.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">✈ {label}</p>
      {legs.map((leg, idx) => (
        <div key={idx} className="relative border border-border/30 rounded-md p-3 space-y-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-muted-foreground">Trecho {idx + 1}</span>
            {legs.length > 1 && (
              <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeLeg(idx)}>
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-muted-foreground">Data do voo</label>
              <Input type="date" value={leg.leg_date || ""} onChange={e => updateLeg(idx, "leg_date", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Aeroporto de origem</label>
              <div className="mt-1">
                <AirportSearchInput
                  aria-label="Aeroporto de origem"
                  value={leg.airport_origin || ""}
                  onChange={(v) => updateLeg(idx, "airport_origin", v)}
                  onSelect={(airport) => updateLegFields(idx, {
                    airport_origin: airport.iata,
                    origin_airport_name: airport.name,
                    origin_city: airport.city,
                  })}
                />
              </div>
              {airportHint(leg.airport_origin, leg.origin_city) && (
                <p className="text-[11px] text-muted-foreground mt-1 truncate" title={airportHint(leg.airport_origin, leg.origin_city)}>
                  {airportHint(leg.airport_origin, leg.origin_city)}
                </p>
              )}
              <Input
                placeholder="Nome público (ex.: Aeroporto de Joinville)"
                value={leg.origin_airport_name || ""}
                onChange={e => updateLeg(idx, "origin_airport_name", e.target.value)}
                className="h-8 text-sm mt-1"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Aeroporto de destino</label>
              <div className="mt-1">
                <AirportSearchInput
                  aria-label="Aeroporto de destino"
                  value={leg.airport_destination || ""}
                  onChange={(v) => updateLeg(idx, "airport_destination", v)}
                  onSelect={(airport) => updateLegFields(idx, {
                    airport_destination: airport.iata,
                    destination_airport_name: airport.name,
                    destination_city: airport.city,
                  })}
                />
              </div>
              {airportHint(leg.airport_destination, leg.destination_city) && (
                <p className="text-[11px] text-muted-foreground mt-1 truncate" title={airportHint(leg.airport_destination, leg.destination_city)}>
                  {airportHint(leg.airport_destination, leg.destination_city)}
                </p>
              )}
              <Input
                placeholder="Nome público (ex.: Aeroporto de Guarulhos)"
                value={leg.destination_airport_name || ""}
                onChange={e => updateLeg(idx, "destination_airport_name", e.target.value)}
                className="h-8 text-sm mt-1"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-muted-foreground">Horário de saída</label>
              <Input type="time" value={leg.departure_time || ""} onChange={e => updateLeg(idx, "departure_time", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Horário de chegada</label>
              <Input type="time" value={leg.arrival_time || ""} onChange={e => updateLeg(idx, "arrival_time", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Nº do voo</label>
              <Input placeholder="LA8084" value={leg.flight_number || ""} onChange={e => updateLeg(idx, "flight_number", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-muted-foreground">Companhia</label>
              <Input placeholder="LATAM" value={leg.airline || ""} onChange={e => updateLeg(idx, "airline", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Duração</label>
              <Input placeholder="11:25" value={leg.duration || ""} onChange={e => updateLeg(idx, "duration", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Paradas</label>
              <Input type="number" min={0} placeholder="0" value={leg.stops ?? ""} onChange={e => updateLeg(idx, "stops", e.target.value === "" ? undefined : Number(e.target.value))} className="h-8 text-sm mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-muted-foreground">Equipamento</label>
              <Input placeholder="77W / 320" value={leg.equipment || ""} onChange={e => updateLeg(idx, "equipment", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Cabine</label>
              <Input placeholder="Econômica / Executiva" value={leg.cabin || ""} onChange={e => updateLeg(idx, "cabin", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Base tarifária</label>
              <Input placeholder="YBXOBR" value={leg.fare_basis || ""} onChange={e => updateLeg(idx, "fare_basis", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-1">
            <div>
              <label className="text-xs text-muted-foreground">Bagagem</label>
              <Input placeholder="1 bagagem de mão + 1 despachada de 23kg" value={leg.baggage_text || ""} onChange={e => updateLeg(idx, "baggage_text", e.target.value)} className="h-8 text-sm mt-1" />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Alerta / Observação do trecho</label>
            <Input placeholder="Conexão longa, troca de aeroporto…" value={leg.alert || ""} onChange={e => updateLeg(idx, "alert", e.target.value)} className="h-8 text-sm mt-1" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Tipo do trecho</label>
            <select
              value={(leg.segment_type as string) || ""}
              onChange={e => updateLeg(idx, "segment_type", e.target.value || undefined)}
              className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value="">Não classificado</option>
              {SEGMENT_TYPE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={addLeg} className="text-xs">
        <Plus className="h-3 w-3 mr-1" /> Adicionar trecho
      </Button>
      {legs.length > 1 && direction !== "internal" && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs ml-2"
          onClick={() => {
            const types = direction === "return" ? classifyReturnSegments(legs as any) : classifySegments(legs as any);
            onChange(legs.map((l, i) => ({ ...l, segment_type: types[i] || (l.segment_type as SegmentType) })));
          }}
        >
          Classificar trechos automaticamente
        </Button>
      )}
    </div>
  );
}

function FlightForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, adultsCount: quoteAdults = 1, childrenCount: quoteChildren = 0, paymentSlot, photoSlot, prefill }: Omit<ServiceFormProps, "serviceType">) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init = initialData?.service_data;
  // Passageiros desta passagem: podem diferir do total do orçamento (ex.: parte do grupo já tem aéreo).
  const importedPax = Number(init?.imported_summary?.passengers) || 0;
  const [adultsCount, setAdultsCount] = useState<number>(
    typeof init?.adults_count === "number" ? init.adults_count : importedPax > 0 ? Math.min(importedPax, Math.max(quoteAdults, 1)) : quoteAdults,
  );
  const [childrenCount, setChildrenCount] = useState<number>(
    typeof init?.children_count === "number" ? init.children_count : importedPax > 0 ? 0 : quoteChildren,
  );
  const normalizedLegs = normalizeLegs(init);
  const hasImportedLegs =
    (init?.outbound_legs?.length ?? 0) > 0 || (init?.return_legs?.length ?? 0) > 0 || (init?.internal_legs?.length ?? 0) > 0;
  const [showFlightDetails, setShowFlightDetails] = useState(hasImportedLegs);
  const [showPricing, setShowPricing] = useState(false);
  const [showExtras, setShowExtras] = useState(false);
  const [outboundLegs, setOutboundLegs] = useState(normalizedLegs.outbound);
  const [returnLegs, setReturnLegs] = useState(normalizedLegs.return_);
  const [internalLegs, setInternalLegs] = useState(normalizedLegs.internal);

  // Passagens importadas podem ter só o total: sugere o valor por adulto equivalente.
  const initialAdultPrice = (() => {
    const saved = Number(init?.adult_price) || 0;
    if (saved > 0) return saved;
    const amount = Number(initialData?.amount) || 0;
    const kids = Number(init?.child_price) || 0;
    if (amount > 0 && kids === 0 && adultsCount > 0) return +(amount / adultsCount).toFixed(2);
    return 0;
  })();
  const pricingTouchedRef = useRef(false);
  const isOneWayInit = init?.return_date ? false : !tripEndDate || (init && !init.return_date);
  const [isOneWay, setIsOneWay] = useState(init?.is_one_way ?? isOneWayInit ?? false);

  const form = useForm<z.infer<typeof flightSchema>>({
    resolver: zodResolver(flightSchema),
    defaultValues: {
      option_label: initialData?.option_label || "", service_description: initialData?.description || "",
      origin_city: init?.origin_city || "", destination_city: init?.destination_city || prefill?.destination_city || "",
      airline: init?.airline || "",
      includes_baggage: init?.includes_baggage ?? true, includes_boarding_fee: init?.includes_boarding_fee ?? true,
      fees_amount: (init as any)?.fees_amount ?? 0,
      charge_fees_first_installment: (init as any)?.charge_fees_first_installment ?? false,
      adult_price: initialAdultPrice, child_price: init?.child_price || 0,
      is_unit_price: true,
      is_one_way: init?.is_one_way ?? isOneWayInit ?? false,
      notes: init?.notes || "",
      departure_date: init?.departure_date ? parseLocalDate(init.departure_date) : tripStartDate,
      return_date: init?.return_date ? parseLocalDate(init.return_date) : (isOneWayInit ? undefined : tripEndDate),
      outbound_legs: normalizedLegs.outbound,
      return_legs: normalizedLegs.return_,
      internal_legs: normalizedLegs.internal,
    },
  });

  const isUnitPrice = true;
  const adultPrice = form.watch("adult_price");
  const childPrice = form.watch("child_price");
  const watchedAirline = form.watch("airline");
  const watchedOrigin = form.watch("origin_city");
  const watchedDestination = form.watch("destination_city");
  const watchedDeparture = form.watch("departure_date");
  const watchedReturn = form.watch("return_date");

  const totalAdults = adultPrice * adultsCount;
  const totalChildren = childPrice * childrenCount;
  const totalAmount = totalAdults + totalChildren;

  const isEditing = !!initialData;
  const flightAnalysis = useMemo(() => analyzeFlight({
    airline: watchedAirline,
    origin_city: watchedOrigin,
    destination_city: watchedDestination,
    departure_date: watchedDeparture ? "set" : "",
    return_date: watchedReturn ? "set" : "",
    is_one_way: isOneWay,
    outbound_legs: outboundLegs,
    return_legs: returnLegs,
    adult_price: adultPrice,
    child_price: childPrice,
  }, totalAmount || initialData?.amount), [watchedAirline, watchedOrigin, watchedDestination, watchedDeparture, watchedReturn, isOneWay, outboundLegs, returnLegs, adultPrice, childPrice, totalAmount, initialData?.amount]);




  const hasNonEmptyLegs = (legs: z.infer<typeof flightLegSchema>[]) =>
    legs.some(l => Object.entries(l).some(([key, v]) => key !== "segment_type" && v && String(v).length > 0));

  const prepareLegsForSave = () => {
    const outbound = hasNonEmptyLegs(outboundLegs) ? outboundLegs : [];
    const internal = hasNonEmptyLegs(internalLegs) ? internalLegs : [];
    const return_ = !isOneWay && hasNonEmptyLegs(returnLegs) ? returnLegs : [];
    // Internal legs are always classified as "internal" (don't reclassify).
    const internalStamped = internal.map((l) => ({ ...l, segment_type: l.segment_type || ("internal" as SegmentType) }));
    const all = [...outbound, ...return_];
    const hasManualTypes = all.some((leg) => !!leg.segment_type);
    if (hasManualTypes) return { outbound, internal: internalStamped, return_ };
    const classified = classifySegments(all as any);
    const stamped = all.map((leg, i) => ({ ...leg, segment_type: classified[i] || leg.segment_type }));
    return { outbound: stamped.slice(0, outbound.length), internal: internalStamped, return_: stamped.slice(outbound.length) };
  };

  const handleSubmit = (values: z.infer<typeof flightSchema>) => {
    const computedTotalAdults = values.adult_price * adultsCount;
    const computedTotalChildren = values.child_price * childrenCount;

    // Always persist legs that have data, regardless of whether the panel is expanded.
    // This guarantees imported segments survive save → reopen even if the user collapsed the section.
    const preparedLegs = prepareLegsForSave();
    const hasOutbound = preparedLegs.outbound.length > 0;
    const hasReturn = preparedLegs.return_.length > 0;
    const hasInternal = preparedLegs.internal.length > 0;

    // Fallback: derive top-level dates from leg dates when the date pickers are empty
    // (e.g. AI import gave segments dates but the main "Data de ida/volta" wasn't picked).
    const safeFormat = (d: Date | null | undefined) => {
      if (!d) return "";
      try { return format(d, "yyyy-MM-dd"); } catch { return ""; }
    };
    const firstLegDate = outboundLegs.find(l => l.leg_date)?.leg_date || "";
    const firstReturnLegDate = returnLegs.find(l => l.leg_date)?.leg_date || "";
    const departureDateStr = safeFormat(values.departure_date) || firstLegDate;
    const returnDateStr = !isOneWay
      ? (safeFormat(values.return_date) || firstReturnLegDate)
      : "";

    const data: any = {
      origin_city: values.origin_city, destination_city: values.destination_city,
      airline: values.airline,
      departure_date: departureDateStr,
      return_date: returnDateStr,
      includes_baggage: values.includes_baggage, includes_boarding_fee: values.includes_boarding_fee,
      fees_amount: values.includes_boarding_fee ? (Number(values.fees_amount) || 0) : 0,
      charge_fees_first_installment: !!(values.includes_boarding_fee && values.charge_fees_first_installment && (Number(values.fees_amount) || 0) > 0),
      adult_price: values.adult_price, child_price: values.child_price,
      is_unit_price: true, is_one_way: isOneWay,
      adults_count: adultsCount, children_count: childrenCount,
      notes: values.notes || "",
    };

    // Preserve structured AI import summary (currency, totals, exchange, observations, etc.)
    if (init?.imported_summary) {
      data.imported_summary = init.imported_summary;
    }

    if (hasOutbound) {
      data.outbound_legs = preparedLegs.outbound;
      // backward compat: keep first leg as outbound_detail
      data.outbound_detail = preparedLegs.outbound[0];
    }
    if (hasInternal) {
      data.internal_legs = preparedLegs.internal;
    }
    if (!isOneWay && hasReturn) {
      data.return_legs = preparedLegs.return_;
      data.return_detail = preparedLegs.return_[0];
    }

    const computedTotal = computedTotalAdults + computedTotalChildren;
    const effectiveTotal = pricingTouchedRef.current ? computedTotal : resolveFlightSaveTotal(computedTotal, initialData?.amount);
    // Recompute status from the data being saved (never keep a stale one).
    data.flight_status = computeFlightStatus(data, false, effectiveTotal);

    onSubmit(data, effectiveTotal, values.option_label || undefined, values.service_description || undefined);
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={flightSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        {isEditing && flightAnalysis.status === "incomplete" && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
            <span className="font-medium">Passagem incompleta</span> — {formatMissingFlightFields(flightAnalysis.missing)}
          </div>
        )}
        {/* BLOCO 1 — Informações Principais */}
        <FormField control={form.control} name="airline" render={({ field }) => (
          <FormItem><FormLabel>Companhia Aérea</FormLabel><FormControl><Input placeholder="LATAM, GOL, Air France..." {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="origin_city" render={({ field }) => (
            <FormItem><FormLabel>Cidade de Origem</FormLabel><FormControl><Input placeholder="São Paulo" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="destination_city" render={({ field }) => (
            <FormItem><FormLabel>Cidade de Destino</FormLabel><FormControl><Input placeholder="Paris" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>

        {/* Trip type toggle */}
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" checked={!isOneWay} onChange={() => { setIsOneWay(false); form.setValue("is_one_way", false); }} className="accent-primary" />
            <span className="text-sm">Ida e volta</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" checked={isOneWay} onChange={() => { setIsOneWay(true); form.setValue("is_one_way", true); form.setValue("return_date", undefined); }} className="accent-primary" />
            <span className="text-sm">Somente ida</span>
          </label>
        </div>

        {/* BLOCO 2 — Datas */}
        <div className={cn("grid gap-4", !isOneWay && "sm:grid-cols-2")}>
          <FormField control={form.control} name="departure_date" render={({ field }) => (
            <FormItem className="flex flex-col"><FormLabel>Data de Ida</FormLabel>
              <Popover><PopoverTrigger asChild><FormControl>
                <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                  {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                </Button></FormControl></PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={field.value} onSelect={(d) => {
                    const prev = field.value ? format(field.value, "yyyy-MM-dd") : "";
                    const next = d ? format(d, "yyyy-MM-dd") : "";
                    field.onChange(d);
                    if (next) setOutboundLegs((legs) => syncFirstLegDate(legs, prev, next) ?? legs);
                    const ret = form.getValues("return_date");
                    if (d && ret && ret < d) form.setValue("return_date", null as any);
                  }} disabled={disableDate} defaultMonth={field.value || defaultMonth(tripStartDate)} initialFocus className="pointer-events-auto" />
                </PopoverContent>
              </Popover><FormMessage /></FormItem>
          )} />
          {!isOneWay && (
            <FormField control={form.control} name="return_date" render={({ field }) => (
              <FormItem className="flex flex-col"><FormLabel>Data de Volta</FormLabel>
                <Popover><PopoverTrigger asChild><FormControl>
                  <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                    {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button></FormControl></PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value ?? undefined} onSelect={(d) => {
                      const prev = field.value ? format(field.value, "yyyy-MM-dd") : "";
                      const next = d ? format(d, "yyyy-MM-dd") : "";
                      field.onChange(d);
                      if (next) setReturnLegs((legs) => syncFirstLegDate(legs, prev, next) ?? legs);
                    }} disabled={(d) => !!disableDate?.(d) || (!!form.getValues("departure_date") && d < form.getValues("departure_date")!)} defaultMonth={field.value || form.getValues("departure_date") || defaultMonth(tripEndDate || tripStartDate)} initialFocus className="pointer-events-auto" />
                  </PopoverContent>
                </Popover><FormMessage /></FormItem>
            )} />
          )}
        </div>

        {/* BLOCO 3 — Inclusões */}
        <div className="flex gap-6">
          <FormField control={form.control} name="includes_baggage" render={({ field }) => (
            <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><FormLabel className="font-normal">Inclui bagagem</FormLabel></FormItem>
          )} />
          <FormField control={form.control} name="includes_boarding_fee" render={({ field }) => (
            <FormItem className="flex items-center space-x-2 space-y-0"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><FormLabel className="font-normal">Inclui taxa de embarque</FormLabel></FormItem>
          )} />
        </div>

        {form.watch("includes_boarding_fee") && (
          <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <FormField control={form.control} name="fees_amount" render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Valor total das taxas (R$)</FormLabel>
                <FormControl>
                  <Input
                    type="number" min={0} step="0.01"
                    value={field.value ?? ''}
                    onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                    onFocus={e => e.target.select()}
                    placeholder="Ex: 1200.00"
                  />
                </FormControl>
                <p className="text-[11px] text-muted-foreground">Embarque, RAV ou outras taxas inclusas. Usado para destacar a 1ª parcela.</p>
              </FormItem>
            )} />
            <FormField control={form.control} name="charge_fees_first_installment" render={({ field }) => (
              <FormItem className="flex items-center space-x-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                    disabled={!(Number(form.watch("fees_amount")) > 0)}
                  />
                </FormControl>
                <FormLabel className="font-normal">Cobrar taxas integralmente na 1ª parcela</FormLabel>
              </FormItem>
            )} />
          </div>
        )}

        {/* BLOCO 4 — Detalhes do Voo (expandível) */}
        <div className="border border-border/60 rounded-lg">
          <button
            type="button"
            onClick={() => setShowFlightDetails(!showFlightDetails)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plane className="h-4 w-4" />
            <span className="flex-1 text-left">Adicionar detalhes do voo</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showFlightDetails && "rotate-180")} />
          </button>
          {showFlightDetails && (
            <div className="px-4 pb-4 space-y-5 border-t border-border/40 pt-3">
              <FlightLegFields legs={outboundLegs} onChange={setOutboundLegs} label="Ida" direction="outbound" />
              {internalLegs.length > 0 && (
                <FlightLegFields legs={internalLegs} onChange={setInternalLegs} label="Trecho interno" direction="internal" defaultSegmentType="internal" />
              )}
              {internalLegs.length === 0 && (
                <Button type="button" variant="outline" size="sm" className="text-xs" onClick={() => setInternalLegs([{ ...emptyLeg(), segment_type: "internal" as SegmentType }])}>
                  <Plus className="h-3 w-3 mr-1" /> Adicionar trecho interno
                </Button>
              )}
              {!isOneWay && <FlightLegFields legs={returnLegs} onChange={setReturnLegs} label="Volta" direction="return" />}
            </div>
          )}
        </div>

        {/* Resumo da importação inteligente (somente leitura) */}
        {init?.imported_summary && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 space-y-2 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Resumo da importação</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {init.imported_summary.fare_type && (<div><span className="text-muted-foreground">Tipo tarifa: </span>{init.imported_summary.fare_type}</div>)}
              {init.imported_summary.passengers && (<div><span className="text-muted-foreground">Passageiros: </span>{init.imported_summary.passengers}</div>)}
              {init.imported_summary.currency && (<div><span className="text-muted-foreground">Moeda: </span>{init.imported_summary.currency}</div>)}
              {init.imported_summary.total_original != null && (<div><span className="text-muted-foreground">Total original: </span>{init.imported_summary.total_original}</div>)}
              {init.imported_summary.total_brl != null && (<div><span className="text-muted-foreground">Total BRL: </span>R$ {init.imported_summary.total_brl}</div>)}
              {init.imported_summary.exchange_rate != null && (<div><span className="text-muted-foreground">Câmbio: </span>{init.imported_summary.exchange_rate}{init.imported_summary.exchange_date ? ` (${init.imported_summary.exchange_date})` : ""}</div>)}
              {init.imported_summary.fuel_tax && (<div><span className="text-muted-foreground">Taxa combustível: </span>{init.imported_summary.fuel_tax}</div>)}
            </div>
            {!!init.imported_summary.observations?.length && (
              <div>
                <p className="text-xs text-muted-foreground mt-2">Observações:</p>
                <ul className="list-disc list-inside text-xs space-y-0.5">
                  {init.imported_summary.observations.map((o: string, i: number) => (<li key={i}>{o}</li>))}
                </ul>
              </div>
            )}
            {!!init.imported_summary.unidentified_fields?.length && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                Campos não identificados: {init.imported_summary.unidentified_fields.join(", ")}
              </p>
            )}
          </div>
        )}

        {/* BLOCO 5 — Apresentação do Serviço */}
        {/* BLOCO 5 — Financeiro (prioritário) */}
        <div className="border rounded-lg border-border/60">

          <button
            type="button"
            onClick={() => setShowPricing(!showPricing)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <DollarSign className="h-4 w-4" />
            <span className="flex-1 text-left">Adicionar valores e forma de pagamento</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showPricing && "rotate-180")} />
          </button>
          {showPricing && (
            <div className="px-4 pb-4 space-y-4 border-t border-border/40 pt-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="flight-adults-count">Adultos nesta passagem</Label>
                  <Input id="flight-adults-count" type="number" min={0} step={1} value={adultsCount}
                    onChange={(e) => { pricingTouchedRef.current = true; setAdultsCount(Math.max(0, parseInt(e.target.value, 10) || 0)); }}
                    onFocus={(e) => e.target.select()} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="flight-children-count">Crianças nesta passagem</Label>
                  <Input id="flight-children-count" type="number" min={0} step={1} value={childrenCount}
                    onChange={(e) => { pricingTouchedRef.current = true; setChildrenCount(Math.max(0, parseInt(e.target.value, 10) || 0)); }}
                    onFocus={(e) => e.target.select()} />
                </div>
                <p className="sm:col-span-2 -mt-2 text-xs text-muted-foreground">
                  O orçamento tem {quoteAdults} adulto{quoteAdults !== 1 ? "s" : ""}{quoteChildren > 0 ? ` e ${quoteChildren} criança${quoteChildren !== 1 ? "s" : ""}` : ""}. Ajuste aqui se a passagem for só para parte do grupo.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField control={form.control} name="adult_price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor por adulto (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="0.01" {...field} onChange={(e) => { pricingTouchedRef.current = true; field.onChange(parseFloat(e.target.value) || 0); }} onFocus={(e) => e.target.select()} />
                    </FormControl>
                    {isUnitPrice && adultsCount > 0 && adultPrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {adultsCount} adulto{adultsCount > 1 ? "s" : ""} × {formatCurrencyInline(adultPrice)} = <span className="font-medium text-foreground">{formatCurrencyInline(totalAdults)}</span>
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="child_price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor por criança (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="0.01" {...field} onChange={(e) => { pricingTouchedRef.current = true; field.onChange(parseFloat(e.target.value) || 0); }} onFocus={(e) => e.target.select()} />
                    </FormControl>
                    {isUnitPrice && childrenCount > 0 && childPrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {childrenCount} criança{childrenCount > 1 ? "s" : ""} × {formatCurrencyInline(childPrice)} = <span className="font-medium text-foreground">{formatCurrencyInline(totalChildren)}</span>
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {(adultPrice > 0 || childPrice > 0) && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Total Passagens</span>
                    <span className="text-lg font-bold text-primary">{formatCurrencyInline(totalAmount)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {adultsCount} adulto{adultsCount > 1 ? "s" : ""}
                    {childrenCount > 0 ? ` + ${childrenCount} criança${childrenCount > 1 ? "s" : ""}` : ""}
                  </p>
                </div>
              )}

              {renderPaymentSlot(paymentSlot, totalAmount)}
            </div>
          )}
        </div>

        {/* BLOCO 6 — Outras configurações (recolhível) */}
        <div className="border border-border/60 rounded-lg">
          <button
            type="button"
            onClick={() => setShowExtras(!showExtras)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Settings2 className="h-4 w-4" />
            <span className="flex-1 text-left">Outras configurações</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showExtras && "rotate-180")} />
          </button>
          {showExtras && (
            <div className="px-4 pb-4 space-y-4 border-t border-border/40 pt-3">
              {showOptionLabel && (
                <FormField control={form.control} name="option_label" render={({ field }) => (
                  <FormItem><FormLabel>Etiqueta (opcional)</FormLabel><FormControl><Input placeholder="Ex: Melhor custo-benefício" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              )}
              {photoSlot}
              <FormField control={form.control} name="service_description" render={({ field }) => (
                <FormItem><FormLabel>Descrição (opcional)</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Detalhes, diferenciais, informações complementares..." className="min-h-[80px]" onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem><FormLabel>Observações</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Observações adicionais..." onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>
          )}
        </div>
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ HOTEL FORM ━━━━━━━━━━━━━━━━━━━ */
const HOTEL_ROOM_TYPES = [
  "Single",
  "Duplo",
  "Duplo com criança",
  "Triplo",
  "Triplo com criança",
  "Quádruplo",
  "Família",
  "Suíte",
  "Outro",
];

const hotelRoomSchema = z.object({
  room_type: z.string().min(1, "Selecione o tipo"),
  quantity: z.number().min(1, "≥ 1"),
  adults: z.number().min(1, "≥ 1"),
  children: z.number().min(0),
  children_ages: z.array(z.number().min(0).max(17)).optional(),
  unit_price: z.number().min(0),
  notes: z.string().optional(),
  notes_format: z.literal("rich").optional(),
});

const hotelSchema = z.object({
  option_label: z.string().optional(),
  service_description: z.string().optional(),
  hotel_name: z.string().min(1, "Informe o nome do hotel"),
  city: z.string().min(1, "Informe a cidade"),
  check_in: z.date({ required_error: "Selecione a data de check-in", invalid_type_error: "Selecione a data de check-in" }),
  check_out: z.date({ required_error: "Selecione a data de check-out", invalid_type_error: "Selecione a data de check-out" }),
  meal_plan: z.string().min(1, "Selecione o regime de alimentação"),
  refund_policy: z.string().optional(),
  free_cancellation_until: z.string().optional(),
  rooms: z.array(hotelRoomSchema).min(1, "Adicione pelo menos um apartamento"),
  notes: z.string().optional(),
}).refine((v) => !v.check_in || !v.check_out || v.check_out >= v.check_in, {
  message: "Check-out deve ser igual ou posterior ao check-in",
  path: ["check_out"],
});

function HotelForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, paymentSlot, photoSlot, onPlaceIdChange, prefill }: Omit<ServiceFormProps, "serviceType"> & { onPlaceIdChange?: (id: string | null) => void }) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init = initialData?.service_data;
  // Legacy migration: if there are no `rooms`, seed one from the old single-room fields.
  const legacyLabel = (() => {
    const raw = (init?.room_type || "").toString();
    const map: Record<string, string> = {
      standard: "Duplo", superior: "Duplo", deluxe: "Duplo",
      suite: "Suíte", suite_junior: "Suíte",
    };
    return map[raw] || (raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "Duplo");
  })();
  const initialRooms: z.infer<typeof hotelRoomSchema>[] = Array.isArray(init?.rooms) && init.rooms.length
    ? init.rooms.map((r: any) => ({
        room_type: r.room_type || "Duplo",
        quantity: Number(r.quantity) || 1,
        adults: Number(r.adults) || 2,
        children: Number(r.children) || 0,
        children_ages: Array.isArray(r.children_ages) ? r.children_ages.map(Number) : [],
        unit_price: Number(r.unit_price) || 0,
        notes: r.notes || "",
        notes_format: r.notes_format === "rich" ? "rich" as const : undefined,
      }))
    : [{
        room_type: legacyLabel,
        quantity: 1,
        adults: 2,
        children: 0,
        children_ages: [],
        unit_price: Number(init?.price ?? initialData?.amount ?? 0) || 0,
        notes: "",
      }];
  const form = useForm<z.infer<typeof hotelSchema>>({
    resolver: zodResolver(hotelSchema),
    defaultValues: {
      option_label: initialData?.option_label || "", service_description: initialData?.description || "",
      hotel_name: init?.hotel_name || "", city: init?.city || prefill?.city || "",
      meal_plan: init?.meal_plan || "",
      refund_policy: init?.refund_policy || "",
      free_cancellation_until: init?.free_cancellation_until || "",
      rooms: initialRooms,
      notes: init?.notes || "",
      check_in: init?.check_in ? parseLocalDate(init.check_in) : tripStartDate,
      check_out: init?.check_out ? parseLocalDate(init.check_out) : tripEndDate,
    },
  });

  const roomsWatch = form.watch("rooms");
  const totalPrice = (roomsWatch || []).reduce((sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unit_price) || 0), 0);
  const [extraRates, setExtraRates] = useState<HotelExtraRate[]>(() => sanitizeExtraRates(init?.extra_rates));
  const [rateLabel, setRateLabel] = useState<string>(() => String(init?.rate_label || ""));

  const addRoom = () => {
    const current = form.getValues("rooms") || [];
    form.setValue("rooms", [...current, {
      room_type: "Duplo", quantity: 1, adults: 2, children: 0, children_ages: [], unit_price: 0, notes: "",
    }], { shouldValidate: false });
  };
  const removeRoom = (idx: number) => {
    const current = form.getValues("rooms") || [];
    if (current.length <= 1) return;
    form.setValue("rooms", current.filter((_, i) => i !== idx), { shouldValidate: true });
  };

  // Hotel autocomplete state
  const [predictions, setPredictions] = useState<Array<{ place_id: string; name: string; secondary: string; is_hotel: boolean }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(
    (init as any)?.place_id ?? null,
  );
  const [searchStatus, setSearchStatus] = useState<"idle" | "empty" | "error">("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [googleRequestTrigger, setGoogleRequestTrigger] = useState((init as any)?.place_id ? 1 : 0);
  const allowOpeningResolutionRef = useRef(true);

  // Propagate the persisted Google place_id to the parent (ServiceImageUpload)
  // on mount / when editing a duplicated service, so the Google photo gallery
  // is available immediately without having to re-select the hotel.
  useEffect(() => {
    const persisted = (init as any)?.place_id ?? null;
    if (persisted) onPlaceIdChange?.(persisted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchAutocomplete = useCallback(async (input: string) => {
    if (input.trim().length < 3) { setPredictions([]); setShowDropdown(false); setSearchStatus("idle"); return; }
    setIsSearching(true);
    try {
      const cityVal = form.getValues("city");
      const { data, error } = await supabase.functions.invoke("hotel-autocomplete", {
        body: { input: input.trim(), city: cityVal?.trim() || undefined },
      });
      if (error || data?.error) {
        setPredictions([]);
        setSearchStatus("error");
        setShowDropdown(true);
      } else if (data?.predictions) {
        setPredictions(data.predictions);
        setSearchStatus(data.predictions.length === 0 ? "empty" : "idle");
        setShowDropdown(true);
      }
    } catch {
      setPredictions([]);
      setSearchStatus("error");
      setShowDropdown(true);
    } finally { setIsSearching(false); }
  }, [form]);

  const metadataRequestRef = useRef<string | null>(null);

  const handleHotelNameInput = useCallback((value: string, formOnChange: (v: string) => void) => {
    allowOpeningResolutionRef.current = false;
    formOnChange(value);
    setSelectedPlaceId(null);
    onPlaceIdChange?.(null);
    metadataRequestRef.current = null;
    setGoogleRequestTrigger(0);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchAutocomplete(value), 300);
  }, [fetchAutocomplete, onPlaceIdChange]);



  const handleSelectPrediction = useCallback((p: { place_id: string; name: string; secondary: string }) => {
    form.setValue("hotel_name", p.name);
    setSelectedPlaceId(p.place_id);
    onPlaceIdChange?.(p.place_id);
    setShowDropdown(false);
    setPredictions([]);
    if (!form.getValues("city") && p.secondary) {
      const parts = p.secondary.split(",").map(s => s.trim());
      // secondary format: "Street, City, State, Country" — city is typically the second part
      const cityPart = parts.length >= 3 ? parts[1] : parts[0];
      if (cityPart) form.setValue("city", cityPart);
    }

    // Uma única consulta de metadados (sem fotos). Falhas são silenciosas e
    // respostas antigas nunca contaminam um hotel trocado.
    metadataRequestRef.current = p.place_id;
    void fetchPlaceMetadata(p.place_id).then((place) => {
      if (metadataRequestRef.current !== p.place_id) return;
      const description = extractPlaceDescription(place);
      if (!description) return;
      const current = (form.getValues("service_description") || "").trim();
      if (current) return; // nunca sobrescreve texto do usuário/importado
      form.setValue("service_description", description);
    });
  }, [form, onPlaceIdChange]);

  const handleSubmit = (values: z.infer<typeof hotelSchema>) => {
    try {
      const rooms = values.rooms.map((r) => {
        // (tarifas extras ficam em extra_rates)
        const quantity = Number(r.quantity) || 0;
        const unit_price = Number(r.unit_price) || 0;
        const ages = (r.children_ages || []).slice(0, r.children);
        return {
          room_type: r.room_type,
          quantity,
          adults: Number(r.adults) || 0,
          children: Number(r.children) || 0,
          children_ages: ages,
          unit_price,
          total_price: +(quantity * unit_price).toFixed(2),
          notes: r.notes || "",
          ...(r.notes && r.notes_format === "rich" ? { notes_format: "rich" } : {}),
        };
      });
      const total = +rooms.reduce((s, r) => s + r.total_price, 0).toFixed(2);
      const data: any = {
        hotel_name: values.hotel_name, city: values.city,
        check_in: format(values.check_in, "yyyy-MM-dd"), check_out: format(values.check_out, "yyyy-MM-dd"),
        meal_plan: values.meal_plan,
        refund_policy: values.refund_policy || "",
        free_cancellation_until: values.refund_policy === "refundable" ? (values.free_cancellation_until || "") : "",
        // Legacy field kept for backward-compat readers
        room_type: rooms[0]?.room_type || "",
        price: total,
        rooms,
        notes: values.notes || "",
        place_id: selectedPlaceId,
        rate_label: extraRates.length ? rateLabel.trim() : "",
        extra_rates: sanitizeExtraRates(extraRates),
      };
      onSubmit(data, total, values.option_label || undefined, values.service_description || undefined);
    } catch (err) {
      console.error("HotelForm submit failed:", err);
      toast({
        title: "Não foi possível salvar a hospedagem",
        description: "Verifique se as datas e os campos obrigatórios estão preenchidos.",
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={hotelSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        {/* 1. Hotel name (principal) */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="hotel_name" render={({ field }) => (
            <FormItem>
              <FormLabel>Nome do Hotel</FormLabel>
              <div className="relative" ref={dropdownRef}>
                <FormControl>
                  <div className="relative">
                    <Input
                      placeholder="Hotel Marriott"
                      value={field.value}
                      onChange={(e) => handleHotelNameInput(e.target.value, field.onChange)}
                      onFocus={() => predictions.length > 0 && setShowDropdown(true)}
                      autoComplete="off"
                    />
                    {isSearching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
                    {selectedPlaceId && !isSearching && <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />}
                  </div>
                </FormControl>
                {showDropdown && (predictions.length > 0 || searchStatus === "empty" || searchStatus === "error") && (
                  <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg overflow-hidden">
                    {predictions.length > 0 && predictions.map((p) => (
                      <button key={p.place_id} type="button" className="w-full flex items-start gap-3 px-3 py-2 hover:bg-accent/50 transition-colors text-left"
                        onClick={() => handleSelectPrediction(p)}>
                        <div className="mt-0.5 shrink-0">{p.is_hotel ? <Hotel className="h-4 w-4 text-primary" /> : <MapPin className="h-4 w-4 text-muted-foreground" />}</div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                          {p.secondary && <p className="text-xs text-muted-foreground truncate">{p.secondary}</p>}
                        </div>
                        {p.is_hotel && <Badge variant="secondary" className="text-[10px] shrink-0 mt-0.5">Hotel</Badge>}
                      </button>
                    ))}
                    {predictions.length === 0 && searchStatus === "empty" && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Nenhum hotel encontrado. Tente buscar por outro nome.</div>
                    )}
                    {predictions.length === 0 && searchStatus === "error" && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Não foi possível buscar hotéis agora. Tente novamente em instantes.</div>
                    )}
                  </div>
                )}
              </div>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="city" render={({ field }) => (
            <FormItem><FormLabel>Cidade</FormLabel><FormControl><Input placeholder="Paris" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>

        {/* Resolve prefilled hotels on opening; confirm ambiguous matches. */}
        {React.isValidElement(photoSlot) ? React.cloneElement(photoSlot as React.ReactElement<{
          hotelSearch?: React.ReactNode; googleRequestTrigger?: number;
        }>, {
          hotelSearch: !selectedPlaceId ? <HotelPhotoSearch
            name={form.watch("hotel_name") || ""}
            city={form.watch("city") || ""}
            autoResolve={allowOpeningResolutionRef.current}
            onAutoSelect={(hotel) => {
              // Link only: preserve imported fields and selected images.
              setSelectedPlaceId(hotel.place_id);
              onPlaceIdChange?.(hotel.place_id);
              setGoogleRequestTrigger((value) => value + 1);
            }}
            onSelect={(hotel) => {
              if (debounceRef.current) clearTimeout(debounceRef.current);
              handleSelectPrediction(hotel);
              setGoogleRequestTrigger((value) => value + 1);
            }}
          /> : undefined,
          googleRequestTrigger,
        }) : photoSlot}

        {/* 3. Período da hospedagem (seletor único de intervalo) */}
        <div className="grid gap-4">
          <FormField control={form.control} name="check_in" render={() => (
            <FormItem className="flex flex-col">
              <TripPeriodField
                id="hotel-periodo"
                label="Período da hospedagem"
                start={toYMD(form.watch("check_in"))}
                end={toYMD(form.watch("check_out"))}
                onChange={({ start, end }) => {
                  form.setValue("check_in", parseYMD(start) as Date, { shouldValidate: true, shouldDirty: true });
                  form.setValue("check_out", parseYMD(end) as Date, { shouldValidate: true, shouldDirty: true });
                }}
                disabledDates={disableDate}
                defaultMonth={defaultMonth(tripStartDate)}
              />
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* 4. Meal plan */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="meal_plan" render={({ field }) => (
            <FormItem><FormLabel>Regime de Alimentação</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="sem_refeicao">Sem refeição</SelectItem><SelectItem value="cafe">Café da manhã</SelectItem>
                  <SelectItem value="meia_pensao">Meia pensão</SelectItem><SelectItem value="pensao_completa">Pensão completa</SelectItem>
                  <SelectItem value="all_inclusive">All Inclusive</SelectItem>
                </SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="refund_policy" render={({ field }) => (
            <FormItem><FormLabel>Cancelamento / Reembolso (opcional)</FormLabel>
              <Select onValueChange={(v) => field.onChange(v === "none" ? "" : v)} value={field.value || "none"}><FormControl><SelectTrigger><SelectValue placeholder="Não informar" /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="none">Não informar</SelectItem>
                  <SelectItem value="refundable">Reembolsável (cancelamento grátis)</SelectItem>
                  <SelectItem value="non_refundable">Não reembolsável</SelectItem>
                </SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
          {form.watch("refund_policy") === "refundable" && (
            <FormField control={form.control} name="free_cancellation_until" render={({ field }) => (
              <FormItem><FormLabel>Cancelamento grátis até (opcional)</FormLabel><FormControl><Input type="date" {...field} value={field.value || ""} /></FormControl><FormMessage /></FormItem>
            )} />
          )}
        </div>

        {/* 4b. Apartamentos */}
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">Apartamentos</div>
              <div className="text-xs text-muted-foreground">Adicione um ou mais tipos de apartamento nesta opção de hotel.</div>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={addRoom}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar apartamento
            </Button>
          </div>
          {(roomsWatch || []).map((room, idx) => {
            const subtotal = (Number(room.quantity) || 0) * (Number(room.unit_price) || 0);
            return (
              <div key={idx} className="rounded-lg border border-border bg-background p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-medium text-muted-foreground">Apartamento {idx + 1}</div>
                  {(roomsWatch?.length || 0) > 1 && (
                    <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeRoom(idx)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField control={form.control} name={`rooms.${idx}.room_type` as const} render={({ field }) => (
                    <FormItem><FormLabel className="text-xs">Tipo de apartamento</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {HOTEL_ROOM_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                          {field.value && !HOTEL_ROOM_TYPES.includes(field.value) && (
                            <SelectItem value={field.value}>{field.value}</SelectItem>
                          )}
                        </SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`rooms.${idx}.quantity` as const} render={({ field }) => (
                    <FormItem><FormLabel className="text-xs">Quantidade</FormLabel>
                      <FormControl><Input type="number" min={1} step={1} {...field} value={field.value ?? 1} onChange={(e) => field.onChange(parseInt(e.target.value) || 1)} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField control={form.control} name={`rooms.${idx}.adults` as const} render={({ field }) => (
                    <FormItem><FormLabel className="text-xs">Adultos</FormLabel>
                      <FormControl><Input type="number" min={1} step={1} {...field} value={field.value ?? 1} onChange={(e) => field.onChange(parseInt(e.target.value) || 1)} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`rooms.${idx}.children` as const} render={({ field }) => (
                    <FormItem><FormLabel className="text-xs">Crianças</FormLabel>
                      <FormControl><Input type="number" min={0} step={1} {...field} value={field.value ?? 0} onChange={(e) => {
                        const n = Math.max(0, parseInt(e.target.value) || 0);
                        field.onChange(n);
                        const current = form.getValues(`rooms.${idx}.children_ages`) || [];
                        const next = Array.from({ length: n }, (_, i) => current[i] ?? 0);
                        form.setValue(`rooms.${idx}.children_ages`, next);
                      }} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`rooms.${idx}.unit_price` as const} render={({ field }) => (
                    <FormItem><FormLabel className="text-xs">Valor por apartamento (R$)</FormLabel>
                      <FormControl><Input type="number" min={0} step="0.01" {...field} value={field.value ?? 0} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                {(Number(room.children) || 0) > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-muted-foreground">Idades das crianças</div>
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: Number(room.children) || 0 }).map((_, ci) => (
                        <FormField key={ci} control={form.control} name={`rooms.${idx}.children_ages.${ci}` as const} render={({ field }) => (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">Criança {ci + 1}:</span>
                            <Input type="number" min={0} max={17} step={1} className="w-20 h-8" {...field} value={field.value ?? 0} onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} />
                            <span className="text-xs text-muted-foreground">anos</span>
                          </div>
                        )} />
                      ))}
                    </div>
                  </div>
                )}
                <FormField control={form.control} name={`rooms.${idx}.notes` as const} render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Descrição do quarto <span className="text-muted-foreground">(opcional)</span></FormLabel>
                    <FormControl>
                      <div>
                        <RichTextareaWithTemplate
                          value={field.value}
                          ariaLabel="Descrição do quarto"
                          legacyPlainText={room.notes_format !== "rich"}
                          silentContentSync
                          onValueChange={(value) => {
                            form.setValue(`rooms.${idx}.notes_format`, value ? "rich" : undefined);
                            field.onChange(value);
                          }}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="text-xs text-right text-muted-foreground">
                  Subtotal: <span className="font-semibold text-foreground">R$ {subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            );
          })}
          <div className="flex items-center justify-between pt-2 border-t border-border/60">
            <span className="text-sm font-medium">Total da hospedagem</span>
            <span className="text-base font-semibold">R$ {totalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          {form.formState.errors.rooms && typeof form.formState.errors.rooms.message === "string" && (
            <p className="text-xs text-destructive">{form.formState.errors.rooms.message}</p>
          )}
        </div>

        {/* 4c. Outras tarifas do mesmo hotel */}
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">Tarifas deste hotel</div>
              <div className="text-xs text-muted-foreground">Ofereça até {MAX_HOTEL_RATES} tarifas (com/sem café, reembolsável ou não). O cliente escolhe uma.</div>
            </div>
            <Button type="button" size="sm" variant="outline" disabled={extraRates.length >= MAX_HOTEL_RATES - 1}
              onClick={() => setExtraRates((p) => [...p, {
                id: `rate-${Date.now()}`, label: "", meal_plan: form.getValues("meal_plan") || "",
                refund_policy: "", free_cancellation_until: "", price: totalPrice,
              }])}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar tarifa
            </Button>
          </div>
          {extraRates.length > 0 && (
            <div className="rounded-lg border border-border/60 bg-background p-3 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tarifa 1 (dados acima)</div>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                <div><Label className="text-xs">Nome da tarifa</Label>
                  <Input value={rateLabel} placeholder="Ex: Com café · Reembolsável" onChange={(e) => setRateLabel(e.target.value)} /></div>
                <div className="text-sm font-semibold tabular-nums pb-2">R$ {totalPrice.toFixed(2).replace(".", ",")}</div>
              </div>
            </div>
          )}
          {extraRates.map((r, idx) => {
            const upd = (patch: Partial<HotelExtraRate>) =>
              setExtraRates((p) => p.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
            return (
              <div key={r.id} className="rounded-lg border border-border/60 bg-background p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tarifa {idx + 2}</div>
                  <div className="flex gap-1">
                    <Button type="button" size="sm" variant="ghost" disabled={extraRates.length >= MAX_HOTEL_RATES - 1}
                      onClick={() => setExtraRates((p) => [...p, { ...r, id: `rate-${Date.now()}` }])}>Duplicar</Button>
                    <Button type="button" size="sm" variant="ghost" className="text-destructive"
                      onClick={() => setExtraRates((p) => p.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div><Label className="text-xs">Nome da tarifa</Label>
                    <Input value={r.label} placeholder="Ex: Sem café · Não reembolsável" onChange={(e) => upd({ label: e.target.value })} /></div>
                  <div><Label className="text-xs">Valor total da estadia (R$)</Label>
                    <Input type="number" min={0} step="0.01" value={r.price} onChange={(e) => upd({ price: Number(e.target.value) || 0 })} /></div>
                  <div><Label className="text-xs">Regime de alimentação</Label>
                    <Select value={r.meal_plan || "none"} onValueChange={(v) => upd({ meal_plan: v === "none" ? "" : v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Não informar</SelectItem>
                        {Object.entries(MEAL_PLAN_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select></div>
                  <div><Label className="text-xs">Cancelamento / Reembolso</Label>
                    <Select value={r.refund_policy || "none"} onValueChange={(v) => upd({ refund_policy: v === "none" ? "" : v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Não informar</SelectItem>
                        <SelectItem value="refundable">Reembolsável</SelectItem>
                        <SelectItem value="non_refundable">Não reembolsável</SelectItem>
                      </SelectContent>
                    </Select></div>
                  {r.refund_policy === "refundable" && (
                    <div><Label className="text-xs">Cancelamento grátis até</Label>
                      <Input type="date" value={r.free_cancellation_until} onChange={(e) => upd({ free_cancellation_until: e.target.value })} /></div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* 5. Description */}
        {showOptionLabel && (
          <FormField control={form.control} name="service_description" render={({ field }) => (
            <FormItem><FormLabel>Descrição (opcional)</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Detalhes, diferenciais..." className="min-h-[80px]" onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        )}

        {renderPaymentSlot(paymentSlot, totalPrice)}

        {/* 7. Label (optional) */}
        {showOptionLabel && (
          <FormField control={form.control} name="option_label" render={({ field }) => (
            <FormItem><FormLabel>Etiqueta (opcional)</FormLabel><FormControl><Input placeholder="Ex: Hotel mais próximo do parque" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        )}

        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Observações</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Observações adicionais..." onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ CAR RENTAL FORM ━━━━━━━━━━━━━━━━━━━ */
const carRentalSchema = z.object({
  rental_company: z.string().optional(),
  option_label: z.string().optional(),
  pickup_location: z.string().optional(),
  dropoff_location: z.string().optional(),
  pickup_date: z.date().optional().nullable(),
  pickup_time: z.string().optional(),
  dropoff_date: z.date().optional().nullable(),
  dropoff_time: z.string().optional(),
  car_type: z.string().optional(),
  car_model: z.string().optional(),
  days: z.number().optional(),
  price: z.number().min(0),
  notes: z.string().optional(),
}).refine((data) => data.dropoff_date >= data.pickup_date, {
  message: "A data de devolução não pode ser anterior à retirada",
  path: ["dropoff_date"],
});

function CarRentalForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, paymentSlot, photoSlot, onPlaceIdChange, prefill }: Omit<ServiceFormProps, "serviceType"> & { onPlaceIdChange?: (id: string | null) => void }) {
  const init = initialData?.service_data;
  const [pickupOpen, setPickupOpen] = useState(false);
  const [dropoffOpen, setDropoffOpen] = useState(false);
  const [daysManual, setDaysManual] = useState(false);

  const form = useForm<z.infer<typeof carRentalSchema>>({
    resolver: zodResolver(carRentalSchema),
    defaultValues: {
      rental_company: init?.rental_company || "",
      pickup_location: init?.pickup_location || prefill?.pickup_location || "",
      dropoff_location: init?.dropoff_location || prefill?.dropoff_location || "",
      pickup_date: init?.pickup_date ? parseLocalDate(init.pickup_date) : tripStartDate || new Date(),
      pickup_time: init?.pickup_time || "10:00",
      dropoff_date: init?.dropoff_date ? parseLocalDate(init.dropoff_date) : tripEndDate || new Date(),
      dropoff_time: init?.dropoff_time || "10:00",
      car_type: init?.car_type || "",
      car_model: init?.car_model || "",
      option_label: initialData?.option_label || "",
      days: init?.days || 1,
      price: init?.price || initialData?.amount || 0,
      notes: init?.notes || "",
    },
  });

  // Auto-calculate days when dates change
  const pickupDate = form.watch("pickup_date");
  const dropoffDate = form.watch("dropoff_date");

  useEffect(() => {
    if (!daysManual && pickupDate && dropoffDate && dropoffDate >= pickupDate) {
      const diffMs = dropoffDate.getTime() - pickupDate.getTime();
      const diffDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      form.setValue("days", diffDays);
    }
  }, [pickupDate, dropoffDate, daysManual, form]);

  // Check if dates are outside trip period
  const outsideTripPeriod = tripStartDate && tripEndDate && pickupDate && dropoffDate
    ? (pickupDate < tripStartDate || dropoffDate > tripEndDate)
    : false;

  const formatLocalDateStr = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const handleSubmit = (values: z.infer<typeof carRentalSchema>) => {
    onSubmit({
      rental_company: values.rental_company || "",
      pickup_location: values.pickup_location,
      dropoff_location: values.dropoff_location,
      pickup_date: formatLocalDateStr(values.pickup_date),
      pickup_time: values.pickup_time || "",
      dropoff_date: formatLocalDateStr(values.dropoff_date),
      dropoff_time: values.dropoff_time || "",
      car_type: values.car_type,
      car_model: values.car_model?.trim() || "",
      days: values.days,
      price: values.price,
      notes: values.notes || "",
    }, values.price, values.option_label || undefined);
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={carRentalSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <FormField control={form.control} name="rental_company" render={({ field }) => (
          <FormItem><FormLabel>Nome da Locadora</FormLabel><FormControl>
            <PlacesAutocomplete
              value={field.value || ""}
              onChange={(v) => { field.onChange(v); onPlaceIdChange?.(null); }}
              onPlaceSelect={(p) => onPlaceIdChange?.(p.place_id)}
              placeType="car_rental"
              placeholder="Ex: Localiza, Hertz, Movida..."
            />
          </FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="pickup_location" render={({ field }) => (
            <FormItem><FormLabel>Local de Retirada</FormLabel><FormControl><Input placeholder="Aeroporto CDG" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="dropoff_location" render={({ field }) => (
            <FormItem><FormLabel>Local de Devolução</FormLabel><FormControl><Input placeholder="Aeroporto CDG" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>

        {/* Período da locação + horários das respectivas pontas */}
        <div className="space-y-4">
          <FormField control={form.control} name="pickup_date" render={() => (
            <FormItem className="flex flex-col">
              <TripPeriodField
                id="car-rental-periodo"
                label="Período da locação"
                start={toYMD(form.watch("pickup_date"))}
                end={toYMD(form.watch("dropoff_date"))}
                onChange={({ start, end }) => {
                  setDaysManual(false);
                  form.setValue("pickup_date", parseYMD(start) ?? null, { shouldValidate: true, shouldDirty: true });
                  form.setValue("dropoff_date", parseYMD(end) ?? null, { shouldValidate: true, shouldDirty: true });
                }}
              />
              <FormMessage />
            </FormItem>
          )} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="pickup_time" render={({ field }) => (
              <FormItem>
                <FormLabel>Hora de Retirada</FormLabel>
                <FormControl><Input type="time" {...field} /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="dropoff_time" render={({ field }) => (
              <FormItem>
                <FormLabel>Hora de Devolução</FormLabel>
                <FormControl><Input type="time" {...field} /></FormControl>
              </FormItem>
            )} />
          </div>
        </div>

        {outsideTripPeriod && (
          <div className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 rounded-md px-3 py-2 flex items-center gap-2">
            ⚠️ As datas selecionadas estão fora do período da viagem ({tripStartDate && format(tripStartDate, "dd/MM", { locale: ptBR })} a {tripEndDate && format(tripEndDate, "dd/MM/yyyy", { locale: ptBR })})
          </div>
        )}

        <FormField control={form.control} name="car_model" render={({ field }) => (
          <FormItem><FormLabel>Modelo do Veículo</FormLabel><FormControl><Input placeholder="Ex: Mazda CX-5 ou similar" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="car_type" render={({ field }) => (
            <FormItem><FormLabel>Tipo de Carro</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="economico">Econômico</SelectItem><SelectItem value="compacto">Compacto</SelectItem>
                  <SelectItem value="intermediario">Intermediário</SelectItem><SelectItem value="suv">SUV</SelectItem>
                  <SelectItem value="luxo">Luxo</SelectItem><SelectItem value="van">Van</SelectItem>
                  <SelectItem value="motorhome">Motorhome</SelectItem>
                </SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="days" render={({ field }) => (
            <FormItem><FormLabel>Diárias</FormLabel><FormControl><Input type="number" min={1} {...field} onChange={(e) => { field.onChange(parseInt(e.target.value) || 1); setDaysManual(true); }} /></FormControl>
            <p className="text-[10px] text-muted-foreground">Calculado automaticamente pelas datas. Editável se necessário.</p>
            <FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="price" render={({ field }) => (
          <FormItem><FormLabel>Valor Total (R$)</FormLabel><FormControl><Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} /></FormControl><FormMessage /></FormItem>
        )} />
        {renderPaymentSlot(paymentSlot, form.watch("price"))}
        {photoSlot}
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Observações</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Observações adicionais..." onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Grupo econômico" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ TRANSFER FORM ━━━━━━━━━━━━━━━━━━━ */
const transferSchema = z.object({
  company_name: z.string().optional(),
  option_label: z.string().optional(),
  transfer_mode: z.enum(["arrival", "departure", "round_trip"]),
  service_category: z.enum(["regular", "private"]).optional(),
  location: z.string().optional(),
  arrival_date: z.date().optional().nullable(),
  departure_date: z.date().optional().nullable(),
  price: z.number().min(0),
  description: z.string().optional(),
});

function TransferForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, paymentSlot, prefill }: Omit<ServiceFormProps, "serviceType">) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init = initialData?.service_data;
  const form = useForm<z.infer<typeof transferSchema>>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      company_name: init?.company_name || "",
      transfer_mode: init?.transfer_type || "round_trip",
      service_category: init?.service_category || undefined,
      location: init?.location || prefill?.location || "",
      price: init?.price || initialData?.amount || 0,
      arrival_date: init?.arrival_date ? parseLocalDate(init.arrival_date) : (init?.date ? parseLocalDate(init.date) : tripStartDate),
      departure_date: init?.departure_date ? parseLocalDate(init.departure_date) : tripEndDate,
      description: initialData?.description || "",
      option_label: initialData?.option_label || "",
    },
  });

  const transferMode = form.watch("transfer_mode");
  const price = form.watch("price");
  const isRoundTrip = transferMode === "round_trip";

  const handleSubmit = async (values: z.infer<typeof transferSchema>) => {
    const base = { company_name: values.company_name || "", location: values.location, service_category: values.service_category || null };
    const arrivalDate = values.arrival_date ? format(values.arrival_date, "yyyy-MM-dd") : "";
    const departureDate = values.departure_date ? format(values.departure_date, "yyyy-MM-dd") : "";
    if (values.transfer_mode === "round_trip") {
      await onSubmit(
        {
          ...base,
          transfer_type: "round_trip" as const,
          date: arrivalDate,
          arrival_date: arrivalDate,
          departure_date: departureDate,
          price: values.price,
        },
        values.price * 2,
        values.option_label || undefined,
        values.description || undefined
      );
    } else {
      const mappedType = values.transfer_mode === "arrival" ? "arrival" : "departure";
      await onSubmit(
        { ...base, transfer_type: mappedType, date: arrivalDate, price: values.price },
        values.price,
        values.option_label || undefined,
        values.description || undefined
      );
    }
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={transferSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <FormField control={form.control} name="transfer_mode" render={({ field }) => (
          <FormItem><FormLabel>Tipo de Transfer</FormLabel>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "arrival", label: "Chegada", icon: "✈️ → 🏨", desc: "Aeroporto → Hotel" },
                { value: "departure", label: "Saída", icon: "🏨 → ✈️", desc: "Hotel → Aeroporto" },
                { value: "round_trip", label: "Ida e Volta", icon: "✈️ ↔ 🏨", desc: "Combinado" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => field.onChange(opt.value)}
                  className={cn(
                    "rounded-lg border-2 p-3 text-center transition-all hover:bg-muted/50",
                    field.value === opt.value
                      ? "border-primary bg-primary/5"
                      : "border-border"
                  )}
                >
                  <div className="text-lg mb-1">{opt.icon}</div>
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="text-[10px] text-muted-foreground">{opt.desc}</div>
                </button>
              ))}
            </div>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="service_category" render={({ field }) => (
          <FormItem>
            <FormLabel>Categoria</FormLabel>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "regular", label: "Regular", desc: "Compartilhado" },
                { value: "private", label: "Privativo", desc: "Exclusivo" },
              ].map((opt) => (
                <button key={opt.value} type="button" onClick={() => field.onChange(field.value === opt.value ? undefined : opt.value)}
                  className={cn("rounded-lg border-2 p-2 text-center transition-all hover:bg-muted/50", field.value === opt.value ? "border-primary bg-primary/5" : "border-border")}>
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="text-[10px] text-muted-foreground">{opt.desc}</div>
                </button>
              ))}
            </div>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="location" render={({ field }) => (
          <FormItem>
            <FormLabel>Local / Trajeto</FormLabel>
            <FormControl><Input placeholder="Ex: Aeroporto CDG ↔ Hotel Marriott" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <div className={cn("grid gap-4", isRoundTrip ? "sm:grid-cols-2" : "sm:grid-cols-1")}>
          <FormField control={form.control} name="arrival_date" render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{transferMode === "departure" ? "Data de Saída" : "Data de Chegada"}</FormLabel>
              <Popover><PopoverTrigger asChild><FormControl>
                <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                  {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                </Button></FormControl></PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={field.value} onSelect={field.onChange} disabled={disableDate} defaultMonth={defaultMonth(tripStartDate)} initialFocus className="pointer-events-auto" />
                </PopoverContent>
              </Popover><FormMessage />
            </FormItem>
          )} />

          {isRoundTrip && (
            <FormField control={form.control} name="departure_date" render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Data de Saída</FormLabel>
                <Popover><PopoverTrigger asChild><FormControl>
                  <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                    {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button></FormControl></PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} disabled={disableDate} defaultMonth={defaultMonth(tripEndDate || tripStartDate)} initialFocus className="pointer-events-auto" />
                  </PopoverContent>
                </Popover><FormMessage />
              </FormItem>
            )} />
          )}
        </div>

        <FormField control={form.control} name="price" render={({ field }) => (
          <FormItem>
            <FormLabel>{isRoundTrip ? "Valor por trecho (R$)" : "Valor (R$)"}</FormLabel>
            <FormControl><Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} onFocus={(e) => e.target.select()} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        {/* Round trip total summary */}
        {isRoundTrip && price > 0 && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Transfer (2 trechos)</span>
              <span className="text-lg font-bold text-primary">{formatCurrencyInline(price * 2)}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              2 × {formatCurrencyInline(price)}
            </p>
          </div>
        )}

        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem>
            <FormLabel>Descrição</FormLabel>
            <FormControl><RichTextareaWithTemplate placeholder="Detalhes adicionais do transfer..." className="min-h-[80px]" onValueChange={field.onChange} {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        {renderPaymentSlot(paymentSlot, isRoundTrip ? price * 2 : price)}
        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Transfer privativo" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>
            {initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            {initialData ? "Salvar" : isRoundTrip ? "Salvar 2 trechos" : "Salvar"}
          </Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ ATTRACTION FORM ━━━━━━━━━━━━━━━━━━━ */
const attractionSchema = z.object({
  product_name: z.string().optional(),
  option_label: z.string().optional(),
  ticket_type: z.string().optional(),
  service_description: z.string().optional(),
  date: z.date().optional().nullable(),
  adult_price: optionalPriceField,
  child_price: optionalPriceField,
  notes: z.string().optional(),
});

function AttractionForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, adultsCount = 1, childrenCount = 0, paymentSlot, photoSlot, onPlaceIdChange, destinationContext, onPhotoQueryChange }: Omit<ServiceFormProps, "serviceType"> & { onPlaceIdChange?: (id: string | null) => void; onPhotoQueryChange?: (query: string | null) => void }) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init = initialData?.service_data;

  // Retrocompatibilidade: se o dado antigo só tem price/quantity, mapeia para adult_price
  const defaultAdultPrice = init?.adult_price ?? init?.price ?? initialData?.amount ?? 0;
  const defaultChildPrice = init?.child_price ?? 0;

  // Composição tarifária exclusiva deste ingresso. Legado (sem composição)
  // é derivado do global sem recalcular o valor já salvo.
  // Composição padrão desatualizada acompanha automaticamente a viagem;
  // composição personalizada é preservada e sinalizada para revisão.
  const [composition, setComposition] = useState<AttractionFareComposition>(() => {
    const pax = { adults: adultsCount, children: childrenCount };
    const normalized = normalizeComposition((init as any)?.fare_composition, pax);
    return autoSyncDefaultComposition(normalized, pax) ?? normalized;
  });
  const [compositionError, setCompositionError] = useState<string | null>(null);
  const [compositionPending, setCompositionPending] = useState(false);
  const handleValidity = useCallback((error: string | null) => setCompositionError(error), []);

  const form = useForm<z.infer<typeof attractionSchema>>({
    resolver: zodResolver(attractionSchema),
    defaultValues: {
      product_name: init?.product_name || init?.name || "",
      ticket_type: init?.ticket_type || "",
      service_description: initialData?.description || "",
      option_label: initialData?.option_label || "",
      adult_price: defaultAdultPrice,
      child_price: defaultChildPrice,
      date: init?.date ? parseLocalDate(init.date) : tripStartDate,
      notes: init?.notes || "",
    },
  });

  const adultPrice = form.watch("adult_price");
  const childPrice = form.watch("child_price");

  const counts = composition.counts;
  const totalAdults = adultPrice * counts.adult;
  const totalChildren = childPrice * counts.child;
  const totalAmount = computeAttractionTotal({ counts, adultPrice, childPrice });
  const paxOutOfSync = needsReview(composition, { adults: adultsCount, children: childrenCount });

  const handleSubmit = (values: z.infer<typeof attractionSchema>) => {
    if (compositionError || paxOutOfSync || compositionPending) return;
    const total = computeAttractionTotal({
      counts: composition.counts,
      adultPrice: values.adult_price,
      childPrice: values.child_price,
    });
    const displayName = [values.product_name, values.ticket_type].filter(Boolean).join(" | ");

    onSubmit(
      {
        name: displayName,
        product_name: values.product_name,
        ticket_type: values.ticket_type || "",
        date: format(values.date, "yyyy-MM-dd"),
        quantity: fareTotalQuantity(composition.counts),
        fare_composition: composition,
        adult_quantity: composition.counts.adult,
        child_quantity: composition.counts.child,
        free_quantity: composition.counts.free,
        billable_quantity: billableQuantity(composition.counts),
        adult_price: values.adult_price,
        child_price: values.child_price,
        price: total,
        notes: values.notes || "",
      },
      total,
      values.option_label || undefined,
      values.service_description || undefined
    );
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={attractionSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="product_name" render={({ field }) => (
            <FormItem><FormLabel>Nome do Produto</FormLabel><FormControl>
              <PlacesAutocomplete
                value={field.value}
                onChange={(v) => { field.onChange(v); onPlaceIdChange?.(null); }}
                onPlaceSelect={(p) => onPlaceIdChange?.(p.place_id)}
                placeType="attraction"
                placeholder="Universal Orlando, Disney..."
              />
            </FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="ticket_type" render={({ field }) => (
            <FormItem><FormLabel>Tipo de Ingresso <span className="text-muted-foreground text-xs">(opcional)</span></FormLabel><FormControl><Input placeholder="2day-2park, Park Hopper..." {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>

        <AttractionAISuggestions
          productName={form.watch("product_name") || ""}
          ticketType={form.watch("ticket_type") || ""}
          destination={destinationContext || null}
          currentDescription={form.watch("service_description") || ""}
          onProductSelect={(name) => form.setValue("product_name", name)}
          onTicketTypeSelect={(label) => form.setValue("ticket_type", label)}
          onDescriptionSuggest={(text) => form.setValue("service_description", text)}
          onConfirmedProductChange={(name) => onPhotoQueryChange?.(name)}
        />
        <FormField control={form.control} name="date" render={({ field }) => (
          <FormItem className="flex flex-col"><FormLabel>Data</FormLabel>
            <Popover><PopoverTrigger asChild><FormControl>
              <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
              </Button></FormControl></PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={field.value} onSelect={field.onChange} disabled={disableDate} defaultMonth={defaultMonth(tripStartDate)} initialFocus className="pointer-events-auto" />
              </PopoverContent>
            </Popover><FormMessage /></FormItem>
        )} />

        <FormField control={form.control} name="service_description" render={({ field }) => (
          <FormItem><FormLabel>Descrição <span className="text-muted-foreground text-xs">(opcional)</span></FormLabel><FormControl><RichTextareaWithTemplate placeholder="Detalhes, diferenciais, informações complementares..." className="min-h-[80px]" onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        <AttractionFareCompositionEditor
          value={composition}
          onChange={setComposition}
          pax={{ adults: adultsCount, children: childrenCount }}
          onValidityChange={handleValidity}
          onPendingChange={setCompositionPending}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="adult_price" render={({ field }) => (
            <FormItem>
              <FormLabel>Valor por adulto (R$)</FormLabel>
              <FormControl>
                <Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} onFocus={(e) => e.target.select()} />
              </FormControl>
              {counts.adult > 0 && adultPrice > 0 && (
                <p className="text-xs text-muted-foreground">
                  {counts.adult} adulto{counts.adult > 1 ? "s" : ""} × {formatCurrencyInline(adultPrice)} = <span className="font-medium text-foreground">{formatCurrencyInline(totalAdults)}</span>
                </p>
              )}
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="child_price" render={({ field }) => (
            <FormItem>
              <FormLabel>Valor por criança (R$)</FormLabel>
              <FormControl>
                <Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} onFocus={(e) => e.target.select()} />
              </FormControl>
              {counts.child > 0 && childPrice > 0 && (
                <p className="text-xs text-muted-foreground">
                  {counts.child} criança{counts.child > 1 ? "s" : ""} × {formatCurrencyInline(childPrice)} = <span className="font-medium text-foreground">{formatCurrencyInline(totalChildren)}</span>
                </p>
              )}
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Total breakdown */}
        {(adultPrice > 0 || childPrice > 0) && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Ingressos</span>
              <span className="text-lg font-bold text-primary">{formatCurrencyInline(totalAmount)}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCompositionLabel(counts)}
              {counts.free > 0 ? " · gratuitos não são cobrados" : ""}
            </p>
          </div>
        )}

        {renderPaymentSlot(paymentSlot, totalAmount)}

        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Observações <span className="text-muted-foreground text-xs">(opcional)</span></FormLabel><FormControl><RichTextareaWithTemplate placeholder="Observações sobre o ingresso..." className="min-h-[80px]" onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        {photoSlot}
        {(compositionError || paxOutOfSync || compositionPending) && (
          <p className="text-xs text-destructive">
            {compositionError ||
              (compositionPending
                ? "Confirme ou cancele a composição tarifária deste ingresso antes de salvar."
                : "A composição da viagem foi alterada. Revise a configuração tarifária deste ingresso.")}
          </p>
        )}
        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Ingresso com fila rápida" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading || !!compositionError || paxOutOfSync || compositionPending}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ INSURANCE FORM ━━━━━━━━━━━━━━━━━━━ */
const insuranceSchema = z.object({
  provider: z.string().optional(),
  option_label: z.string().optional(),
  start_date: z.date().optional().nullable(),
  end_date: z.date().optional().nullable(),
  coverage: z.string().optional(),
  price: z.number().min(0),
  is_unit_price: z.boolean(),
  notes: z.string().optional(),
});

function InsuranceForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, adultsCount = 1, childrenCount = 0, paymentSlot }: Omit<ServiceFormProps, "serviceType">) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init = initialData?.service_data;
  const totalPax = adultsCount + childrenCount;
  const form = useForm<z.infer<typeof insuranceSchema>>({
    resolver: zodResolver(insuranceSchema),
    defaultValues: { provider: init?.provider || "", coverage: init?.coverage || "", price: init?.price || initialData?.amount || 0, is_unit_price: init?.is_unit_price !== false, start_date: init?.start_date ? parseLocalDate(init.start_date) : tripStartDate, end_date: init?.end_date ? parseLocalDate(init.end_date) : tripEndDate, notes: init?.notes || "", option_label: initialData?.option_label || "" },
  });

  const isUnitPrice = form.watch("is_unit_price");
  const price = form.watch("price");
  const totalAmount = isUnitPrice ? price * totalPax : price;

  const handleSubmit = (values: z.infer<typeof insuranceSchema>) => {
    const computed = values.is_unit_price ? values.price * totalPax : values.price;
    onSubmit({ provider: values.provider, start_date: format(values.start_date, "yyyy-MM-dd"), end_date: format(values.end_date, "yyyy-MM-dd"), coverage: values.coverage, price: values.price, is_unit_price: values.is_unit_price, notes: values.notes || "" }, computed, values.option_label || undefined);
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={insuranceSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <FormField control={form.control} name="provider" render={({ field }) => (
          <FormItem><FormLabel>Seguradora</FormLabel><FormControl><Input placeholder="Assist Card, Travel Ace..." {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="start_date" render={() => (
          <FormItem className="flex flex-col">
            <TripPeriodField
              id="insurance-periodo"
              label="Período do seguro"
              start={toYMD(form.watch("start_date"))}
              end={toYMD(form.watch("end_date"))}
              onChange={({ start, end }) => {
                form.setValue("start_date", parseYMD(start) as Date, { shouldValidate: true, shouldDirty: true });
                form.setValue("end_date", parseYMD(end) as Date, { shouldValidate: true, shouldDirty: true });
              }}
              disabledDates={disableDate}
              defaultMonth={defaultMonth(tripStartDate)}
            />
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="coverage" render={({ field }) => (
          <FormItem><FormLabel>Cobertura</FormLabel><FormControl><Input placeholder="USD 60.000, USD 100.000..." {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        {/* Pricing mode toggle */}
        <FormField control={form.control} name="is_unit_price" render={({ field }) => (
          <FormItem>
            <FormLabel>Tipo de valor</FormLabel>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => field.onChange(true)}
                className={cn("rounded-lg border-2 p-2 text-center text-sm font-medium transition-all", field.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50")}>
                Por pessoa
              </button>
              <button type="button" onClick={() => field.onChange(false)}
                className={cn("rounded-lg border-2 p-2 text-center text-sm font-medium transition-all", !field.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50")}>
                Valor único (total)
              </button>
            </div>
          </FormItem>
        )} />

        <FormField control={form.control} name="price" render={({ field }) => (
          <FormItem>
            <FormLabel>{isUnitPrice ? "Valor por pessoa (R$)" : "Valor total (R$)"}</FormLabel>
            <FormControl><Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} onFocus={(e) => e.target.select()} /></FormControl>
            {isUnitPrice && totalPax > 0 && price > 0 && (
              <p className="text-xs text-muted-foreground">
                {totalPax} passageiro{totalPax > 1 ? "s" : ""} × {formatCurrencyInline(price)} = <span className="font-medium text-foreground">{formatCurrencyInline(totalAmount)}</span>
              </p>
            )}
            <FormMessage />
          </FormItem>
        )} />
        {renderPaymentSlot(paymentSlot, totalAmount)}
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Observações</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Observações adicionais..." onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Cobertura ampliada" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ CRUISE FORM ━━━━━━━━━━━━━━━━━━━ */
const cruiseSchema = z.object({
  ship_name: z.string().optional(),
  option_label: z.string().optional(),
  route: z.string().optional(),
  start_date: z.date().optional().nullable(),
  end_date: z.date().optional().nullable(),
  cabin_type: z.string().optional(),
  price: z.number().min(0),
  notes: z.string().optional(),
  ship_video_url: z.string().optional(),
});

function CruiseForm({ onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, initialData, paymentSlot, photoSlot }: Omit<ServiceFormProps, "serviceType">) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init = initialData?.service_data;
  const form = useForm<z.infer<typeof cruiseSchema>>({
    resolver: zodResolver(cruiseSchema),
    defaultValues: { ship_name: init?.ship_name || "", route: init?.route || "", cabin_type: init?.cabin_type || "", price: init?.price || initialData?.amount || 0, start_date: init?.start_date ? parseLocalDate(init.start_date) : tripStartDate, end_date: init?.end_date ? parseLocalDate(init.end_date) : tripEndDate, notes: init?.notes || "", ship_video_url: init?.ship_video_url || "", option_label: initialData?.option_label || "" },
  });

  /* ─── Opções de cabine (alternativas — nunca somadas) ─── */
  const [cabins, setCabins] = useState<CruiseCabinOption[]>(() => {
    const normalized = normalizeCruiseCabins(init, initialData?.amount);
    return normalized.length
      ? normalized
      : [{ id: newCabinId(), cabin_type: "interna", price: Number(initialData?.amount) || 0, is_base: true }];
  });
  const basePrice = baseCabinPrice(cabins, 0);

  const updateCabin = (idx: number, patch: Partial<CruiseCabinOption>) =>
    setCabins((prev) => ensureSingleBase(prev.map((c, i) => (i === idx ? { ...c, ...patch } : c))));
  const addCabin = () =>
    setCabins((prev) => ensureSingleBase([...prev, { id: newCabinId(), cabin_type: "varanda", price: 0 }]));
  const removeCabin = (idx: number) =>
    setCabins((prev) => ensureSingleBase(prev.filter((_, i) => i !== idx)));
  const setBaseCabin = (idx: number) => setCabins((prev) => ensureSingleBase(prev, idx));

  const videoUrl = form.watch("ship_video_url") || "";
  const videoInvalid = !!videoUrl.trim() && !parseShipVideoUrl(videoUrl);

  /* ─── Itinerário do cruzeiro (dia a dia) ─── */
  type Stop = {
    date?: string;
    port?: string;
    arrival_time?: string;
    departure_time?: string;
    stop_type?: "embarque" | "porto" | "navegacao" | "desembarque";
    notes?: string;
  };
  const initialStops: Stop[] = Array.isArray(init?.itinerary) ? (init!.itinerary as Stop[]) : [];
  const [stops, setStops] = useState<Stop[]>(initialStops);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const emptyStop: Stop = { date: "", port: "", arrival_time: "", departure_time: "", stop_type: "porto", notes: "" };
  const [draft, setDraft] = useState<Stop>(emptyStop);

  const resetDraft = () => { setDraft(emptyStop); setEditingIdx(null); };

  const saveDraft = () => {
    if (!draft.port?.trim() && draft.stop_type !== "navegacao") {
      toast({ title: "Informe o porto/local do dia", variant: "destructive" });
      return;
    }
    const clean: Stop = {
      date: draft.date || "",
      port: draft.port?.trim() || (draft.stop_type === "navegacao" ? "Navegação" : ""),
      arrival_time: draft.arrival_time || "",
      departure_time: draft.departure_time || "",
      stop_type: draft.stop_type || "porto",
      notes: draft.notes?.trim() || "",
    };
    if (editingIdx == null) setStops([...stops, clean]);
    else setStops(stops.map((s, i) => (i === editingIdx ? clean : s)));
    resetDraft();
  };

  const editStop = (i: number) => { setDraft({ ...stops[i] }); setEditingIdx(i); };
  const removeStop = (i: number) => {
    setStops(stops.filter((_, idx) => idx !== i));
    if (editingIdx === i) resetDraft();
  };
  const moveStop = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= stops.length) return;
    const next = [...stops];
    [next[i], next[j]] = [next[j], next[i]];
    setStops(next);
  };

  const stopTypeLabel = (t?: string) =>
    t === "embarque" ? "Embarque" : t === "desembarque" ? "Desembarque" : t === "navegacao" ? "Navegação" : "Porto";

  /** Resumo da rota gerado a partir do itinerário (Santos → Búzios → ...). */
  const summaryFromStops = (list: Stop[]) =>
    list
      .map((s) => (s.stop_type === "navegacao" ? "Navegação" : (s.port || "").trim()))
      .filter(Boolean)
      .join(" → ");

  const handleSubmit = (values: z.infer<typeof cruiseSchema>) => {
    const routeFinal = (values.route && values.route.trim()) || summaryFromStops(stops);
    const cleanCabins = ensureSingleBase(
      cabins.map((c) => ({
        id: c.id || newCabinId(),
        cabin_type: c.cabin_type || "outro",
        ...(c.cabin_type === "outro" ? { custom_label: (c.custom_label || "").trim() } : {}),
        price: Number(c.price) || 0,
        is_base: !!c.is_base,
      })),
    );
    const base = cleanCabins.find((c) => c.is_base) || cleanCabins[0];
    const total = Number(base?.price) || 0;
    if (videoInvalid) {
      toast({ title: "URL de vídeo inválida", description: "Use um link do YouTube ou Vimeo.", variant: "destructive" });
      return;
    }
    onSubmit({
      ...(init || {}),
      ship_name: values.ship_name, route: routeFinal,
      start_date: format(values.start_date, "yyyy-MM-dd"), end_date: format(values.end_date, "yyyy-MM-dd"),
      // `cabin_type`/`price` seguem espelhando a opção base (retrocompatibilidade: PDF e integrações antigas)
      cabin_type: base?.cabin_type || values.cabin_type || "",
      price: total,
      cabins: cleanCabins,
      ship_video_url: (values.ship_video_url || "").trim(),
      notes: values.notes || "",
      itinerary: stops.map((s) => ({
        ...s,
        // duplicamos `notes` como `description` para que a Carteira Pública
        // (CruiseItineraryTimeline) exiba o texto sem precisar de mapeamento.
        description: s.notes || "",
      })),
    }, total, values.option_label || undefined);
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={cruiseSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <FormField control={form.control} name="ship_name" render={({ field }) => (
          <FormItem><FormLabel>Nome do Navio</FormLabel><FormControl><Input placeholder="MSC Seaview, Costa Diadema..." {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="route" render={({ field }) => (
          <FormItem>
            <FormLabel>Rota (resumo)</FormLabel>
            <FormControl>
              <Input placeholder="Santos → Búzios → Ilha Grande → Santos" {...field} />
            </FormControl>
            {stops.length > 0 && !field.value?.trim() && (
              <p className="text-[11px] text-muted-foreground">
                Será gerado automaticamente a partir do itinerário se você deixar em branco.
              </p>
            )}
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="start_date" render={() => (
          <FormItem className="flex flex-col">
            <TripPeriodField
              id="cruise-periodo"
              label="Período do cruzeiro"
              start={toYMD(form.watch("start_date"))}
              end={toYMD(form.watch("end_date"))}
              onChange={({ start, end }) => {
                form.setValue("start_date", parseYMD(start) as Date, { shouldValidate: true, shouldDirty: true });
                form.setValue("end_date", parseYMD(end) as Date, { shouldValidate: true, shouldDirty: true });
              }}
              disabledDates={disableDate}
              defaultMonth={defaultMonth(tripStartDate)}
            />
            <FormMessage />
          </FormItem>
        )} />
        {/* ─────────── Opções de cabine ─────────── */}
        <div className="rounded-lg border bg-card/50 p-4 space-y-3">
          <div>
            <p className="text-sm font-semibold">🛏️ Opções de cabine</p>
            <p className="text-[11px] text-muted-foreground">
              Cadastre alternativas para o cliente escolher (ex.: Interna e Varanda). Os valores não são somados —
              somente a opção marcada abaixo entra no total do orçamento.
            </p>
          </div>

          <div className="space-y-2">
            {cabins.map((cabin, i) => (
              <div key={cabin.id || i} className="rounded-md border bg-background p-3 space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Select value={cabin.cabin_type} onValueChange={(v) => updateCabin(i, { cabin_type: v })}>
                    <SelectTrigger><SelectValue placeholder="Tipo de cabine" /></SelectTrigger>
                    <SelectContent>
                      {CRUISE_CABIN_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number" min={0} step="0.01" placeholder="Valor total (R$)"
                    value={cabin.price || ""}
                    onChange={(e) => updateCabin(i, { price: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                {cabin.cabin_type === "outro" && (
                  <Input
                    placeholder="Nome da cabine (ex.: Suíte Yacht Club)"
                    value={cabin.custom_label || ""}
                    onChange={(e) => updateCabin(i, { custom_label: e.target.value })}
                  />
                )}
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[12px] text-muted-foreground cursor-pointer">
                    <input
                      type="radio" name="cruise-base-cabin" checked={!!cabin.is_base}
                      onChange={() => setBaseCabin(i)} className="h-3.5 w-3.5 accent-primary"
                    />
                    Considerar no total do orçamento
                  </label>
                  <Button
                    type="button" variant="ghost" size="icon" className="h-7 w-7"
                    disabled={cabins.length <= 1} onClick={() => removeCabin(i)} aria-label="Remover cabine"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="outline" size="sm" onClick={addCabin}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar outra cabine
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Total do orçamento: <span className="font-semibold text-foreground">
                {basePrice.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>{" "}
              ({cabinOptionLabel(cabins.find((c) => c.is_base) || cabins[0] || { cabin_type: "" })})
            </p>
          </div>
        </div>

        {/* ─────────── Fotos e vídeo do navio ─────────── */}
        <div className="rounded-lg border bg-card/50 p-4 space-y-3">
          <div>
            <p className="text-sm font-semibold">📸 Fotos e vídeo do navio</p>
            <p className="text-[11px] text-muted-foreground">
              Envie várias fotos do navio e, se quiser, um vídeo do YouTube ou Vimeo.
            </p>
          </div>
          {photoSlot}
          <FormField control={form.control} name="ship_video_url" render={({ field }) => (
            <FormItem>
              <FormLabel>Vídeo do navio (opcional)</FormLabel>
              <FormControl>
                <Input placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/123456789" {...field} />
              </FormControl>
              <p className={cn("text-[11px]", videoInvalid ? "text-destructive" : "text-muted-foreground")}>
                {videoInvalid
                  ? "Link não suportado. Use uma URL do YouTube (youtube.com/watch?v=... ou youtu.be/...) ou do Vimeo (vimeo.com/123456789)."
                  : "Formatos aceitos: YouTube e Vimeo."}
              </p>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* ─────────── Itinerário do cruzeiro ─────────── */}
        <div className="rounded-lg border bg-card/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">🚢 Itinerário do cruzeiro</p>
              <p className="text-[11px] text-muted-foreground">
                Adicione um dia por linha: porto, horários e observações.
                {stops.length > 0 ? ` ${stops.length} dia(s) cadastrado(s).` : ""}
              </p>
            </div>
          </div>

          {stops.length > 0 && (
            <ol className="space-y-2">
              {stops.map((s, i) => (
                <li
                  key={i}
                  className={cn(
                    "flex items-start gap-2 rounded-md border bg-background px-3 py-2 text-sm",
                    editingIdx === i && "ring-1 ring-primary/40"
                  )}
                >
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium">{s.port || (s.stop_type === "navegacao" ? "Navegação" : "—")}</span>
                      <span className="text-[11px] text-muted-foreground">{stopTypeLabel(s.stop_type)}</span>
                      {s.date && (
                        <span className="text-[11px] text-muted-foreground">
                          • {(() => { try { return format(parseLocalDate(s.date!), "dd/MM/yyyy", { locale: ptBR }); } catch { return s.date; } })()}
                        </span>
                      )}
                    </div>
                    {(s.arrival_time || s.departure_time) && (
                      <p className="text-[12px] text-muted-foreground">
                        {s.arrival_time && <>Chegada {s.arrival_time}</>}
                        {s.arrival_time && s.departure_time && " • "}
                        {s.departure_time && <>Saída {s.departure_time}</>}
                      </p>
                    )}
                    {s.notes && <p className="text-[12px] text-muted-foreground mt-0.5">{s.notes}</p>}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={i === 0} onClick={() => moveStop(i, -1)} aria-label="Mover para cima">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={i === stops.length - 1} onClick={() => moveStop(i, 1)} aria-label="Mover para baixo">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => editStop(i)} aria-label="Editar">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeStop(i)} aria-label="Remover">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <div className="rounded-md border bg-background p-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {editingIdx == null ? "Adicionar dia" : `Editando dia ${editingIdx + 1}`}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input type="date" value={draft.date || ""} onChange={(e) => setDraft({ ...draft, date: e.target.value })} placeholder="Data" />
              <Select value={draft.stop_type || "porto"} onValueChange={(v) => setDraft({ ...draft, stop_type: v as Stop["stop_type"] })}>
                <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="embarque">Embarque</SelectItem>
                  <SelectItem value="porto">Porto / Parada</SelectItem>
                  <SelectItem value="navegacao">Navegação (alto-mar)</SelectItem>
                  <SelectItem value="desembarque">Desembarque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input
              placeholder="Porto / Local (ex.: Santos, Búzios)"
              value={draft.port || ""}
              onChange={(e) => setDraft({ ...draft, port: e.target.value })}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <Input type="time" placeholder="Chegada" value={draft.arrival_time || ""} onChange={(e) => setDraft({ ...draft, arrival_time: e.target.value })} />
              <Input type="time" placeholder="Saída" value={draft.departure_time || ""} onChange={(e) => setDraft({ ...draft, departure_time: e.target.value })} />
            </div>
            <Textarea
              placeholder="Observações do dia (opcional)"
              value={draft.notes || ""}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              className="min-h-[60px]"
            />
            <div className="flex justify-end gap-2">
              {editingIdx != null && (
                <Button type="button" variant="ghost" size="sm" onClick={resetDraft}>
                  Cancelar edição
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={saveDraft}>
                <Plus className="h-3.5 w-3.5 mr-1" />
                {editingIdx == null ? "Adicionar dia" : "Salvar dia"}
              </Button>
            </div>
          </div>
        </div>

        {renderPaymentSlot(paymentSlot, basePrice)}
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Observações</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Observações adicionais..." onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />

        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Cabine com varanda" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ OTHER FORM ━━━━━━━━━━━━━━━━━━━ */
const otherSchema = z.object({
  custom_title: z.string().max(80, "Máximo 80 caracteres").optional(),
  icon_id: z.string().optional(),
  option_label: z.string().optional(),
  company_name: z.string().optional(),
  description: z.string().optional(),
  price: optionalPriceField,
});

/* ━━━━━━━━━━━━━━━━━━━ RAIL TRANSPORT FORM ━━━━━━━━━━━━━━━━━━━ */
const railSchema = z.object({
  origin_city: z.string().min(1, "Informe a cidade de origem"),
  option_label: z.string().optional(),
  origin_station: z.string().optional(),
  destination_city: z.string().min(1, "Informe a cidade de destino"),
  destination_station: z.string().optional(),
  travel_date: z.date().optional().nullable(),
  departure_time: z.string().optional(),
  arrival_time: z.string().optional(),
  operator: z.string().optional(),
  rail_type: z.enum(["high_speed", "regional", "night", "panoramic", "other"]),
  travel_class: z.enum(["economy", "second", "first", "executive", "sleeper"]),
  adults_count: z.number().min(0),
  children_count: z.number().min(0),
  description: z.string().optional(),
  whats_included: z.string().optional(),
  notes: z.string().optional(),
  wifi: z.boolean().optional(),
  power_outlets: z.boolean().optional(),
  meal_included: z.boolean().optional(),
  assigned_seat: z.boolean().optional(),
  private_cabin: z.boolean().optional(),
  panoramic_view: z.boolean().optional(),
  adult_price: optionalPriceField,
  child_price: optionalPriceField,
});

function RailTransportForm({
  onSubmit, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, adultsCount, childrenCount, initialData, paymentSlot,
}: Omit<ServiceFormProps, "serviceType">) {
  const disableDate = makeDateDisabler(tripStartDate, tripEndDate);
  const init: any = initialData?.service_data || {};
  const form = useForm<z.infer<typeof railSchema>>({
    resolver: zodResolver(railSchema),
    defaultValues: {
      origin_city: init.origin_city || "",
      origin_station: init.origin_station || "",
      destination_city: init.destination_city || "",
      destination_station: init.destination_station || "",
      travel_date: init.travel_date ? parseLocalDate(init.travel_date) : tripStartDate,
      departure_time: init.departure_time || "",
      arrival_time: init.arrival_time || "",
      operator: init.operator || "",
      rail_type: (init.rail_type as RailTransportType) || "high_speed",
      travel_class: (init.travel_class as RailTransportClass) || "economy",
      adults_count: init.adults_count ?? (adultsCount ?? 1),
      children_count: init.children_count ?? (childrenCount ?? 0),
      description: init.description || "",
      whats_included: init.whats_included || "",
      notes: init.notes || "",
      wifi: !!init.features?.wifi,
      power_outlets: !!init.features?.power_outlets,
      meal_included: !!init.features?.meal_included,
      assigned_seat: !!init.features?.assigned_seat,
      private_cabin: !!init.features?.private_cabin,
      panoramic_view: !!init.features?.panoramic_view,
      adult_price: typeof init.adult_price === "number" ? init.adult_price : 0,
      child_price: typeof init.child_price === "number" ? init.child_price : 0,
      option_label: initialData?.option_label || "",
    },
  });

  const handleSubmit = (values: z.infer<typeof railSchema>) => {
    const totalPrice =
      (values.adults_count || 0) * (values.adult_price || 0) +
      (values.children_count || 0) * (values.child_price || 0);
    const payload: RailTransportData = {
      origin_city: values.origin_city,
      origin_station: values.origin_station || undefined,
      destination_city: values.destination_city,
      destination_station: values.destination_station || undefined,
      travel_date: values.travel_date ? format(values.travel_date, "yyyy-MM-dd") : "",
      departure_time: values.departure_time || undefined,
      arrival_time: values.arrival_time || undefined,
      operator: values.operator || "",
      rail_type: values.rail_type,
      travel_class: values.travel_class,
      adults_count: values.adults_count,
      children_count: values.children_count,
      infants_count: 0,
      description: values.description || "",
      whats_included: values.whats_included || "",
      notes: values.notes || "",
      features: {
        wifi: !!values.wifi,
        power_outlets: !!values.power_outlets,
        meal_included: !!values.meal_included,
        assigned_seat: !!values.assigned_seat,
        private_cabin: !!values.private_cabin,
        panoramic_view: !!values.panoramic_view,
      },
      adult_price: values.adult_price,
      child_price: values.child_price,
      price: totalPrice,
    };
    onSubmit(payload as any, totalPrice, values.option_label || undefined, values.description || undefined);
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={railSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-6">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <TramFront className="h-4 w-4 text-primary" /> Trajeto
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="origin_city" render={({ field }) => (
              <FormItem><FormLabel>Cidade de origem</FormLabel><FormControl>
                <PlacesAutocomplete value={field.value || ""} onChange={field.onChange} placeType="city" placeholder="Ex: Paris" />
              </FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="origin_station" render={({ field }) => (
              <FormItem><FormLabel>Estação de origem <span className="text-muted-foreground font-normal">(opcional)</span></FormLabel><FormControl><Input placeholder="Ex: Gare de Lyon" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="destination_city" render={({ field }) => (
              <FormItem><FormLabel>Cidade de destino</FormLabel><FormControl>
                <PlacesAutocomplete value={field.value || ""} onChange={field.onChange} placeType="city" placeholder="Ex: Lyon" />
              </FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="destination_station" render={({ field }) => (
              <FormItem><FormLabel>Estação de destino <span className="text-muted-foreground font-normal">(opcional)</span></FormLabel><FormControl><Input placeholder="Ex: Lyon Part-Dieu" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField control={form.control} name="travel_date" render={({ field }) => (
              <FormItem className="flex flex-col"><FormLabel>Data da viagem</FormLabel>
                <Popover><PopoverTrigger asChild><FormControl>
                  <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                    {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button></FormControl></PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value || undefined} onSelect={field.onChange} disabled={disableDate} defaultMonth={defaultMonth(tripStartDate)} initialFocus className="pointer-events-auto" />
                  </PopoverContent>
                </Popover><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="departure_time" render={({ field }) => (
              <FormItem><FormLabel>Horário de saída</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="arrival_time" render={({ field }) => (
              <FormItem><FormLabel>Horário de chegada</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="operator" render={({ field }) => (
              <FormItem><FormLabel>Operadora ferroviária</FormLabel><FormControl><Input placeholder="SNCF, Trenitalia, Eurostar..." {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="rail_type" render={({ field }) => (
              <FormItem><FormLabel>Tipo de transporte</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    {(Object.keys(RAIL_TYPE_LABELS) as RailTransportType[]).map(k => (
                      <SelectItem key={k} value={k}>{RAIL_TYPE_LABELS[k]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select><FormMessage /></FormItem>
            )} />
          </div>
        </section>

        <section className="space-y-3 border-t pt-4">
          <h3 className="text-sm font-semibold text-foreground">Detalhes</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="travel_class" render={({ field }) => (
              <FormItem><FormLabel>Categoria</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    {(Object.keys(RAIL_CLASS_LABELS) as RailTransportClass[]).map(k => (
                      <SelectItem key={k} value={k}>{RAIL_CLASS_LABELS[k]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select><FormMessage /></FormItem>
            )} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="adults_count" render={({ field }) => (
              <FormItem><FormLabel>Adultos</FormLabel><FormControl><Input type="number" min={0} {...field} onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="children_count" render={({ field }) => (
              <FormItem><FormLabel>Crianças</FormLabel><FormControl><Input type="number" min={0} {...field} onChange={(e) => field.onChange(parseInt(e.target.value) || 0)} /></FormControl><FormMessage /></FormItem>
            )} />
          </div>
          <FormField control={form.control} name="description" render={({ field }) => (
            <FormItem><FormLabel>Descrição para o cliente</FormLabel><FormControl>
              <RichTextareaWithTemplate placeholder="Conte ao cliente como será o trajeto, o conforto, o que esperar..." onValueChange={field.onChange} {...field} />
            </FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="whats_included" render={({ field }) => (
            <FormItem><FormLabel>O que está incluso</FormLabel><FormControl>
              <RichTextareaWithTemplate placeholder="Bilhete, reserva de assento, bagagem permitida..." onValueChange={field.onChange} {...field} />
            </FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="notes" render={({ field }) => (
            <FormItem><FormLabel>Observações</FormLabel><FormControl>
              <RichTextareaWithTemplate placeholder="Observações internas ou avisos importantes..." onValueChange={field.onChange} {...field} />
            </FormControl><FormMessage /></FormItem>
          )} />
          <div className="space-y-2">
            <FormLabel>Características</FormLabel>
            <div className="grid gap-3 sm:grid-cols-3">
              {([
                ["wifi", "Wi-Fi"],
                ["power_outlets", "Tomadas"],
                ["meal_included", "Refeição incluída"],
                ["assigned_seat", "Assento marcado"],
                ["private_cabin", "Cabine privativa"],
                ["panoramic_view", "Vista panorâmica"],
              ] as const).map(([key, label]) => (
                <FormField key={key} control={form.control} name={key as any} render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(!!v)} />
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer font-normal">{label}</FormLabel>
                  </FormItem>
                )} />
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-3 border-t pt-4">
          <h3 className="text-sm font-semibold text-foreground">Valores por Passageiro</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="adult_price" render={({ field }) => (
              <FormItem><FormLabel>Valor Adulto</FormLabel><FormControl>
                <Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
              </FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="child_price" render={({ field }) => (
              <FormItem><FormLabel>Valor Criança</FormLabel><FormControl>
                <Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
              </FormControl><FormMessage /></FormItem>
            )} />
          </div>
          {(() => {
            const a = Number(form.watch("adults_count")) || 0;
            const c = Number(form.watch("children_count")) || 0;
            const ap = Number(form.watch("adult_price")) || 0;
            const cp = Number(form.watch("child_price")) || 0;
            const total = a * ap + c * cp;
            return (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {a} adulto(s) × {formatCurrencyInline(ap)}
                  {c > 0 && <> + {c} criança(s) × {formatCurrencyInline(cp)}</>}
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Total do Serviço</div>
                  <div className="text-lg font-semibold text-primary">{formatCurrencyInline(total)}</div>
                </div>
              </div>
            );
          })()}
        </section>

        {renderPaymentSlot(
          paymentSlot,
          (Number(form.watch("adults_count")) || 0) * (Number(form.watch("adult_price")) || 0) +
            (Number(form.watch("children_count")) || 0) * (Number(form.watch("child_price")) || 0)
        )}

        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Primeira classe" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

export const OTHER_SERVICE_NAME_LABEL = "Nome do serviço, atividade ou empresa";
export const OTHER_SERVICE_NAME_PLACEHOLDER = "Digite o nome do passeio, atividade, atração ou empresa…";
/** Ordem oficial dos campos do formulário manual de Outros Serviços. */
export const OTHER_FORM_FIELD_ORDER = [
  "custom_title",
  "icon_id",
  "company_name",
  "description",
  "photos",
  "price",
  "payment",
  "supplier",
] as const;

function OtherForm({ onSubmit, onCancel, isLoading, showOptionLabel, initialData, paymentSlot, photoSlot, supplierSlot, onPlaceIdChange, destinationContext }: Omit<ServiceFormProps, "serviceType"> & { onPlaceIdChange?: (id: string | null) => void }) {
  const init = initialData?.service_data;
  const [placeId, setPlaceId] = useState<string | null>((init as any)?.place_id ?? null);
  const initialIconId = sanitizeIncludedIconId((init as any)?.icon_id) ?? undefined;
  const [iconId, setIconId] = useState<IncludedIconId | undefined>(initialIconId);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [infoOnly, setInfoOnly] = useState<boolean>((init as any)?.info_only === true);
  const form = useForm<z.infer<typeof otherSchema>>({
    resolver: zodResolver(otherSchema),
    defaultValues: {
      custom_title: init?.custom_title || "",
      icon_id: initialIconId || "",
      company_name: init?.company_name || "",
      description: init?.description || "",
      price: init?.price ?? initialData?.amount ?? undefined,
      option_label: initialData?.option_label || "",
    },
  });

  // Serviço salvo/duplicado já vinculado a um lugar: a galeria fica disponível
  // sem exigir nova seleção. Serviços antigos (sem place_id) seguem manuais.
  useEffect(() => {
    const persisted = (init as any)?.place_id ?? null;
    if (persisted) onPlaceIdChange?.(persisted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const descriptionRequestRef = useRef<string | null>(null);

  const handlePlaceSelect = useCallback((prediction: { place_id: string; name: string; secondary?: string }) => {
    setPlaceId(prediction.place_id);
    onPlaceIdChange?.(prediction.place_id);
    form.setValue("company_name", prediction.name);
    descriptionRequestRef.current = prediction.place_id;
    void suggestServiceDescription({
      placeId: prediction.place_id,
      name: prediction.name,
      context: prediction.secondary || destinationContext || null,
    }).then((text) => {
      if (descriptionRequestRef.current !== prediction.place_id) return;
      if (!text) return;
      // Nunca sobrescreve texto já digitado pelo usuário.
      if ((form.getValues("description") || "").trim()) return;
      form.setValue("description", text);
    });
  }, [form, onPlaceIdChange, destinationContext]);

  const handleSubmit = (values: z.infer<typeof otherSchema>) => {
    onSubmit({
      custom_title: values.custom_title?.trim() || "",
      company_name: values.company_name || "",
      description: values.description,
      price: infoOnly ? 0 : (values.price ?? 0),
      ...(infoOnly ? { info_only: true } : {}),
      ...(sanitizeIncludedIconId(iconId) ? { icon_id: sanitizeIncludedIconId(iconId) as string } : {}),
      ...(placeId ? { place_id: placeId } : {}),
    }, infoOnly ? 0 : (values.price ?? 0), values.option_label || undefined);
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={otherSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField control={form.control} name="custom_title" render={({ field }) => (
            <FormItem>
              <FormLabel className="flex items-center gap-2">
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                Título do bloco
              </FormLabel>
              <FormControl>
                <Input placeholder="Outros Serviços" maxLength={80} {...field} />
              </FormControl>
              <p className="text-xs text-muted-foreground">
                Se ficar vazio, usaremos “Outros Serviços”.
              </p>
              <FormMessage />
            </FormItem>
          )} />
          {(() => {
            const EffectiveIcon = includedIconComponent(iconId || "package");
            const itemText = form.watch("custom_title")?.trim() || form.watch("company_name")?.trim() || "Outros Serviços";
            return (
              <div className="space-y-2">
                <FormLabel>Ícone do cabeçalho</FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 w-full justify-start gap-3"
                  onClick={() => setIconPickerOpen(true)}
                  aria-label={`Alterar ícone de ${itemText}`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <EffectiveIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="flex-1 text-left">{includedIconLabel(iconId || "package")}</span>
                  <Pencil className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </Button>
                <IncludedIconPicker
                  open={iconPickerOpen}
                  onOpenChange={setIconPickerOpen}
                  itemText={itemText}
                  currentIconId={iconId}
                  autoIconId="package"
                  onApply={(nextIconId) => {
                    const next = nextIconId ?? undefined;
                    setIconId(next);
                    form.setValue("icon_id", next || "", { shouldDirty: true });
                  }}
                />
              </div>
            );
          })()}
        </div>
        <FormField control={form.control} name="company_name" render={({ field }) => (
          <FormItem><FormLabel>{OTHER_SERVICE_NAME_LABEL}</FormLabel><FormControl>
            <PlacesAutocomplete
              value={field.value || ""}
              onChange={(v) => {
                field.onChange(v);
                setPlaceId(null);
                descriptionRequestRef.current = null;
                onPlaceIdChange?.(null);
              }}
              onPlaceSelect={(p) => handlePlaceSelect(p)}
              placeType="general"
              contextCity={destinationContext || undefined}
              maxResults={5}
              fetchDetailsOnSelect={false}
              placeholder={OTHER_SERVICE_NAME_PLACEHOLDER}
            />
          </FormControl>
          <p className="text-xs text-muted-foreground">
            Busque pelo nome do passeio, atração, restaurante, experiência ou empresa — ou digite livremente se preferir.
          </p>
          <FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Descrição</FormLabel><FormControl><RichTextareaWithTemplate placeholder="Descreva o serviço..." rows={3} onValueChange={field.onChange} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        {photoSlot}
        <div className="flex items-start justify-between gap-4 rounded-xl border bg-card p-4">
          <div className="space-y-0.5">
            <Label htmlFor="other-info-only" className="text-sm font-medium">Usar somente como texto informativo</Label>
            <p className="text-xs text-muted-foreground">Para regras, condições e avisos. Não tem valor, não conta como serviço e o cliente não pode selecionar.</p>
          </div>
          <Switch id="other-info-only" checked={infoOnly} onCheckedChange={(v) => { setInfoOnly(v); if (v) form.setValue("price", 0); }} />
        </div>
        {!infoOnly && (<>
        <FormField control={form.control} name="price" render={({ field }) => (
          <FormItem><FormLabel>Valor (R$)</FormLabel><FormControl><Input type="number" min={0} step="0.01" {...field} value={field.value ?? ""} onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))} /></FormControl><FormMessage /></FormItem>
        )} />
        {renderPaymentSlot(paymentSlot, form.watch("price") ?? 0)}
        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Opção recomendada" />
        {supplierSlot}
        </>)}
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}


/* ━━━━━━━━━━━━━━━━━━━ CIRCUIT FORM ━━━━━━━━━━━━━━━━━━━ */
const circuitSchema = z.object({
  circuit_name: z.string().optional(),
  option_label: z.string().optional(),
  duration: z.string().optional(),
  itinerary: z.string().optional(),
  notes: z.string().optional(),
  price: z.number().min(0),
});

function CircuitForm({ onSubmit, onCancel, isLoading, showOptionLabel, initialData, paymentSlot }: Omit<ServiceFormProps, "serviceType">) {
  const init = initialData?.service_data;
  const form = useForm<z.infer<typeof circuitSchema>>({
    resolver: zodResolver(circuitSchema),
    defaultValues: {
      circuit_name: init?.circuit_name || "",
      duration: init?.duration || "",
      itinerary: init?.itinerary || "",
      notes: init?.notes || "",
      price: init?.price ?? initialData?.amount ?? 0,
      option_label: initialData?.option_label || "",
    },
  });

  const handleSubmit = (values: z.infer<typeof circuitSchema>) => {
    onSubmit(
      {
        circuit_name: values.circuit_name,
        duration: values.duration || "",
        itinerary: values.itinerary,
        notes: values.notes || "",
        price: values.price,
      },
      values.price,
      values.option_label || undefined,
    );
  };

  return (
    <Form {...form}>
      <RequiredFieldsScope schema={circuitSchema}>
      <form onSubmit={form.handleSubmit(handleSubmit, (errs) => focusFirstInvalidField(errs as Record<string, unknown>))} className="space-y-4">
        <FormField control={form.control} name="circuit_name" render={({ field }) => (
          <FormItem><FormLabel>Nome do Circuito</FormLabel><FormControl>
            <Input placeholder="Ex: Circuito Itália Clássica" {...field} />
          </FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="duration" render={({ field }) => (
          <FormItem><FormLabel>Duração <span className="text-muted-foreground font-normal">(opcional)</span></FormLabel><FormControl>
            <Input placeholder="Ex: 10 dias / 9 noites" {...field} />
          </FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="itinerary" render={({ field }) => (
          <FormItem>
            <FormLabel>Roteiro Day by Day</FormLabel>
            <FormControl>
              <RichTextareaWithTemplate
                placeholder={"Dia 1 — Chegada em Roma\nDia 2 — City tour pelo Coliseu e Fórum Romano\nDia 3 — Vaticano e Castel Sant'Angelo\n..."}
                rows={12}
                className="font-mono text-sm leading-relaxed"
                onValueChange={field.onChange} {...field}
              />
            </FormControl>
            <p className="text-xs text-muted-foreground">Dica: separe cada dia em uma linha (Dia 1, Dia 2…). Quebras de linha são preservadas no orçamento e PDF.</p>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Observações <span className="text-muted-foreground font-normal">(opcional)</span></FormLabel><FormControl>
            <RichTextareaWithTemplate placeholder="Inclusões, exclusões, hotéis previstos, etc." rows={3} onValueChange={field.onChange} {...field} />
          </FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="price" render={({ field }) => (
          <FormItem><FormLabel>Valor (R$) <span className="text-muted-foreground font-normal">(opcional)</span></FormLabel><FormControl>
            <Input type="number" min={0} step="0.01" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
          </FormControl><FormMessage /></FormItem>
        )} />
        {renderPaymentSlot(paymentSlot, form.watch("price"))}
        <OptionLabelField control={form.control} visible={showOptionLabel || !!initialData?.option_label} placeholder="Ex: Circuito clássico" />
        <SupplierSlotOutlet />
        <ServiceFormActions>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={isLoading}>{initialData ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}Salvar</Button>
        </ServiceFormActions>
      </form>
    </RequiredFieldsScope>
    </Form>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ IMAGE UPLOAD BLOCK ━━━━━━━━━━━━━━━━━━━ */
import { optimizeImage, validateImageFile, formatFileSize } from "@/utils/imageOptimizer";

const MAX_IMAGES_PER_SERVICE = 5;

/**
 * Miniatura resiliente: resolve referências `gplace://` e aplica fallback.
 * Declarada no escopo do módulo — se ficasse dentro de outro componente, cada
 * render criaria um tipo novo e o React remontaria todas as miniaturas,
 * fazendo as fotos "piscarem" a cada digitação no formulário.
 */
export function ResolvedThumb({ imageRef, placeId, alt, className }: { imageRef: string; placeId?: string | null; alt: string; className: string }) {
  const { usable, loading, markFailed } = useServiceImages(useMemo(() => [imageRef], [imageRef]), placeId);
  const img = usable[0];
  if (!img?.src) {
    return (
      <div className={`${className} flex flex-col items-center justify-center gap-1 bg-muted/50 text-muted-foreground`} role="img" aria-label={alt}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageOff className="h-4 w-4" />}
        {!loading && <span className="text-[10px] px-1 text-center">Indisponível</span>}
      </div>
    );
  }
  return (
    <img src={img.src} alt={alt} className={className} loading="lazy" onError={() => markFailed(img.ref)} />
  );
}

/**
 * Identidade estável por foto: usa a própria referência e, quando a mesma
 * referência aparece repetida, acrescenta a ocorrência — nunca o índice puro,
 * que trocaria de dono ao remover/reordenar.
 */
export function photoKeys(urls: string[]): string[] {
  const seen = new Map<string, number>();
  return (urls || []).map((url) => {
    const n = (seen.get(url) ?? 0) + 1;
    seen.set(url, n);
    return n > 1 ? `${url}#${n}` : url;
  });
}



function ServiceImageUpload({ imageUrls, onImageUrlsChange, isUploading, placeId, hotelMode, placeKind, hasSavedService, onGalleryPendingChange, photoQuery, photoContext, conciseLabel = false, hotelSearch, googleRequestTrigger }: { imageUrls: string[]; onImageUrlsChange: (urls: string[]) => void; isUploading: boolean; placeId?: string | null; hotelMode?: boolean; placeKind?: 'hotel' | 'attraction' | 'other' | 'other_service'; hasSavedService?: boolean; onGalleryPendingChange?: (pending: boolean) => void; photoQuery?: string | null; photoContext?: string | null; conciseLabel?: boolean; hotelSearch?: React.ReactNode; googleRequestTrigger?: number }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [compressionInfo, setCompressionInfo] = useState<string>("");

  const canAddMore = imageUrls.length < MAX_IMAGES_PER_SERVICE;
  const thumbKeys = useMemo(() => photoKeys(imageUrls), [imageUrls]);

  // Estado compartilhado do bloco "Adicionar link da internet" (Ingressos):
  // gatilho na linha de ações, painel em linha própria com largura total.
  const urlImport = useImageUrlImport({
    existingUrls: imageUrls,
    onAdd: (url) => onImageUrlsChange([...imageUrls, url]),
    disabled: !canAddMore,
    limitMessage: `Máximo de ${MAX_IMAGES_PER_SERVICE} fotos por serviço.`,
  });


  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate
    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadStatus(validationError);
      setTimeout(() => setUploadStatus(""), 4000);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    if (!canAddMore) {
      setUploadStatus(`Máximo de ${MAX_IMAGES_PER_SERVICE} fotos por serviço.`);
      setTimeout(() => setUploadStatus(""), 3000);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setUploading(true);
    setUploadStatus("Otimizando imagem…");

    try {
      const result = await optimizeImage(file);
      const reduction = Math.round((1 - result.optimizedSize / result.originalSize) * 100);
      setCompressionInfo(`${formatFileSize(result.originalSize)} → ${formatFileSize(result.optimizedSize)} (−${reduction}%)`);

      setUploadStatus("Enviando…");

      if (!user?.id) {
        setUploadStatus("Sessão expirada. Faça login novamente.");
        setTimeout(() => setUploadStatus(""), 3000);
        setUploading(false);
        return;
      }

      // Upload full version (path scoped to user_id for ownership-based RLS)
      const fileId = crypto.randomUUID();
      const fullPath = `${user.id}/quotes/${fileId}.webp`;
      const { error } = await supabase.storage.from("quote-images").upload(fullPath, result.full, {
        upsert: true,
        contentType: "image/webp",
      });

      if (error) {
        setUploadStatus("Erro ao enviar. Tente novamente.");
        setTimeout(() => setUploadStatus(""), 3000);
        setUploading(false);
        return;
      }

      // Upload thumbnail (same user folder)
      const thumbPath = `${user.id}/quotes/thumb_${fileId}.webp`;
      await supabase.storage.from("quote-images").upload(thumbPath, result.thumb, {
        upsert: true,
        contentType: "image/webp",
      });

      const { data: urlData } = supabase.storage.from("quote-images").getPublicUrl(fullPath);
      onImageUrlsChange([...imageUrls, urlData.publicUrl]);
      setUploadStatus("Upload concluído ✓");
      setTimeout(() => { setUploadStatus(""); setCompressionInfo(""); }, 3000);
    } catch {
      setUploadStatus("Erro ao processar imagem.");
      setTimeout(() => setUploadStatus(""), 3000);
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeImage = (index: number) => {
    onImageUrlsChange(imageUrls.filter((_, i) => i !== index));
  };




  const handleGooglePhotosSelected = (urls: string[]) => {
    const remaining = MAX_IMAGES_PER_SERVICE - imageUrls.length;
    onImageUrlsChange([...imageUrls, ...urls.slice(0, remaining)]);
  };

  const handleGooglePhotoRemoved = (url: string) => {
    onImageUrlsChange(imageUrls.filter((u) => u !== url));
  };

  const statusColor = uploadStatus.includes("Erro") || uploadStatus.includes("Máximo") || uploadStatus.includes("Formato")
    ? "text-destructive"
    : uploadStatus.includes("✓")
      ? "text-green-600 dark:text-green-400"
      : "text-muted-foreground";

  const imageGrid = imageUrls.length > 0 && (
    <>
      {!hotelMode && <p className="text-sm font-medium">Fotos selecionadas ({imageUrls.length}/{MAX_IMAGES_PER_SERVICE})</p>}
      {hotelMode && <p className="text-sm font-medium">Fotos selecionadas</p>}
      <div className="flex flex-wrap gap-2">
        {imageUrls.map((url, i) => (
          <div key={thumbKeys[i]} className="relative inline-block group">

            <ResolvedThumb
              imageRef={url}
              placeId={placeId}
              alt={`Serviço ${i + 1}`}
              className="h-24 w-32 rounded-lg border border-border object-cover transition-opacity"
            />
            <button
              type="button"
              onClick={() => removeImage(i)}
              className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </>
  );

  const statusLine = (uploadStatus || compressionInfo) && (
    <div className="flex flex-col gap-0.5">
      {uploadStatus && <p className={`text-xs ${statusColor} animate-in fade-in`}>{uploadStatus}</p>}
      {compressionInfo && <p className="text-xs text-muted-foreground">{compressionInfo}</p>}
    </div>
  );

  // Hotel mode
  if (hotelMode) {
    return (
      <HotelPhotoGallery
        imageUrls={imageUrls}
        onImageUrlsChange={onImageUrlsChange}
        placeId={placeId}
        hasSavedService={hasSavedService}
        onPendingChange={onGalleryPendingChange}
        hotelSearch={hotelSearch}
        googleRequestTrigger={googleRequestTrigger}
      />
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{conciseLabel ? "Fotos" : "Fotos do serviço"} <span className="text-muted-foreground font-normal">{conciseLabel ? `Máx. ${MAX_IMAGES_PER_SERVICE} fotos` : `(opcional — máx. ${MAX_IMAGES_PER_SERVICE})`}</span></p>
      <div className="flex flex-wrap gap-2">
        {imageUrls.map((url, i) => (
          <div key={thumbKeys[i]} className="relative inline-block">

            <ResolvedThumb
              imageRef={url}
              placeId={placeId}
              alt={`Serviço ${i + 1}`}
              className="h-24 w-32 rounded-lg border border-border object-cover"
            />
            <button
              type="button"
              onClick={() => removeImage(i)}
              className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canAddMore && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            aria-label="Enviar foto do computador"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
            {uploading ? "Otimizando..." : "Do computador"}
          </Button>
        )}
        {canAddMore && (
          <AgencyLibraryPicker
            existingUrls={imageUrls}
            maxSelectable={MAX_IMAGES_PER_SERVICE - imageUrls.length}
            onAdd={handleGooglePhotosSelected}
          />
        )}
        {placeId && (
          <div className="contents [&>div]:basis-full">
            <GoogleHotelPhotos
              placeId={placeId}
              onPhotosSelected={handleGooglePhotosSelected}
              onPhotoRemoved={handleGooglePhotoRemoved}
              existingUrls={imageUrls}
              autoShow={placeKind === 'attraction' || placeKind === 'other_service'}
              {...(placeKind === 'attraction' ? { loadingLabel: 'Buscando fotos do local...', buttonLabel: undefined } : {})}
              {...(placeKind === 'other_service'
                ? {
                    loadingLabel: 'Buscando fotos do local...',
                    headingLabel: 'Fotos sugeridas',
                    maxPhotos: 5,
                    autoSelectFirst: true,
                  }
                : {})}
            />
          </div>
        )}
      </div>
      {statusLine}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />

      {(placeKind === 'attraction' || (!!photoQuery && photoQuery.trim().length >= 2)) && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {!!photoQuery && photoQuery.trim().length >= 2 && canAddMore && (
              <div data-testid="attraction-photo-suggestions">
                <InternetPhotosPicker
                  query={photoQuery}
                  destination={photoContext || undefined}
                  existingUrls={imageUrls}
                  onPick={handleGooglePhotosSelected}
                  limit={MAX_ATTRACTION_PHOTOS}
                  purpose="place"
                  triggerLabel="Buscar fotos sugeridas"
                  triggerClassName="h-8 gap-1.5 text-xs"
                />
              </div>
            )}
            {placeKind === 'attraction' && (
              <ImageUrlImportTrigger
                open={urlImport.open}
                onToggle={urlImport.toggle}
                disabled={!canAddMore}
              />
            )}
          </div>
          {placeKind === 'attraction' && urlImport.open && (
            <ImageUrlImportPanel state={urlImport} />
          )}
        </div>
      )}


    </div>
  );
}

/* ━━━━━━━━━━━━━━━━━━━ MAIN ROUTER ━━━━━━━━━━━━━━━━━━━ */
/* Hotel entry: mode chooser → AI import or classic HotelForm.
   Editing existing services skips chooser. */
function HotelEntry(props: Omit<ServiceFormProps, "serviceType"> & { onPlaceIdChange?: (id: string | null) => void }) {
  const isEditing = !!props.initialData;
  const [mode, setMode] = useState<"chooser" | "manual" | "import">(isEditing ? "manual" : "chooser");
  const [injectedInitial, setInjectedInitial] = useState<ServiceFormProps["initialData"] | undefined>(undefined);

  useEffect(() => {
    props.onChooserActiveChange?.(mode !== "manual");
  }, [mode, props.onChooserActiveChange]);

  if (mode === "chooser") {
    return <HotelModeChooser onChoose={(m) => setMode(m)} />;
  }
  if (mode === "import") {
    return (
      <>
        <HotelModeChooser onChoose={(m) => setMode(m)} />
        <Dialog open onOpenChange={(open) => { if (!open) setMode("chooser"); }}>
          <DialogContent className="max-w-3xl w-[95vw] max-h-[92vh] sm:max-h-[88vh] p-0 gap-0 flex flex-col overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-3 border-b shrink-0">
              <DialogTitle>Importar hospedagem com IA</DialogTitle>
              <DialogDescription>
                Envie um PDF, imagem ou cole o texto da reserva. A IA extrai hotel, datas, regime, valores e taxas para você revisar.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <HotelSmartImport
                onCancel={() => setMode("chooser")}
                onConfirm={(mapped) => {
                  setInjectedInitial({
                    service_data: mapped as any,
                    amount: mapped.price || 0,
                    option_label: null,
                    description: null,
                  });
                  setMode("manual");
                }}
                {...(props.onSubmitMany
                  ? {
                      onConfirmMany: async (items) => {
                        // Vários hotéis no mesmo documento → um serviço de
                        // hospedagem por hotel, na ordem cronológica recebida.
                        await props.onSubmitMany!(
                          items.map(({ data }) => ({
                            service_data: data as any,
                            amount: data.price || 0,
                          })),
                        );
                      },
                    }
                  : {})}
              />

            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  const merged = injectedInitial ? { ...props, initialData: injectedInitial } : props;
  return <HotelForm {...merged} />;
}

function HotelModeChooser({ onChoose }: { onChoose: (mode: "manual" | "import") => void }) {
  return (
    <ServiceModeChooser
      serviceType="hotel"
      importDescription="A IA lê a reserva, extrai hotel, cidade, datas, regime, valores e taxas, e abre a tela de revisão."
      secondaryDescription="Digite os dados da hospedagem campo a campo."
      onChoose={(m) => onChoose(m as "manual" | "import")}
    />
  );
}

/* Car rental entry: mode chooser → AI import or classic CarRentalForm.
   Editing existing services skips chooser. */
function CarRentalEntry(props: Omit<ServiceFormProps, "serviceType"> & { onPlaceIdChange?: (id: string | null) => void }) {
  const isEditing = !!props.initialData;
  const [mode, setMode] = useState<"chooser" | "manual" | "import">(isEditing ? "manual" : "chooser");
  const [injectedInitial, setInjectedInitial] = useState<ServiceFormProps["initialData"] | undefined>(undefined);

  useEffect(() => {
    props.onChooserActiveChange?.(mode !== "manual");
  }, [mode, props.onChooserActiveChange]);

  if (mode === "chooser") {
    return <CarRentalModeChooser onChoose={(m) => setMode(m)} />;
  }
  if (mode === "import") {
    return (
      <>
        <CarRentalModeChooser onChoose={(m) => setMode(m)} />
        <Dialog open onOpenChange={(open) => { if (!open) setMode("chooser"); }}>
          <DialogContent className="max-w-3xl w-[95vw] max-h-[92vh] sm:max-h-[88vh] p-0 gap-0 flex flex-col overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-3 border-b shrink-0">
              <DialogTitle>Importar locação com IA</DialogTitle>
              <DialogDescription>
                Envie um PDF, imagem ou cole o texto da reserva. A IA extrai locadora, veículo, datas, locais, valores e proteções para você revisar.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <CarRentalSmartImport
                onCancel={() => setMode("chooser")}
                onConfirm={(mapped) => {
                  setInjectedInitial({
                    service_data: mapped as any,
                    amount: mapped.price || 0,
                    option_label: null,
                    description: null,
                  });
                  setMode("manual");
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  const merged = injectedInitial ? { ...props, initialData: injectedInitial } : props;
  return <CarRentalForm {...merged} />;
}

function CarRentalModeChooser({ onChoose }: { onChoose: (mode: "manual" | "import") => void }) {
  return (
    <ServiceModeChooser
      serviceType="car_rental"
      importDescription="A IA lê a reserva, extrai locadora, veículo, datas, locais, valores e proteções, e abre a tela de revisão."
      secondaryDescription="Digite os dados da locação campo a campo."
      onChoose={(m) => onChoose(m as "manual" | "import")}
    />
  );
}

/* Flight entry: mode chooser → FlightWizard or classic FlightForm.
   Editing existing services skips chooser and opens classic form (no regression). */
function FlightEntry(props: Omit<ServiceFormProps, "serviceType">) {
  const isEditing = !!props.initialData;
  const [mode, setMode] = useState<"chooser" | "wizard" | "manual" | "import">(isEditing ? "manual" : "chooser");
  const [wizardPrefill, setWizardPrefill] = useState<WizardFlightDraft | undefined>(undefined);
  const [injectedInitial, setInjectedInitial] = useState<ServiceFormProps["initialData"] | undefined>(undefined);

  useEffect(() => {
    props.onChooserActiveChange?.(mode !== "manual");
  }, [mode, props.onChooserActiveChange]);

  if (mode === "chooser") {
    return <FlightModeChooser onChoose={(m) => setMode(m)} />;
  }
  if (mode === "import") {
    return (
      <>
        {/* Render chooser behind so user returns there on close */}
        <FlightModeChooser onChoose={(m) => setMode(m)} />
        <Dialog open onOpenChange={(open) => { if (!open) setMode("chooser"); }}>
          <DialogContent className="max-w-3xl w-[95vw] max-h-[92vh] sm:max-h-[88vh] p-0 gap-0 flex flex-col overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-3 border-b shrink-0">
              <DialogTitle>Importar passagem aérea com IA</DialogTitle>
              <DialogDescription>
                Envie um PDF, imagem ou cole o texto do orçamento. A IA extrai voos, bagagens e tarifas para você revisar.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <AirfareSmartImport
                tripStartDate={props.tripStartDate}
                onCancel={() => setMode("chooser")}
                onConfirm={(mapped) => {
                  setInjectedInitial({
                    service_data: mapped as any,
                    amount: (mapped.adult_price || 0) + (mapped.child_price || 0),
                    option_label: null,
                    description: null,
                  });
                  setMode("manual");
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  if (mode === "wizard") {
    // Stable draft key per session — falls back to "new" for unsaved services
    const draftKey = `flight-wizard:${props.initialData ? "edit" : "new"}`;
    return (
      <>
        {/* Render chooser behind so user returns there on close */}
        <FlightModeChooser onChoose={(m) => setMode(m)} />
        <Dialog open onOpenChange={(open) => { if (!open) setMode("chooser"); }}>
          <DialogContent className="max-w-5xl w-[95vw] max-h-[calc(100vh-48px)] p-0 gap-0 flex flex-col overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-3 border-b shrink-0">
              <DialogTitle>Preencher passagem aérea passo a passo</DialogTitle>
              <DialogDescription>
                Vamos preencher a passagem aérea em etapas simples. Você pode pular o que ainda não souber e completar depois.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <FlightWizard
                {...props}
                draftKey={draftKey}
                prefill={wizardPrefill}
                onOpenFullForm={(draft) => {
          // Map wizard draft → FlightForm initialData and switch to manual
          const sd: any = {
            airline: draft.airline,
            origin_city: draft.origin_city,
            destination_city: draft.destination_city,
            departure_date: draft.departure_date || "",
            return_date: draft.return_date || "",
            is_one_way: draft.is_one_way,
            includes_baggage: draft.includes_baggage,
            includes_boarding_fee: draft.includes_boarding_fee,
            fees_amount: (draft as any).fees_amount,
            charge_fees_first_installment: (draft as any).charge_fees_first_installment,
            adult_price: draft.adult_price || 0,
            child_price: draft.child_price || 0,
            notes: draft.notes || "",
            outbound_legs: draft.outbound_legs,
            return_legs: draft.return_legs,
            internal_legs: (draft as any).internal_legs,
          };
          setInjectedInitial({
            service_data: sd,
            amount: (draft.adult_price || 0) + (draft.child_price || 0),
            option_label: draft.option_label || null,
            description: draft.description || null,
          });
          setWizardPrefill(draft);
          setMode("manual");
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  // manual
  const merged = injectedInitial ? { ...props, initialData: injectedInitial } : props;
  return <FlightForm {...merged} />;
}

/* Generic entry for services that share the unified AI importer:
   transfer, attraction, insurance, cruise, circuit, other.
   Editing existing services skips the chooser. */
function GenericImportEntry({
  serviceKey,
  icon,
  children,
  ...props
}: Omit<ServiceFormProps, "serviceType"> & {
  serviceKey: GenericServiceKey;
  icon: React.ReactNode;
  children: React.ReactElement;
}) {
  const isEditing = !!props.initialData;
  const [mode, setMode] = useState<"chooser" | "manual" | "import">(isEditing ? "manual" : "chooser");
  const [injectedInitial, setInjectedInitial] = useState<ServiceFormProps["initialData"] | undefined>(undefined);
  const cfg = SERVICE_IMPORT_CONFIGS[serviceKey];

  useEffect(() => {
    props.onChooserActiveChange?.(mode !== "manual");
  }, [mode, props.onChooserActiveChange]);

  const Chooser = (
    <GenericModeChooser
      serviceType={serviceKey}
      onChoose={(m) => setMode(m)}
    />
  );

  if (mode === "chooser") return Chooser;

  if (mode === "import") {
    return (
      <>
        {Chooser}
        <Dialog open onOpenChange={(open) => { if (!open) setMode("chooser"); }}>
          <DialogContent className="max-w-3xl w-[95vw] max-h-[92vh] sm:max-h-[88vh] p-0 gap-0 flex flex-col overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-3 border-b shrink-0">
              <DialogTitle>Importar {cfg.serviceLabel} com IA</DialogTitle>
              <DialogDescription>
                Envie um PDF, imagem ou cole o texto da reserva. A IA extrai os dados principais para você revisar antes de aplicar.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <GenericServiceSmartImport
                serviceType={serviceKey}
                serviceLabel={cfg.serviceLabel}
                fields={cfg.fields}
                mapToInitialData={cfg.mapToInitialData}
                onCancel={() => setMode("chooser")}
                onConfirm={(mapped) => {
                  setInjectedInitial({
                    service_data: mapped.service_data as any,
                    amount: mapped.amount || 0,
                    option_label: null,
                    description: null,
                  });
                  setMode("manual");
                }}
                {...(props.onSubmitMany
                  ? {
                      onConfirmMany: async (items) => {
                        // Vários serviços no mesmo documento → um serviço por item.
                        await props.onSubmitMany!(
                          items.map(({ initialData }) => ({
                            service_data: initialData.service_data as any,
                            amount: initialData.amount || 0,
                          })),
                        );
                      },
                    }
                  : {})}
              />
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // manual — inject extracted initialData into the wrapped form
  const child = injectedInitial
    ? React.cloneElement(children, { initialData: injectedInitial })
    : children;
  // Services whose form already renders the photo slot internally
  const FORMS_WITH_INTERNAL_PHOTO: GenericServiceKey[] = ["attraction", "other", "cruise"];
  const showExternalPhoto = !FORMS_WITH_INTERNAL_PHOTO.includes(serviceKey) && !!props.photoSlot;
  return (
    <>
      {showExternalPhoto && props.photoSlot}
      {child}
    </>
  );
}

function GenericModeChooser({
  serviceType,
  onChoose,
}: {
  serviceType: GenericServiceKey;
  onChoose: (mode: "manual" | "import") => void;
}) {
  return (
    <ServiceModeChooser
      serviceType={serviceType}
      onChoose={(m) => onChoose(m as "manual" | "import")}
    />
  );
}

const SupplierSlotContext = React.createContext<React.ReactNode>(null);
function SupplierSlotOutlet() {
  const slot = React.useContext(SupplierSlotContext);
  return slot ? <>{slot}</> : null;
}

export function ServiceForm({ serviceType, onSubmit, onSubmitMany, onCancel, isLoading, showOptionLabel, tripStartDate, tripEndDate, adultsCount, childrenCount, initialData, paymentSlot, supplierSlot, destinationContext }: ServiceFormProps) {
  const initUrls: string[] = initialData?.image_urls?.length ? initialData.image_urls : (initialData?.image_url ? [initialData.image_url] : []);
  const [serviceImageUrls, setServiceImageUrls] = useState<string[]>(initUrls);
  const [isImgUploading, setIsImgUploading] = useState(false);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [photoQuery, setPhotoQuery] = useState<string | null>(null);
  const hasMultipleOptions = serviceType === 'flight' || serviceType === 'hotel';

  const isHotel = serviceType === 'hotel';

  const wrappedSubmit = (data: any, amount: number, optionLabel?: string, description?: string) => {
    // Hospedagem: a galeria tem autosave — cada seleção/remoção já está aplicada,
    // então nunca há pendência bloqueando o salvamento do serviço.
    return onSubmit(data, amount, optionLabel, description, serviceImageUrls.length > 0 ? serviceImageUrls[0] : undefined, serviceImageUrls);
  };

  const photoSlotElement = (
    <ServiceImageUpload
      imageUrls={serviceImageUrls}
      onImageUrlsChange={setServiceImageUrls}
      isUploading={isImgUploading}
      placeId={placeId}
      hotelMode={isHotel}
      placeKind={serviceType === 'hotel' ? 'hotel' : serviceType === 'attraction' ? 'attraction' : serviceType === 'other' ? 'other_service' : 'other'}
      hasSavedService={!!initialData}
      photoQuery={serviceType === 'attraction' ? photoQuery : undefined}
      photoContext={destinationContext}
      conciseLabel
    />
  );
  // Sugestões editáveis derivadas do orçamento (destino, datas, passageiros).
  const prefill = useMemo(
    () =>
      buildServicePrefill(serviceType as any, {
        destination: destinationContext ?? null,
        startDate: tripStartDate ?? null,
        endDate: tripEndDate ?? null,
        adults: adultsCount ?? null,
        children: childrenCount ?? null,
      }),
    [serviceType, destinationContext, tripStartDate, tripEndDate, adultsCount, childrenCount],
  );

  const formProps = {
    prefill,
    onSubmit: wrappedSubmit, onCancel, isLoading: isLoading || isImgUploading, showOptionLabel: hasMultipleOptions || !!showOptionLabel,
    tripStartDate, tripEndDate, adultsCount, childrenCount, initialData, paymentSlot, supplierSlot, photoSlot: photoSlotElement, destinationContext,
    // Documentos com vários serviços do mesmo tipo (3 ingressos, 2 transfers...)
    // criam um serviço por item — disponível para todos os tipos importáveis.
    ...(onSubmitMany ? { onSubmitMany } : {}),
    ...(['hotel', 'attraction', 'car_rental', 'other'].includes(serviceType) ? { onPlaceIdChange: setPlaceId } : {}),
    ...(serviceType === 'attraction' ? { onPhotoQueryChange: setPhotoQuery } : {}),
  };


  let formElement: React.ReactNode = null;
  switch (serviceType) {
    case "flight": formElement = <FlightEntry {...formProps} />; break;
    case "hotel": formElement = <HotelEntry {...formProps} />; break;
    case "car_rental": formElement = <CarRentalEntry {...formProps} />; break;
    case "transfer": formElement = <GenericImportEntry serviceKey="transfer" icon={<MapIcon className="h-4 w-4 text-muted-foreground" />} {...formProps}><TransferForm {...formProps} /></GenericImportEntry>; break;
    case "attraction": formElement = <GenericImportEntry serviceKey="attraction" icon={<Ticket className="h-4 w-4 text-muted-foreground" />} {...formProps}><AttractionForm {...formProps} /></GenericImportEntry>; break;
    case "insurance": formElement = <GenericImportEntry serviceKey="insurance" icon={<Shield className="h-4 w-4 text-muted-foreground" />} {...formProps}><InsuranceForm {...formProps} /></GenericImportEntry>; break;
    case "cruise": formElement = <GenericImportEntry serviceKey="cruise" icon={<Ship className="h-4 w-4 text-muted-foreground" />} {...formProps}><CruiseForm {...formProps} /></GenericImportEntry>; break;
    case "rail_transport": formElement = <GenericImportEntry serviceKey="rail_transport" icon={<MapIcon className="h-4 w-4 text-muted-foreground" />} {...formProps}><RailTransportForm {...formProps} /></GenericImportEntry>; break;
    case "circuit": formElement = <GenericImportEntry serviceKey="circuit" icon={<MapIcon className="h-4 w-4 text-muted-foreground" />} {...formProps}><CircuitForm {...formProps} /></GenericImportEntry>; break;
    case "other": formElement = <GenericImportEntry serviceKey="other" icon={<Package className="h-4 w-4 text-muted-foreground" />} {...formProps}><OtherForm {...formProps} /></GenericImportEntry>; break;
    default: return null;
  }

  return (
    <SupplierSlotContext.Provider value={serviceType === 'other' ? null : supplierSlot}>
    <div className="space-y-4">
      {!(['flight','hotel','car_rental','transfer','attraction','insurance','cruise','circuit','rail_transport','other'] as ServiceType[]).includes(serviceType) && photoSlotElement}
      {formElement}
    </div>
    </SupplierSlotContext.Provider>
  );
}
