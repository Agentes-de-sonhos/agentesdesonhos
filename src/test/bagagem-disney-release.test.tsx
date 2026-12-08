import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { BAGAGEM_DISNEY_MENU, canShowBagagemDisney } from "@/lib/cruiseShips/disneyAgencyRelease";
import { findDisneyDraft } from "@/lib/cruiseShips/disneyEditorial";
import { ALL_CRUISE_SHIPS, INTERNATIONAL_CRUISE_SHIPS } from "@/lib/cruiseShips";
import { BAGAGEM_NA_MAO_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import CruiseShipRoutePage from "@/pages/whitelabel/CruiseShipRoutePage";
const submit = vi.fn(async (_payload: Record<string, unknown>) => ({ success: true }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, submit, reset: vi.fn() }) }));

describe("Bagagem Disney release", () => {
  it("enables precisely the eight requested ships on both official hosts", () => {
    const expected = ["magic", "wonder", "dream", "fantasy", "wish", "treasure", "destiny", "adventure"];
    expect(BAGAGEM_DISNEY_MENU.children.map(x => x.to.split("/").at(-1))).toEqual(expected.map(x => `disney-${x}`));
    for (const host of ["bagagemnamao.com.br", "www.bagagemnamao.com.br"]) {
      for (const name of expected) {
        expect(canShowBagagemDisney(host, "disney-cruise-line", `disney-${name}`)).toBe(true);
        expect(findDisneyDraft(`disney-${name}`)?.shipStatus).toBe("em_operacao");
      }
      expect(canShowBagagemDisney(host, "disney-cruise-line", "disney-believe")).toBe(false);
    }
  });
  it("keeps other agencies and global catalogs unchanged", () => {
    for (const host of ["www.destinoscomaju.com.br", "bagagemnamao.com.br.evil.test", "omundoemcores.com.br.evil.test"])
      expect(canShowBagagemDisney(host, "disney-cruise-line", "disney-magic")).toBe(false);
    expect([...ALL_CRUISE_SHIPS, ...INTERNATIONAL_CRUISE_SHIPS].filter(x => x.lineSlug === "disney-cruise-line")).toEqual([]);
  });
  it("sends a valid Disney request through the shared agency sender, not draft simulation", async () => {
    render(<MemoryRouter initialEntries={["/cruzeiros/disney-cruise-line/disney-wish"]}><Routes>
      <Route path="/cruzeiros/:line/:ship" element={<CruiseShipRoutePage info={{ ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: "bagagemnamao.com.br" }} />} />
    </Routes></MemoryRouter>);
    const form = screen.getByRole("form", { name: "Solicitar orçamento" });
    fireEvent.change(within(form).getByLabelText("Nome completo"), { target: { value: "Pessoa Teste" } });
    fireEvent.change(within(form).getByLabelText("WhatsApp com DDD"), { target: { value: "11999999999" } });
    fireEvent.click(within(form).getByRole("checkbox", { name: /Concordo/ }));
    fireEvent.submit(form);
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0]).toMatchObject({ service_key: "cruzeiros", consent: true, details: { navio: "Disney Wish" } });
  });
});