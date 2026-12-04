import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ImmFlightRequestDialog from "@/components/whitelabel/flight/ImmFlightRequestDialog";
import type { FlightAgency, FlightSpotlightRow } from "@/lib/immFlightSpotlight";

const useAgencySiteRequest = vi.hoisted(() => vi.fn());
const submit = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest }));

const row: FlightSpotlightRow = {
  id: "test-flight", market: "nacional", destination: "Recife", airport: "GRU",
  origin: "São Paulo", out: "2027-01-10", back: "2027-01-17", image: "", priceBrl: 800,
};

describe("Destinos com a Ju flight quote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAgencySiteRequest.mockReturnValue({ state: "idle", submit });
  });

  function show(hostname: string, agency: FlightAgency = "ju") {
    vi.stubGlobal("location", { hostname });
    render(<ImmFlightRequestDialog row={row} agency={agency} onClose={() => {}} returnFocus={() => {}} />);
  }

  it("sends only to the site's own hostname, with one valid contact and consent", async () => {
    try {
      show("www.destinoscomaju.com.br");
      expect(useAgencySiteRequest).toHaveBeenCalledWith("www.destinoscomaju.com.br");
      expect(screen.getByText(/a Destinos com a Ju cota/i)).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText("Perfil da hospedagem"), { target: { value: "Conforto" } });
      fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Viajante de Teste" } });
      fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "teste@example.com" } });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento de voo com hotel" }));
      await waitFor(() => expect(submit).toHaveBeenCalledWith(expect.objectContaining({
        service_key: "aereo", lead_email: "teste@example.com", preferred_channel: "email",
        destination: "Recife", consent: true,
      })));
    } finally { vi.unstubAllGlobals(); }
  });

  it.each([
    ["bagagem", "www.bagagemnamao.com.br", "Bagagem na Mão"],
    ["curti", "www.curtiviagens.com.br", "Curti Viagens"],
    ["innovati", "www.innovati.tur.br", "Innovati Travel"],
    ["pristur", "www.pristur.com.br", "Pristur"],
  ] as const)("routes %s to its own hostname and branding without a live request", async (agency, hostname, brand) => {
    try {
      show(hostname, agency);
      expect(useAgencySiteRequest).toHaveBeenCalledWith(hostname);
      expect(screen.getByText(new RegExp("a " + brand + " cota", "i"))).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText("Perfil da hospedagem"), { target: { value: "Conforto" } });
      fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Viajante de Teste" } });
      fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "teste@example.com" } });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento de voo com hotel" }));
      await waitFor(() => expect(submit).toHaveBeenCalledWith(expect.objectContaining({
        service_key: "aereo", preferred_channel: "email", consent: true,
      })));
    } finally { vi.unstubAllGlobals(); }
  });

  it("does not send a real quote on the project preview or another agency hostname", () => {
    try {
      show("www.immturismo.com.br");
      expect(screen.queryByLabelText("Nome completo")).toBeNull();
      fireEvent.change(screen.getByLabelText("Perfil da hospedagem"), { target: { value: "Conforto" } });
      fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento de voo com hotel" }));
      expect(screen.getByRole("status")).toHaveTextContent("Nenhum dado foi enviado");
      expect(submit).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
});
