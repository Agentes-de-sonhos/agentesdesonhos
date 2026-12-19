/**
 * Dados de uma página de hotel. Tudo é dinâmico: em produção virá do cadastro
 * do hotel (com dados do Google importados uma vez e guardados em cache).
 */
export type HotelAmenityIcon =
  | "restaurant" | "room-service" | "spa" | "gym" | "pets" | "pool"
  | "wifi" | "parking" | "kids" | "beach" | "bar" | "all-inclusive" | "leisure" | "mountain" | "snow" | "view" | "home" | "cable-car";

export interface HotelPhoto {
  sourceUrl?: string;
  sourceLabel?: string;
  preserveFraming?: boolean;
  url: string;
  alt: string;
  /** Autoria exigida pela fonte (ex.: Google). Exibição por galeria depende do modo de créditos. */
  credit?: string;
  creditUrl?: string;
}

export interface HotelAmenity {
  icon: HotelAmenityIcon;
  label: string;
  description?: string;
}

export interface HotelReview { author: string; authorUrl?: string; text: string; rating?: number; relativeTime?: string }

export interface HotelGoogleData {
  rating: number;
  totalReviews: number;
  reviewsUrl: string;
  featuredReview?: HotelReview;
  /** Até 5 avaliações importadas uma vez do Google. */
  reviews?: HotelReview[];
  /** Indica que os números são ilustrativos (página modelo). */
  illustrative?: boolean;
  /** Date of the manually verified Google snapshot, never a live-update claim. */
  verifiedAt?: string;
  /** Source of the snapshot when it differs from Google Maps. */
  source?: "Google Travel";
}

export interface HotelPageData {
  slug: string;
  name: string;
  stars?: number;
  address: string;
  city: string;
  state: string;
  photos: HotelPhoto[];
  /** Crédito único exibido abaixo da galeria quando todas as fotos têm a mesma fonte. */
  galleryCredit?: string;
  galleryCreditMode?: "dialog";
  descriptionTitle?: string;
  description: string[];
  amenities: HotelAmenity[];
  checkIn?: string;
  checkOut?: string;
  scheduleNote?: string;
  google?: HotelGoogleData;
  location?: { lat: number; lng: number; mapsUrl: string };
}

export interface HotelQuoteRequest {
  hotelSlug: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  childrenAges: number[];
  extras?: Record<string, string>;
  contact: { name: string; whatsapp: string; email: string };
}
