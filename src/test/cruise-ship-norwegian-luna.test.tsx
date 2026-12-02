import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/lib/cruiseShips/harmonyAssets", () => ({ HARMONY_ASSETS: { caribbean: "/geo.json" } }));
vi.mock("leaflet", () => ({ default: null }));
vi.mock("leaflet/dist/leaflet.css", () => ({}));
const submit = vi.fn();
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, submit, reset: vi.fn() }) }));

import { NORWEGIAN_LUNA as luna } from "@/lib/cruiseShips/norwegianLuna";
import { CRUISE_SHIPS, findCruiseShip } from "@/lib/cruiseShips";
import { SEASON_SHIPS } from "@/lib/cruiseShips/season";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
import CruiseShipLovablePreview from "@/pages/whitelabel/CruiseShipLovablePreview";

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
  it("shows the licensed Miami photo only in the technical preview, without enabling gallery or submit", () => {
    render(<MemoryRouter initialEntries={["/preview/navios/ncl/norwegian-luna"]}><Routes><Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} /></Routes></MemoryRouter>);
    const image = screen.getByRole("img", { name: "Norwegian Luna saindo de Miami, com o navio inteiro visível." });
    expect(image.getAttribute("src")).toContain("norwegian-luna-miami-preview.jpg");
    expect(screen.getByRole("link", { name: "Centurion222 / Wikimedia Commons" })).toHaveAttribute("href", "https://commons.wikimedia.org/wiki/File:LunaMiamiApr252006.jpg");
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
    expect(screen.getByTestId("preview-hero").textContent).toContain("Não é foto oficial da NCL.");
    expect(screen.queryByText(/Ver todas as/)).toBeNull();
    expect(screen.getByRole("button", { name: "Solicite o seu orçamento" })).toBeDisabled();
    expect(luna.photos).toHaveLength(0);
    expect(Object.values(luna.assets)).not.toContain(image.getAttribute("src"));
  });
  it("loads the exact official YouTube player only after a click, without autoplay", () => {
    const { container } = render(<MemoryRouter initialEntries={["/preview/navios/ncl/norwegian-luna"]}><Routes><Route path="/preview/navios/:line/:ship" element={<CruiseShipLovablePreview />} /></Routes></MemoryRouter>);
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Carregar vídeo oficial" }));
    const player = container.querySelector("iframe");
    expect(player).not.toBeNull();
    const url = new URL(player?.getAttribute("src") ?? "");
    expect(url.origin).toBe("https://www.youtube-nocookie.com");
    expect(url.pathname).toBe("/embed/8twugKELuEY");
    expect(url.searchParams.get("autoplay")).toBe("0");
    expect(url.searchParams.get("controls")).toBe("1");
    expect(screen.getByRole("link", { name: "Assistir no YouTube" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=8twugKELuEY");
    fireEvent.submit(screen.getByRole("form", { name: "Solicitar orçamento" }));
    expect(submit).not.toHaveBeenCalled();
  });
  it("ignores preview video content on a real agency host", () => {
    render(<CruiseShipPage ship={luna} hostname="agencia.tur.br" previewAfterHero={<span data-testid="preview-only-video" />} />);
    expect(screen.queryByTestId("preview-only-video")).toBeNull();
  });
});
