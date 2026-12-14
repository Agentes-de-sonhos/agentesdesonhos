import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { AgencyResortsSection } from "@/components/resorts-brasil/AgencyResortsSection";
import { BRAZIL_RESORTS } from "@/components/resorts-brasil/resortsData";
import { BrazilResortsMap, REGION_OF } from "@/components/resorts-brasil/BrazilResortsMap";
import { applyCuration, initialSelection, toCuration } from "@/lib/resortCuration";

const props = { allHref: "/resorts-brasil", resortHref: (s: string) => `/resorts-brasil/${s}` };

describe("AgencyResortsSection", () => {
  it("abre neutro, sem estado selecionado, com 6 destaques variados", () => {
    render(<AgencyResortsSection {...props} />);
    expect(screen.getByText("Destaques pelo Brasil")).toBeTruthy();
    expect(screen.getAllByRole("listitem").length).toBe(6);
    expect(screen.getByRole("button", { name: /^Bahia, / }).getAttribute("aria-pressed")).toBe("false");
  });

  it("filtra ao clicar no estado e desmarca no segundo clique", () => {
    render(<AgencyResortsSection {...props} />);
    const total = BRAZIL_RESORTS.filter((resort) => resort.uf === "AL").length;
    const al = screen.getByRole("button", { name: `Alagoas, ${total} resorts` });
    fireEvent.click(al);
    expect(screen.getByText(new RegExp(`mostrando 6 de ${total}`))).toBeTruthy();
    fireEvent.click(al);
    expect(screen.getByText("Destaques pelo Brasil")).toBeTruthy();
  });

  it("aplica a paleta Innovati a todas as regiões e conserva a cor dos marcadores", () => {
    render(<AgencyResortsSection {...props} mapPalette="innovati" />);
    const map = screen.getByRole("group", { name: "Mapa do Brasil por estado" });
    const baCount = BRAZIL_RESORTS.filter((resort) => resort.uf === "BA").length;
    const ba = screen.getByRole("button", { name: `Bahia, ${baCount} resorts` });
    const al = screen.getByRole("button", { name: /^Alagoas, / });
    for (const state of map.querySelectorAll("[aria-pressed=false]")) {
      expect(state.querySelector("path")?.getAttribute("class")).toContain("fill-[#C7DCF1]");
      expect(state.querySelector("path")?.getAttribute("class")).toContain("group-hover:fill-[#8DB5DF]");
      const marker = map.querySelector(`[data-state-marker="${state.getAttribute("data-state-uf")}"]`);
      expect(marker?.querySelector("circle")?.getAttribute("class")).toBe("fill-[#254F87] stroke-white");
      expect(marker?.querySelector("text")?.getAttribute("class")).toContain("fill-white");
    }
    expect(map.querySelector('[aria-label="Roraima"] path')?.getAttribute("class")).toContain("fill-[#F0F2F5]");
    fireEvent.click(ba);
    fireEvent.mouseLeave(ba);
    expect(ba.getAttribute("aria-pressed")).toBe("true");
    expect(ba.querySelector("path")?.getAttribute("class")).toContain("fill-[#FFBE85]");
    const baMarker = map.querySelector('[data-state-marker="BA"]')!;
    expect(baMarker.querySelector("circle")?.getAttribute("class")).toBe("fill-[#254F87] stroke-white");
    expect(baMarker.querySelector("text")?.textContent).toBe(String(baCount));
    expect(screen.getByText(/mostrando/)).toHaveTextContent("Bahia");
    fireEvent.click(screen.getByRole("button", { name: /^Alagoas \(/ }));
    expect(al.getAttribute("aria-pressed")).toBe("true");
    expect(ba.querySelector("path")?.getAttribute("class")).toContain("fill-[#C7DCF1]");
    expect(screen.getByRole("link", { name: /^Ver todos os/ })).toHaveAttribute("href", props.allHref);
  });

  it("mostra os destaques da agência e oculta os escondidos nos contadores", () => {
    const al = BRAZIL_RESORTS.filter((r) => r.uf === "AL");
    const curation = toCuration([
      { resort_slug: al[0].slug, is_featured: false, is_hidden: true, display_order: null },
      { resort_slug: al[1].slug, is_featured: true, is_hidden: false, display_order: 1 },
    ]);
    render(<AgencyResortsSection {...props} curation={curation} agencyName="Teste" />);
    expect(screen.getByText("Seleção da Teste")).toBeTruthy();
    expect(screen.getAllByRole("listitem").length).toBe(1);
    expect(screen.getByRole("button", { name: `Alagoas, ${al.length - 1} resorts` })).toBeTruthy();
  });
});

describe("resortCuration", () => {
  it("sem destaques, sorteia um resort de cada região antes de repetir", () => {
    const visible = applyCuration(BRAZIL_RESORTS, toCuration([]));
    const { resorts, curated } = initialSelection(visible, toCuration([]), REGION_OF, 6);
    expect(curated).toBe(false);
    const regions = new Set(BRAZIL_RESORTS.map((r) => REGION_OF[r.uf]));
    const first = resorts.slice(0, regions.size).map((r) => REGION_OF[r.uf]);
    expect(new Set(first).size).toBe(regions.size);
  });
  it("destaque oculto não aparece", () => {
    const c = toCuration([{ resort_slug: "clubmed", is_featured: true, is_hidden: true, display_order: 1 }]);
    expect(c.featured).toEqual([]);
    expect(applyCuration(BRAZIL_RESORTS, c).some((r) => r.slug === "clubmed")).toBe(false);
  });
});

it("usa o mesmo SVG e os mesmos estados da paleta Innovati na página de todos os resorts", () => {
  const { container, rerender } = render(<BrazilResortsMap mapPalette="innovati" resortHref={props.resortHref} />);
  const map = screen.getByRole("group", { name: "Mapa do Brasil por estado" });
  expect(map).toHaveAttribute("data-map-palette", "innovati");
  const bahia = screen.getByRole("button", { name: /^Bahia,/ });
  const alagoas = screen.getByRole("button", { name: /^Alagoas,/ });
  const marker = map.querySelector('[data-state-marker="BA"]')!;
  expect(bahia.querySelector("path")?.getAttribute("class")).toContain("group-hover:fill-[#8DB5DF]");
  fireEvent.click(marker);
  expect(bahia).toHaveAttribute("aria-pressed", "true");
  expect(bahia.querySelector("path")?.getAttribute("class")).toContain("fill-[#FFBE85]");
  expect(marker.querySelector("circle")?.getAttribute("class")).toBe("fill-[#254F87] stroke-white");
  fireEvent.keyDown(alagoas, { key: "Enter" });
  expect(bahia).toHaveAttribute("aria-pressed", "false");
  expect(alagoas).toHaveAttribute("aria-pressed", "true");
  expect(container.querySelector('input[type=search]')).toBeInTheDocument();
  rerender(<BrazilResortsMap resortHref={props.resortHref} />);
  expect(screen.getByRole("group", { name: "Mapa do Brasil por estado" })).not.toHaveAttribute("data-map-palette");
});

it.each(["home", "catálogo"])("aplica a paleta Shopping no mapa de %s", (surface) => {
  render(surface === "home"
    ? <AgencyResortsSection {...props} mapPalette="shopping" />
    : <BrazilResortsMap mapPalette="shopping" resortHref={props.resortHref} />);
  const map = screen.getByRole("group", { name: "Mapa do Brasil por estado" });
  expect(map).toHaveAttribute("data-map-palette", "shopping");
  const ba = screen.getByRole("button", { name: /^Bahia,/ });
  const al = screen.getByRole("button", { name: /^Alagoas,/ });
  const path = ba.querySelector("path")!;
  const marker = map.querySelector('[data-state-marker="BA"]')!;
  const count = BRAZIL_RESORTS.filter(resort => resort.uf === "BA").length;
  expect(path.getAttribute("class")).toContain("fill-[var(--shopping-map-tint,#F1D5D6)]");
  expect(path.getAttribute("class")).toContain("group-hover:fill-[var(--shopping-brand-red,#B91C24)]");
  expect(map.querySelector('[aria-label="Roraima"] path')?.getAttribute("class")).toContain("fill-[#F0F2F5]");
  expect(marker.querySelector("circle")?.getAttribute("class")).toContain("fill-black");
  expect(marker.querySelector("text")).toHaveTextContent(String(count));
  fireEvent.click(marker);
  fireEvent.pointerLeave(marker);
  expect(ba).toHaveAttribute("aria-pressed", "true");
  expect(path.getAttribute("class")).toContain("fill-[var(--shopping-brand-red,#B91C24)]");
  expect(marker.querySelector("circle")?.getAttribute("class")).toContain("fill-black");
  fireEvent.keyDown(al, { key: "Enter" });
  expect(ba).toHaveAttribute("aria-pressed", "false");
  expect(al).toHaveAttribute("aria-pressed", "true");
  expect(path.getAttribute("class")).toContain("fill-[var(--shopping-map-tint,#F1D5D6)]");
});
