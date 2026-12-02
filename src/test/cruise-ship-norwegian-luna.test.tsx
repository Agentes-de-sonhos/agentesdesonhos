import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

vi.mock("@/lib/cruiseShips/harmonyAssets", () => ({ HARMONY_ASSETS: { caribbean: "/geo.json" } }));
vi.mock("leaflet", () => ({ default: null }));
vi.mock("leaflet/dist/leaflet.css", () => ({}));
const submit = vi.fn();
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, submit, reset: vi.fn() }) }));

import { NORWEGIAN_LUNA as luna } from "@/lib/cruiseShips/norwegianLuna";
import { CRUISE_SHIPS, findCruiseShip } from "@/lib/cruiseShips";
import { SEASON_SHIPS } from "@/lib/cruiseShips/season";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";

describe("Norwegian Luna", () => {
  it("is reachable by direct route but never listed or in the Brazilian season", () => {
    expect(findCruiseShip("ncl", "norwegian-luna")).toBe(luna);
    expect(CRUISE_SHIPS).not.toContain(luna);
    expect(SEASON_SHIPS).not.toContain(luna);
  });
  it("has no photos, video, dated sailings or prices", () => {
    expect(luna.photos).toHaveLength(0);
    expect(luna.hero.video).toBeNull();
    expect(luna.routes.feed.sailings).toHaveLength(0);
    expect(JSON.stringify(luna)).not.toMatch(/\$|US\$|R\$/);
  });
  it("every itinerary starts and ends at its home port and maps only known ports", () => {
    for (const p of luna.routes.products!) {
      expect(p.days.length).toBe(p.nights + 1);
      expect(p.days[0].port).toBe(p.days.at(-1)!.port);
      p.days.filter(d => d.port !== "Navegação").forEach(d => expect(luna.routes.coordinates[d.port]).toBeTruthy());
    }
  });
  it("renders without gallery and does not submit on a preview host", () => {
    render(<CruiseShipPage ship={luna} hostname="ncl-luna.preview.local" />);
    expect(screen.queryByText(/Ver todas as/)).toBeNull();
    const details = screen.getByTestId("route-details");
    expect(within(details).getByText("Dia 1")).toBeTruthy();
    fireEvent.click(within(details).getByRole("button", { name: "Quero orçamento deste roteiro" }));
    const form = screen.getByRole("form", { name: "Solicitar orçamento" });
    expect((form.querySelector("select[name=roteiro]") as HTMLSelectElement).value).toBe("product:LUNA7MIARTBBPICMACZMMIA");
    fireEvent.submit(form);
    expect(submit).not.toHaveBeenCalled();
  });
});
