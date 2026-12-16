/** Shared draft validation: no writes, links or monetary quote totals. */
export const WALLET_FIELDS = {
  "flight": [
    "main_airline",
    "origin_city",
    "destination_city",
    "trip_type",
    "locator_code",
    "flight_status",
    "segments",
    "passengers",
    "carry_on",
    "checked_baggage",
    "extra_baggage",
    "baggage_rules",
    "baggage_notes",
    "checkin_url",
    "checkin_status",
    "checkin_open_date",
    "checkin_notes",
    "recommended_arrival",
    "boarding_terminal",
    "required_documents",
    "immigration_rules",
    "boarding_notes",
    "airline",
    "departure_date",
    "return_date",
    "notes"
  ],
  "hotel": [
    "hotel_name",
    "hotel_category",
    "city",
    "country",
    "check_in",
    "check_out",
    "room_type",
    "reservation_status",
    "reservation_code",
    "checkin_time",
    "early_checkin",
    "checkin_holder",
    "checkin_instructions",
    "late_arrival_policy",
    "checkout_time",
    "late_checkout",
    "late_checkout_fee",
    "checkout_instructions",
    "checkout_procedure",
    "bed_type",
    "guest_count",
    "room_view",
    "meal_plan",
    "cleaning_policy",
    "amenities",
    "address",
    "hotel_phone",
    "hotel_email",
    "hotel_website",
    "maps_url",
    "breakfast_hours",
    "restaurants_included",
    "food_notes",
    "all_inclusive_rules",
    "breakfast_included",
    "wifi_included",
    "taxes_included",
    "resort_fee",
    "parking_included",
    "transfer_included",
    "other_inclusions",
    "cancellation_policy",
    "change_policy",
    "children_policy",
    "pet_policy",
    "mandatory_fees",
    "hotel_deposit",
    "hotel_deposit_method",
    "guests",
    "special_requests",
    "agency_notes",
    "notes"
  ],
  "car_rental": [
    "rental_company",
    "reservation_code",
    "reservation_status",
    "pickup_location",
    "pickup_address",
    "pickup_city",
    "pickup_country",
    "pickup_date",
    "pickup_time",
    "pickup_terminal",
    "pickup_instructions",
    "pickup_phone",
    "pickup_maps_url",
    "dropoff_location",
    "dropoff_address",
    "dropoff_city",
    "dropoff_country",
    "dropoff_date",
    "dropoff_time",
    "dropoff_instructions",
    "dropoff_late_policy",
    "car_type",
    "car_model",
    "transmission",
    "fuel_type",
    "doors",
    "passenger_capacity",
    "luggage_capacity",
    "plate",
    "car_notes",
    "basic_insurance",
    "full_insurance",
    "third_party_protection",
    "theft_protection",
    "damage_protection",
    "deductible",
    "insurance_coverage",
    "insurance_notes",
    "deposit_amount",
    "deposit_method",
    "card_in_driver_name",
    "payment_method",
    "payment_status",
    "drivers",
    "additional_driver_fee",
    "fuel_policy",
    "fuel_rules",
    "fuel_penalty",
    "fuel_notes",
    "required_documents",
    "minimum_age",
    "international_permit",
    "traffic_rules",
    "emergency_contact",
    "agency_contact",
    "notes"
  ],
  "transfer": [
    "transfer_type",
    "transfer_mode",
    "transfer_status",
    "city",
    "date",
    "time",
    "origin_location",
    "destination_location",
    "company_name",
    "reservation_code",
    "flight_number",
    "arrival_time",
    "arrival_airport",
    "arrival_terminal",
    "driver_wait_time",
    "reception_type",
    "meeting_instructions",
    "hotel_departure_time",
    "departure_flight_time",
    "departure_airport",
    "recommended_departure",
    "boarding_point",
    "departure_alert",
    "pickup_address",
    "pickup_maps_url",
    "destination_address",
    "destination_maps_url",
    "location_notes",
    "driver_name",
    "driver_phone",
    "driver_language",
    "vehicle_plate",
    "vehicle_type",
    "vehicle_capacity",
    "luggage_capacity",
    "air_conditioning",
    "accessibility",
    "vehicle_notes",
    "passengers",
    "adults_count",
    "children_count",
    "required_documents",
    "emergency_contact",
    "agency_contact",
    "plan_b",
    "agency_notes",
    "location",
    "notes"
  ],
  "attraction": [
    "name",
    "attraction_type",
    "city",
    "country",
    "date",
    "status",
    "quantity",
    "entry_time",
    "usage_window",
    "duration",
    "access_type",
    "requires_reservation",
    "usage_instructions",
    "ticket_code",
    "confirmation_code",
    "order_number",
    "address",
    "venue_name",
    "maps_url",
    "entry_point",
    "passengers",
    "cancellation_policy",
    "change_policy",
    "attraction_rules",
    "prohibited_items",
    "dress_code",
    "required_documents",
    "agency_tips",
    "attraction_contact",
    "operator_contact",
    "agency_contact",
    "emergency_contact",
    "agency_notes",
    "notes"
  ],
  "insurance": [
    "provider",
    "plan_name",
    "policy_number",
    "destination_covered",
    "coverage_type",
    "start_date",
    "end_date",
    "status",
    "medical_assistance",
    "hospital_expenses",
    "lost_baggage",
    "trip_cancellation",
    "trip_interruption",
    "dental_assistance",
    "medical_repatriation",
    "covid_coverage",
    "coverage",
    "emergency_phone",
    "emergency_whatsapp",
    "emergency_email",
    "emergency_24h",
    "emergency_languages",
    "insurer_website",
    "how_to_activate",
    "required_documents_claim",
    "hospital_procedure",
    "reimbursement_info",
    "insured_persons",
    "trip_purpose",
    "special_activities",
    "coverage_observations",
    "agency_tips",
    "agency_notes",
    "agency_contact",
    "emergency_contact_agency",
    "notes"
  ],
  "cruise": [
    "cruise_company",
    "ship_name",
    "route",
    "embarkation_port",
    "disembarkation_port",
    "start_date",
    "end_date",
    "booking_number",
    "cabin_type",
    "cabin_number",
    "cabin_category",
    "deck",
    "occupancy",
    "meal_plan",
    "passengers",
    "itinerary",
    "checkin_url",
    "checkin_status",
    "checkin_deadline",
    "boarding_terminal",
    "port_address",
    "port_maps_url",
    "recommended_arrival",
    "required_documents",
    "baggage_policy",
    "dress_code",
    "company_rules",
    "boarding_notes",
    "onboard_currency",
    "onboard_language",
    "voltage",
    "ship_website"
  ],
  "train": [
    "origin_city",
    "origin_station",
    "destination_city",
    "destination_station",
    "travel_date",
    "departure_time",
    "arrival_time",
    "train_company",
    "train_number",
    "travel_class",
    "coach",
    "seat",
    "platform",
    "passengers",
    "boarding_notes",
    "origin_maps_url",
    "destination_maps_url"
  ],
  "other": [
    "service_name",
    "other_service_type",
    "custom_type_name",
    "city",
    "country",
    "date",
    "time",
    "duration",
    "status",
    "location_name",
    "address",
    "maps_url",
    "meeting_point",
    "how_to_arrive",
    "contact_name",
    "contact_company",
    "contact_phone",
    "contact_whatsapp",
    "contact_email",
    "contact_language",
    "reservation_code",
    "chip_operator",
    "chip_type",
    "chip_activation_instructions",
    "chip_activation_url",
    "chip_support",
    "guide_name",
    "guide_language",
    "guide_tour_time",
    "guide_tour_duration",
    "guide_meeting_point",
    "agency_tips",
    "agency_notes",
    "agency_contact",
    "emergency_contact",
    "description",
    "notes"
  ]
} as const;
const ARRAY_FIELDS: Record<WalletType, readonly string[]> = {
  "flight": [
    "segments",
    "passengers"
  ],
  "hotel": [
    "guests"
  ],
  "car_rental": [
    "drivers"
  ],
  "transfer": [
    "passengers"
  ],
  "attraction": [
    "passengers"
  ],
  "insurance": [
    "insured_persons"
  ],
  "cruise": [
    "passengers",
    "itinerary"
  ],
  "train": [
    "passengers"
  ],
  "other": []
};
export const WALLET_ENUMS = {
  "flight": {
    "trip_type": [
      "ida",
      "ida_volta",
      "multi_trechos"
    ],
    "flight_status": [
      "confirmado",
      "emitido",
      "pendente"
    ],
    "checkin_status": [
      "pendente",
      "realizado"
    ]
  },
  "hotel": {
    "reservation_status": [
      "confirmada",
      "emitida",
      "pre_reserva",
      ""
    ]
  },
  "car_rental": {
    "reservation_status": [
      "confirmada",
      "emitida",
      "a_retirar"
    ],
    "transmission": [
      "automatico",
      "manual",
      ""
    ]
  },
  "transfer": {
    "transfer_type": [
      "arrival",
      "departure",
      "inter_hotel"
    ],
    "transfer_mode": [
      "privativo",
      "compartilhado",
      "shuttle",
      ""
    ],
    "transfer_status": [
      "confirmado",
      "agendado",
      "pendente",
      ""
    ]
  },
  "attraction": {
    "attraction_type": [
      "parque",
      "show",
      "passeio",
      "museu",
      "tour",
      "evento",
      "experiencia",
      ""
    ],
    "status": [
      "confirmado",
      "reservado",
      "flexivel",
      "utilizado",
      ""
    ],
    "access_type": [
      "1_dia",
      "multi_day",
      "open_date",
      "horario_marcado",
      ""
    ]
  },
  "insurance": {
    "coverage_type": [
      "internacional",
      "nacional",
      "schengen",
      "global",
      ""
    ],
    "status": [
      "ativo",
      "expirado",
      "futuro",
      ""
    ],
    "trip_purpose": [
      "lazer",
      "negocios",
      "intercambio",
      ""
    ]
  },
  "cruise": {},
  "train": {},
  "other": {
    "other_service_type": [
      "restaurante",
      "guia_turistico",
      "chip_internet",
      "experiencia",
      "evento",
      "spa_wellness",
      "servico_vip",
      "concierge",
      "personalizado",
      ""
    ],
    "status": [
      "confirmado",
      "agendado",
      "opcional",
      ""
    ],
    "chip_type": [
      "esim",
      "fisico",
      ""
    ]
  }
} as const;
export type WalletType = keyof typeof WALLET_FIELDS;
type Scalar = string | number | boolean | null;
export type WalletValue = Scalar | Record<string, Scalar>[];
export type WalletItem = { id: string; type: WalletType; label: string; summary: string; source_ids: string[]; data: Record<string, WalletValue> };
export type WalletDraft = { destination: string; start_date: string; end_date: string; services: WalletItem[]; questions: string[] };
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const text = (x: unknown, max = 2000) => typeof x === "string" ? x.slice(0, max) : "";
export function validWalletDate(x: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const [y,m,d] = x.split("-").map(Number), date = new Date(y,m-1,d);
  return date.getFullYear() === y && date.getMonth() === m-1 && date.getDate() === d;
}
function scalar(x: unknown): x is Scalar { return x === null || typeof x === "string" || typeof x === "boolean" || (typeof x === "number" && Number.isFinite(x)); }
export function walletServiceData(type: WalletType, raw: unknown): Record<string, WalletValue> {
  if (!object(raw)) throw new Error("Dados do serviço inválidos.");
  const result: Record<string, WalletValue> = {};
  for (const key of WALLET_FIELDS[type]) {
    const v = raw[key];
    if (ARRAY_FIELDS[type].includes(key)) {
      if (v != null && !Array.isArray(v)) throw new Error("Lista do serviço inválida.");
      result[key] = (Array.isArray(v) ? v : []).slice(0,100).map((row: unknown) => {
        if (!object(row)) throw new Error("Item da lista inválido.");
        const out: Record<string, Scalar> = {};
        for (const [k,val] of Object.entries(row)) {
          if (["__proto__","constructor","prototype"].includes(k) || !scalar(val)) throw new Error("Campo do serviço inválido.");
          out[k] = typeof val === "string" ? val.slice(0,2000) : val;
        }
        return out;
      });
    } else {
      if (v != null && !scalar(v)) throw new Error("Campo do serviço inválido.");
      if (v == null) result[key] = key === "quantity" ? 0 : "";
      else if (key === "quantity") result[key] = typeof v === "number" && v >= 0 ? v : 0;
      else if (scalar(v)) result[key] = typeof v === "boolean" ? (v ? "sim" : "nao") : String(v).slice(0,4000);
      if (["breakfast_included","wifi_included","taxes_included","parking_included","transfer_included"].includes(key)) {
        const answer = String(result[key]).trim().toLowerCase();
        if (["sim","yes","true"].includes(answer)) result[key] = "sim";
        else if (["não","nao","no","false"].includes(answer)) result[key] = "nao";
      }
      const enums: Record<string, readonly string[]> = WALLET_ENUMS[type];
      if (enums[key] && !enums[key].includes(String(result[key]))) result[key] = "";
    }
  }
  return result;
}
export function validateWalletDraft(raw: unknown): WalletDraft {
  if (!object(raw) || !Array.isArray(raw.services) || raw.services.length > 40) throw new Error("Prévia da carteira inválida.");
  const ids = new Set<string>();
  const services = raw.services.map((r: unknown): WalletItem => {
    if (!object(r) || typeof r.type !== "string" || !Object.prototype.hasOwnProperty.call(WALLET_FIELDS,r.type)) throw new Error("Tipo de serviço inválido.");
    const id = text(r.id,60);
    if (!id || ids.has(id)) throw new Error("Há serviços duplicados na prévia.");
    ids.add(id);
    const type = r.type as WalletType;
    const data = typeof r.data_json === "string" ? JSON.parse(r.data_json) : r.data;
    return { id,type,label:text(r.label,160) || "Serviço",summary:text(r.summary,600),data:walletServiceData(type,data),source_ids:Array.isArray(r.source_ids) ? [...new Set(r.source_ids.map(x=>text(x,100)).filter(Boolean))] : [] };
  });
  const start_date=text(raw.start_date,10),end_date=text(raw.end_date,10);
  if ((start_date && !validWalletDate(start_date)) || (end_date && !validWalletDate(end_date))) throw new Error("Data inválida na prévia. Informe o dia, mês e ano.");
  return { destination:text(raw.destination,200),start_date,end_date,services,questions:Array.isArray(raw.questions) ? raw.questions.slice(0,3).map(q=>text(q,300)).filter(Boolean) : [] };
}
export function walletMissing(draft: WalletDraft, clientId?: string): string[] {
  const missing: string[] = [];
  if (!clientId) missing.push("Selecione o cliente no cadastro.");
  if (!draft.destination.trim()) missing.push("Informe o destino.");
  if (!validWalletDate(draft.start_date) || !validWalletDate(draft.end_date)) missing.push("Informe as datas de início e fim, com ano.");
  else if (draft.end_date < draft.start_date) missing.push("A data final não pode ser anterior à inicial.");
  if (!draft.services.length) missing.push("Inclua pelo menos um serviço.");
  return missing;
}
