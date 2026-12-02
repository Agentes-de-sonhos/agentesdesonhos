import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AgencyResortsSection } from "@/components/resorts-brasil/AgencyResortsSection";
import { BrazilResortsMap } from "@/components/resorts-brasil/BrazilResortsMap";
import { BRAZIL_VIEWBOX } from "@/components/resorts-brasil/brazilStatePaths";
import { CURTI_VIAGENS_OFFICIAL_PROFILE, CURTI_VIAGENS_PREVIEW_PROFILE } from "@/lib/adsBriefingPreview";

const props = { allHref: "/resorts-brasil", resortHref: (slug: string) => `/resorts-brasil/${slug}` };
const map = () => screen.getByRole("group", { name: "Mapa do Brasil por estado" });
const up = () => screen.getByRole("button", { name: "Aumentar zoom" });
const es = () => screen.getByRole("button", { name: /^Espírito Santo,/ });

describe("zoom no mapa de resorts", () => {
  it("não muda os mapas sem a configuração", () => {
    render(<AgencyResortsSection {...props} />);
    expect(screen.queryByRole("button", { name: "Aumentar zoom" })).toBeNull();
    expect(map().getAttribute("viewBox")).toBe(BRAZIL_VIEWBOX);
  });
  it("seleciona Espírito Santo sem zoom, amplia sob comando e mantém o filtro ao restaurar", () => {
    render(<AgencyResortsSection {...props} enableMapZoom />);
    fireEvent.click(es());
    expect(es().getAttribute("aria-pressed")).toBe("true");
    expect(map().getAttribute("viewBox")).toBe(BRAZIL_VIEWBOX);
    expect(screen.getByRole("link", { name: /China Park/ })).toBeTruthy();
    fireEvent.click(up());
    const zoom = map().getAttribute("viewBox")!;
    expect(zoom).not.toBe(BRAZIL_VIEWBOX);
    const viewport = screen.getByRole("group", { name: /Mapa ampliado/ });
    fireEvent.keyDown(viewport, { key: "ArrowUp" });
    expect(map().getAttribute("viewBox")).not.toBe(zoom);
    fireEvent.click(screen.getByRole("button", { name: "Ver Brasil inteiro" }));
    expect(map().getAttribute("viewBox")).toBe(BRAZIL_VIEWBOX);
    expect(es().getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("link", { name: "Ver todos os resorts" }).getAttribute("href")).toBe("/resorts-brasil");
  });
  it("filtra o catálogo pelo seletor de estado, sem ampliar o mapa", () => {
    render(<BrazilResortsMap resortHref={props.resortHref} enableMapZoom />);
    fireEvent.change(screen.getByLabelText("Selecionar estado"), { target: { value: "ES" } });
    expect(map().getAttribute("viewBox")).toBe(BRAZIL_VIEWBOX);
    expect(es().getAttribute("aria-pressed")).toBe("true");
    expect(screen.getAllByRole("link", { name: /^Ver página do/ })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /China Park/ })).toBeTruthy();
  });
  it("arrasta no zoom sem ativar o estado ao soltar", () => {
    render(<AgencyResortsSection {...props} enableMapZoom />);
    fireEvent.click(up());
    const zoom = map().getAttribute("viewBox")!;
    const el = screen.getByRole("group", { name: /Mapa ampliado/ });
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ width: 360, height: 310 } as DOMRect);
    const pointer = (target: Element, event: string, x: number, y: number) => {
      const e = new MouseEvent(event, { bubbles: true, button: 0, clientX: x, clientY: y });
      Object.defineProperty(e, "pointerId", { value: 1 });
      fireEvent(target, e);
    };
    pointer(es(), "pointerdown", 100, 100);
    pointer(es(), "pointermove", 145, 130);
    pointer(el, "pointerup", 145, 130);
    fireEvent.click(es(), { detail: 1 });
    expect(map().getAttribute("viewBox")).not.toBe(zoom);
    expect(es().getAttribute("aria-pressed")).toBe("false");
    pointer(es(), "pointerdown", 100, 100);
    pointer(el, "pointerup", 100, 100);
    fireEvent.click(es(), { detail: 1 });
    expect(es().getAttribute("aria-pressed")).toBe("true");
  });
});

it("oculta a seção assinada somente no perfil oficial da Curti", () => {
  expect(CURTI_VIAGENS_OFFICIAL_PROFILE.sections?.signature).toEqual({ enabled: false });
  expect(CURTI_VIAGENS_OFFICIAL_PROFILE.signature?.kicker).toBe("CONSULTORIA COMPLETA DE VIAGENS");
  expect(CURTI_VIAGENS_PREVIEW_PROFILE.sections?.signature).toMatchObject({ enabled: true });
});
