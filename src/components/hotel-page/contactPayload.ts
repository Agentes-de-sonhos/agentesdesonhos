import type { HotelQuoteRequest } from "./types";

/** O formulário valida os contatos antes do envio. Preserve a preferência por WhatsApp quando disponível. */
export function buildHotelQuoteContactPayload({ name, whatsapp, email }: HotelQuoteRequest["contact"]) {
  return {
    lead_name: name,
    lead_phone: whatsapp,
    lead_email: email,
    preferred_channel: whatsapp.trim() ? "WhatsApp" : "E-mail",
  };
}
