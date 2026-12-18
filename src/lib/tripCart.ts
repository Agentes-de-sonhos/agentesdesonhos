/**
 * Cesta "Minha Viagem" no site da agência. As regras (limite, validação e o
 * corpo do pedido único) vêm do módulo compartilhado com o servidor; aqui ficam
 * apenas a liberação por site e o armazenamento no navegador do visitante.
 */
import { sanitizeTripItems, TRIP_CART_SERVICE_KEYS, TRIP_CART_SERVICE_LABELS, type TripCartItem } from "../../supabase/functions/_shared/tripCart";

export * from "../../supabase/functions/_shared/tripCart";

/** Sites com a cesta liberada (lista exata; piloto: Karibu). */
const TRIP_CART_HOSTS = new Set(["kaributurismo.com.br", "www.kaributurismo.com.br"]);

export function tripCartEnabled(hostname?: string | null): boolean {
  return TRIP_CART_HOSTS.has((hostname || "").trim().toLowerCase());
}

/** A cesta é isolada por site: nunca compartilhada entre agências. */
export function tripCartStorageKey(hostname: string): string {
  return `ads_trip_cart:${(hostname || "").trim().toLowerCase().replace(/^www\./, "")}`;
}

export function readTripCart(hostname: string): TripCartItem[] {
  try {
    return sanitizeTripItems(JSON.parse(window.localStorage.getItem(tripCartStorageKey(hostname)) || "[]"));
  } catch {
    return [];
  }
}

export function writeTripCart(hostname: string, items: TripCartItem[]) {
  try {
    if (items.length) window.localStorage.setItem(tripCartStorageKey(hostname), JSON.stringify(items));
    else window.localStorage.removeItem(tripCartStorageKey(hostname));
  } catch {
    /* armazenamento indisponível: a cesta vale só nesta visita */
  }
}

export function newTripItemId(): string {
  return crypto.randomUUID();
}

/** Campos do pedido avulso de uma página que interessam à cesta. */
export interface TripRequestLike {
  service_key?: unknown;
  service_label?: unknown;
  destination?: unknown;
  summary?: unknown;
  details?: Record<string, unknown>;
  notes?: unknown;
}

/**
 * Converte o pedido avulso de uma página (o mesmo corpo enviado por
 * `useAgencySiteRequest`) em um item da cesta. Só leva o serviço, o destino e
 * o resumo: contato, consentimento e observações ficam para o envio da cesta.
 */
export function tripItemFromRequest(request: TripRequestLike): TripCartItem | null {
  const str = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  const rawKey = str(request.service_key).toLowerCase();
  const service_key = (TRIP_CART_SERVICE_KEYS as readonly string[]).includes(rawKey) ? rawKey : "pacotes";
  const title = str(request.service_label);
  if (!title) return null;
  const summaryBase = str(request.summary)
    .replace(/^Serviços solicitados: [^|]*\|\s*/, "")
    .replace(/\s*[·|]\s*Origem: Site[^|·]*$/, "");
  const detailLines = Object.entries(request.details ?? {})
    .filter(([key, value]) => !/^(lead_|contact|consent|honeypot|request_id|origem|servicos|catalog_version)/.test(key)
      && (typeof value === "string" || typeof value === "number" || typeof value === "boolean") && String(value).trim())
    .map(([key, value]) => `${key.replace(/_/g, " ")}: ${str(String(value))}`);
  const summary = [summaryBase, ...detailLines, str(request.notes) ? `Observações: ${str(request.notes)}` : ""].filter(Boolean).join(" | ");
  // The existing server stores each complete item in a 400-character line.
  // Never silently discard an answer when the combined item exceeds that bound.
  const label = TRIP_CART_SERVICE_LABELS[service_key] ?? title;
  const head = title && title !== label ? `${label} — ${title}` : label;
  if ([head, summary].filter(Boolean).join(": ").length > 400) return null;
  const destination = str(request.destination);
  const [item] = sanitizeTripItems([{
    id: newTripItemId(), service_key, title, summary,
    ...(destination ? { destination } : {}), added_at: new Date().toISOString(),
  }]);
  return item ?? null;
}
