import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
const submit = vi.fn();
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, submit, reset: vi.fn() }) }));
import { adaptDisneyDraft, canReviewDisney, confirmedDisneyDays, DISNEY_EDITORIAL, disneyEditorialSchema, findDisneyDraft, validDisneyPreviewQuote } from "@/lib/cruiseShips/disneyEditorial";
import { ALL_CRUISE_SHIPS, INTERNATIONAL_CRUISE_SHIPS, findCruiseShip } from "@/lib/cruiseShips";
import DisneyCruiseDraftPreview from "@/pages/whitelabel/DisneyCruiseDraftPreview";
import { CruiseShipPage } from "@/components/cruise-ship/CruiseShipPage";
const form = { name: "Pessoa Teste", phone: "", email: "teste@example.com", period: "2027-04", adults: 2, children: 1, ages: "8", cabin: "Varanda", consent: true };
const first = DISNEY_EDITORIAL.ships[0];
const renderPreview = () => render(<MemoryRouter initialEntries={["/cruzeiros/disney-cruise-line/disney-magic"]}><Routes><Route path="/cruzeiros/disney-cruise-line/:ship" element={<DisneyCruiseDraftPreview />} /></Routes></MemoryRouter>);

describe("Disney editorial drafts", () => {
  beforeEach(() => submit.mockClear());
  it("validates nine ships, eight in operation and one announced", () => {
    expect(DISNEY_EDITORIAL.ships).toHaveLength(9);
    expect(DISNEY_EDITORIAL.ships.filter(s => s.shipStatus === "em_operacao")).toHaveLength(8);
    expect(DISNEY_EDITORIAL.ships.filter(s => s.shipStatus === "estreia_anunciada").map(s => s.shipSlug)).toEqual(["disney-believe"]);
    expect(disneyEditorialSchema.safeParse({ ...DISNEY_EDITORIAL, schemaVersion: "other" }).success).toBe(false);
  });
  it("keeps all nine out of both public registries", () => {
    expect([...ALL_CRUISE_SHIPS, ...INTERNATIONAL_CRUISE_SHIPS].some(s => s.lineSlug === "disney-cruise-line")).toBe(false);
    expect(findCruiseShip("disney-cruise-line", "disney-magic")).toBeNull();
    expect(findDisneyDraft("other")).toBeNull();
  });
  it("restricts review to technical hosts, never agency domains", () => {
    expect(canReviewDisney("localhost")).toBe(true);
    expect(canReviewDisney("id-preview--project.lovable.app")).toBe(true);
    expect(canReviewDisney("www.omundoemcores.com.br")).toBe(false);
    expect(canReviewDisney("www.destinoscomaju.com.br")).toBe(false);
  });
  it("loads no candidate photo or video into any adapted ship", () => {
    for (const s of DISNEY_EDITORIAL.ships) {
      const adapted = adaptDisneyDraft(s, "Agência Alfa");
      expect(adapted.assets).toEqual({}); expect(adapted.photos).toHaveLength(0); expect(adapted.hero.video).toBeNull();
      expect(adapted.cabins.items.every(c => c.image === null)).toBe(true);
    }
  });
  it("preserves 37 examples but only recognizes one complete official day order", () => {
    const examples = DISNEY_EDITORIAL.ships.flatMap(s => s.routes.examples);
    expect(examples).toHaveLength(37);
    expect(examples.filter(e => confirmedDisneyDays(e))).toHaveLength(1);
    const wish = findDisneyDraft("disney-wish");
    const checked = wish?.routes.examples.find(e => e.date === "2027-04-22");
    if (!checked) throw new Error("Missing checked Wish departure");
    expect(confirmedDisneyDays(checked)?.map(d => d.port)).toEqual(["Port Canaveral", "Nassau", "Disney Castaway Cay", "Port Canaveral"]);
    expect(confirmedDisneyDays({ ...checked, showRouteLine: false })).toBeNull();
    expect(confirmedDisneyDays({ ...checked, dayByDay: checked.dayByDay?.slice(1) ?? null })).toBeNull();
  });
  it("never turns unverified examples into the shared sailing feed", () => {
    for (const s of DISNEY_EDITORIAL.ships) expect(adaptDisneyDraft(s, "Alfa").routes.feed.sailings).toEqual([]);
  });
  it("does not give Believe its sister ships' technical capacities", () => {
    const believe = findDisneyDraft("disney-believe"); if (!believe) throw new Error("Missing Believe");
    const facts = adaptDisneyDraft(believe, "Alfa").tech.facts;
    expect(facts).toEqual([{ label: "Classe", value: "Wish" }, { label: "Estreia anunciada", value: "18/12/2027" }]);
  });
  it("substitutes only the local agency name without mutating shared editorial content", () => {
    expect(adaptDisneyDraft(first, "Agência Alfa").quote.textA).toContain("Agência Alfa");
    expect(adaptDisneyDraft(first, "Agência Beta").quote.textA).not.toContain("Agência Alfa");
    expect(first.quote.text).toContain("{{agency_name}}");
  });
  it("accepts email or WhatsApp and still requires consent and child ages", () => {
    expect(validDisneyPreviewQuote(form)).toBe(true);
    expect(validDisneyPreviewQuote({ ...form, email: "", phone: "11999999999" })).toBe(true);
    expect(validDisneyPreviewQuote({ ...form, email: "" })).toBe(false);
    expect(validDisneyPreviewQuote({ ...form, consent: false })).toBe(false);
    expect(validDisneyPreviewQuote({ ...form, ages: "" })).toBe(false);
  });
  it("simulates a complete valid request without invoking the real sender", () => {
    renderPreview();
    const f = screen.getByRole("form", { name: "Solicitar orçamento" });
    fireEvent.change(within(f).getByLabelText("Nome completo"), { target: { value: "Pessoa Teste" } });
    fireEvent.change(within(f).getByLabelText("E-mail (ou WhatsApp)"), { target: { value: "teste@example.com" } });
    fireEvent.click(within(f).getByRole("checkbox", { name: /Concordo/ }));
    fireEvent.submit(f);
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByText("Simulação concluída.")).toBeInTheDocument();
  });
  it("ignores simulation options on a real tenant", () => {
    render(<MemoryRouter><CruiseShipPage ship={adaptDisneyDraft(first, "Alfa")} hostname="www.omundoemcores.com.br" draftPreview={{ gallery: null, routes: () => null, routeOptions: [], validForm: () => true }} /></MemoryRouter>);
    fireEvent.submit(screen.getByRole("form", { name: "Solicitar orçamento" }));
    expect(submit).not.toHaveBeenCalled();
    expect(screen.queryByText("Simulação concluída.")).toBeNull();
  });
});
