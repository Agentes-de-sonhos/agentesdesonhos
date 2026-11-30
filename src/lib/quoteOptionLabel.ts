type QuoteOptionLabelInput = {
  service_type: string;
  service_data?: unknown;
  option_label?: string | null;
};

function comparableName(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
}

/** A etiqueta comercial não deve repetir o nome que a hospedagem já exibe. */
export function getQuoteOptionLabel(service: QuoteOptionLabelInput): string | null {
  const label = service.option_label;
  if (!label?.trim()) return null;
  if (service.service_type !== "hotel") return label;

  const hotelName = (service.service_data as { hotel_name?: unknown } | null)?.hotel_name;
  if (typeof hotelName === "string" && comparableName(label) === comparableName(hotelName)) {
    return null;
  }
  return label;
}
