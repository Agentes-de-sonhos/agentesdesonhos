import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { PublicFlightCard } from "@/components/wallet/PublicFlightCard";
import { PublicServiceCard } from "@/pages/ViagemPublica";
import { CurtiFlightConnection, CurtiFlightSegment } from "@/components/wallet/CurtiFlightSegment";
import type { TripFlightSegment, TripService } from "@/types/trip";

vi.mock("@/hooks/useSecureDocument", () => ({ useSecureDocument: () => ({ open: false }) }));
vi.mock("@/components/trip/FlightStatusBadge", () => ({ FlightStatusBadge: () => null }));
vi.mock("@/components/quote/ServiceImageCarousel", () => ({ ServiceImageCarousel: () => null }));

const first: Partial<TripFlightSegment> = {
  origin_airport: "AAA", origin_city: "Origem", destination_airport: "BBB", destination_city: "Cidade de Conexão",
  flight_date: "2026-12-31", arrival_date: "2027-01-01", departure_time: "18:25", arrival_time: "09:00",
  flight_number: "1234", airline: "LATAM", segment_type: "ida",
};
const second: Partial<TripFlightSegment> = {
  origin_airport: "BBB", origin_city: "Cidade de Conexão", destination_airport: "CCC", destination_city: "Destino",
  flight_date: "2027-01-01", arrival_date: "2027-01-01", departure_time: "11:10", arrival_time: "12:40",
  flight_number: "5678", airline: "LATAM", segment_type: "conexao",
};
const access = { mode: "public" as const };

describe("layout compacto de passagens", () => {
  it("usa o layout aprovado na rota compartilhada da Carteira Digital", () => {
    render(<PublicServiceCard service={{
      id: "test-public-agency-flight", service_type: "flight",
      service_data: { segments: [first, second, { ...second, segment_type: "interno" }] },
    } as unknown as TripService} />);
    const internal = within(screen.getByRole("region", { name: "Voo 3" }));
    expect(internal.getByText("Voo interno")).toBeVisible();
    expect(internal.getByTestId("curti-flight-arrival")).toBeVisible();
    expect(screen.getByTestId("public-flight-card").querySelector('[data-flight-details="modern"]')).toBeInTheDocument();
  });

  it("mantém horários, datas e logotipo no trecho correto e mostra a conexão entre cartões", () => {
    render(<PublicFlightCard access={access} service={{
      id: "fake-flight", service_type: "flight",
      service_data: { segments: [first, second], flight_status: "emitido", locator_code: "TESTXX" },
    } as unknown as TripService} />);
    const outbound = within(screen.getByRole("region", { name: "Voo 1" }));
    const connection = within(screen.getByRole("region", { name: "Voo 2" }));
    expect(outbound.getByTestId("curti-flight-departure")).toHaveTextContent("18:25");
    expect(outbound.getByTestId("curti-flight-arrival")).toHaveTextContent("09:00");
    expect(outbound.getByTestId("curti-flight-departure-date").querySelector("time")).toHaveAttribute("datetime", "2026-12-31");
    expect(outbound.getByTestId("curti-flight-arrival-date").querySelector("time")).toHaveAttribute("datetime", "2027-01-01");
    expect(outbound.getByText("+1 dia")).toBeVisible();
    expect(outbound.getByText("LATAM · 1234")).toBeVisible();
    expect(outbound.getByText("LATAM · 1234").parentElement?.querySelector("img")).toBeInTheDocument();
    expect(screen.getByTestId("curti-flight-connection")).toHaveTextContent("Conexão em Cidade de Conexão · 2h 10min");
    expect(connection.getByText("Trecho 2 · conexão")).toBeVisible();
    expect(connection.getByTestId("curti-flight-arrival-date")).not.toHaveTextContent("+1 dia");
    expect(screen.getByText("TESTXX")).toBeVisible();
  });

  it("separa ida, conexão, voo interno e volta sem deduzir conexão só pelo aeroporto", () => {
    render(<PublicFlightCard access={access} service={{
      id: "mixed-flight", service_type: "flight", service_data: { segments: [
        first, second,
        { ...second, segment_type: "interno", origin_airport: "CCC", destination_airport: "DDD", departure_time: "16:00" },
        { ...second, segment_type: "volta", origin_airport: "DDD", destination_airport: "AAA", departure_time: "18:00" },
      ] },
    } as unknown as TripService} />);
    expect(within(screen.getByRole("region", { name: "Voo 2" })).getByText("Ida")).toBeVisible();
    expect(within(screen.getByRole("region", { name: "Voo 3" })).getByText("Voo interno")).toBeVisible();
    expect(within(screen.getByRole("region", { name: "Voo 4" })).getByText("Volta")).toBeVisible();
    expect(screen.getAllByTestId("curti-flight-connection")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Origem ⇄ Destino" })).toBeInTheDocument();
  });

  it("não presume data por comparação de relógios em fusos distintos", () => {
    render(<CurtiFlightSegment segment={{...first, arrival_date: undefined}} locale="pt-BR" label="Ida" />);
    expect(screen.getByTestId("curti-flight-arrival-date")).toHaveTextContent("Data não informada");
    expect(screen.queryByText("+1 dia")).toBeNull();
  });

  it("não mostra conexão em aeroportos diferentes ou numa ruptura de itinerário", () => {
    const { container, rerender } = render(<CurtiFlightConnection previous={first} current={{...second, origin_airport: "DDD"}} locale="pt-BR" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<CurtiFlightConnection previous={first} current={{...second, flight_date: "2027-01-04"}} locale="pt-BR" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("permite indicar a conexão sem inventar a duração", () => {
    render(<CurtiFlightConnection previous={{...first, arrival_date: undefined}} current={second} locale="pt-BR" />);
    expect(screen.getByTestId("curti-flight-connection")).toHaveTextContent(/^Conexão em Cidade de Conexão$/);
  });
});
