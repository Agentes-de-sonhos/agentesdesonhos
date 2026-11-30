import { describe, expect, it } from "vitest";
import { getQuoteOptionLabel } from "@/lib/quoteOptionLabel";

describe("etiqueta do serviço no orçamento", () => {
  const hotel = { service_type: "hotel", service_data: { hotel_name: "Pousada São João" } };

  it("não usa o nome do hotel como etiqueta, mesmo com diferenças de caixa, espaços ou Unicode", () => {
    expect(getQuoteOptionLabel({ ...hotel, option_label: "  POUSADA  SÃO    JOÃO ".normalize("NFD") })).toBeNull();
    expect(getQuoteOptionLabel({ ...hotel, option_label: "Pousada São João" })).toBeNull();
  });

  it("preserva uma etiqueta comercial que acrescente informação", () => {
    expect(getQuoteOptionLabel({ ...hotel, option_label: "Com café da manhã" })).toBe("Com café da manhã");
    expect(getQuoteOptionLabel({ ...hotel, option_label: "Pousada São João — tarifa flexível" })).toBe("Pousada São João — tarifa flexível");
  });

  it("não inventa etiqueta quando não há uma e não remove alternativas de outros serviços", () => {
    expect(getQuoteOptionLabel(hotel)).toBeNull();
    expect(getQuoteOptionLabel({ ...hotel, service_type: "transfer", option_label: "Pousada São João" })).toBe("Pousada São João");
    expect(getQuoteOptionLabel({ service_type: "hotel", option_label: "Hospedagem a confirmar" })).toBe("Hospedagem a confirmar");
  });
});
