import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ImmFlightSpotlight from "@/components/whitelabel/flight/ImmFlightSpotlight";
import { matchesFlightOrigin, parseImmLocalCatalog, pickRioFlightSpotlight, RIO_FLIGHT_ORIGIN } from "@/lib/immFlightSpotlight";
import catalog from "@/data/imm/rca-current-public.json";

vi.mock("@/lib/immFlightSpotlight", async importOriginal => {
  const actual = await importOriginal<typeof import("@/lib/immFlightSpotlight")>();
  return { ...actual, lookupImmPtAX: vi.fn().mockResolvedValue(5.6) };
});
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", submit: vi.fn() }) }));
const now = new Date("2026-12-04T15:00:00Z");

describe("Bagagem na Mão RCA catalog and Rio de Janeiro origin", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const source = parseImmLocalCatalog(catalog, 5.6);
  it("uses only both Rio airports; falls back to the next verified Rio departures, not another state", () => {
    expect(source.filter(row => matchesFlightOrigin(row, RIO_FLIGHT_ORIGIN) && row.market === "nacional")).toHaveLength(39);
    expect(source.filter(row => matchesFlightOrigin(row, RIO_FLIGHT_ORIGIN) && row.market === "internacional")).toHaveLength(19);
    const national = pickRioFlightSpotlight(source, "nacional", now);
    expect(national).toHaveLength(6);
    expect(national.every(row => matchesFlightOrigin(row, RIO_FLIGHT_ORIGIN) && row.out < "2027-03-01")).toBe(true);
    const international = pickRioFlightSpotlight(source, "internacional", now);
    expect(international).toHaveLength(6);
    expect(international[0]).toMatchObject({ airport: "GIG", out: "2027-03-24" });
    expect(international.every(row => row.airport === "GIG")).toBe(true);
    expect(pickRioFlightSpotlight(source.filter(row => row.airport === "GRU"), "nacional", now)).toEqual([]);
  });

  it("opens the full finder from the homepage with both Rio airports, then allows a different city or all origins", async () => {
    render(<MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<ImmFlightSpotlight agency="bagagem" />} />
        <Route path="/passagens-aereas" element={<ImmFlightSpotlight agency="bagagem" full />} />
      </Routes>
    </MemoryRouter>);
    expect(screen.getByRole("group", { name: "Tipo de voo" }).closest("[aria-label=\"Busca de passagens\"]")).toBeNull();
    const link = screen.getByRole("link", { name: /ver todos os bloqueios/i });
    expect(link).toHaveAttribute("href", "/passagens-aereas?tipo=nacional&origem=RIO");
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(6));
    expect(screen.queryByText(/Saída de Guarulhos/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Crédito da foto", exact: true })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Créditos das fotos", exact: true }));
    const credits = screen.getByRole("dialog", { name: "Créditos das fotos" });
    expect(within(credits).getAllByRole("link", { name: "Ver original" }).length).toBeGreaterThan(0);
    fireEvent.click(within(credits).getByRole("button", { name: "Fechar créditos das fotos" }));
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    fireEvent.click(link);
    expect(screen.getByRole("heading", { level: 1, name: "Passagens aéreas" })).toBeInTheDocument();
    const search = screen.getByLabelText("Busca de passagens");
    expect(within(search).getByRole("heading", { name: "Encontre voos com bons preços" })).toBeInTheDocument();
    const market = within(search).getByRole("group", { name: "Tipo de voo" });
    expect(screen.getAllByRole("group", { name: "Tipo de voo" })).toHaveLength(1);
    const origin = screen.getByRole("combobox", { name: "Origem" });
    expect(origin).toHaveValue(RIO_FLIGHT_ORIGIN);
    expect(await screen.findByText("39 saídas nesta seleção")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Crédito da foto", exact: true }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Saída de Galeão/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Saída de Santos Dumont/).length).toBeGreaterThan(0);
    fireEvent.change(origin, { target: { value: "GRU" } });
    expect(await screen.findAllByText(/Saída de Guarulhos/)).not.toHaveLength(0);
    expect(screen.queryByText(/Saída de Santos Dumont/)).not.toBeInTheDocument();
    fireEvent.change(origin, { target: { value: "" } });
    await waitFor(() => expect(screen.getByText("626 saídas nesta seleção")).toBeInTheDocument());
    fireEvent.click(within(market).getByRole("button", { name: "Internacionais" }));
    expect(within(market).getByRole("button", { name: "Internacionais" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("626 saídas nesta seleção")).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
