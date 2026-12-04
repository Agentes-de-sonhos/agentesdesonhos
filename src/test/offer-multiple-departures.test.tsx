import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { publicOfferSchedule, type PublicOffer } from "@/lib/offers";
import { OfferCard } from "@/pages/whitelabel/AgencyOffersPage";

const description = "Sete noites em Pipa.\n\nSaídas disponíveis: 16, 22 e 24 de janeiro de 2027.";
describe("saídas públicas de ofertas", () => {
  it("extrai uma lista de dias sem transformar datas alternativas em intervalo", () => {
    expect(publicOfferSchedule(description)).toEqual({
      label: "Saídas: 16, 22 e 24 de janeiro de 2027",
      body: "Sete noites em Pipa.",
    });
  });
  it("preserva ofertas sem um calendário explícito e rejeita datas inválidas", () => {
    const legacy = "Saídas em janeiro de 2027: 10 e de 21 a 24.";
    const invalid = "Saídas disponíveis: 29 e 30 de fevereiro de 2027.";
    expect(publicOfferSchedule(legacy)).toEqual({ label: null, body: legacy });
    expect(publicOfferSchedule(invalid)).toEqual({ label: null, body: invalid });
  });
  it("exibe a lista completa na capa e não anuncia tarifa sob consulta", () => {
    const offer: PublicOffer = {
      slug: "ferias-pipa", title: "Férias em Pipa", status: "published", price_mode: "on_request",
      travel_start: "2027-01-16", description, nights: 7,
    };
    render(<MemoryRouter><OfferCard offer={offer} href="/ofertas/ferias-pipa" fixedDeparture /></MemoryRouter>);
    expect(screen.getByText("Saídas: 16, 22 e 24 de janeiro de 2027")).toBeInTheDocument();
    expect(screen.getAllByText("7 noites")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Férias em Pipa, 7 noites" })).toBeInTheDocument();
    expect(screen.getByText("Solicite uma cotação")).toBeInTheDocument();
    expect(screen.queryByText("A partir de")).not.toBeInTheDocument();
  });
});
