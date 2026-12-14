// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.innovati.tur.br"}
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import InnovatiChicagoPilot from "@/pages/whitelabel/InnovatiChicagoPilot";

const { submit } = vi.hoisted(() => ({ submit: vi.fn(async (_payload: unknown) => {}) }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({state:"idle", error:null, submit}) }));
vi.mock("@/lib/agencyContextLink", () => ({ agencySiteHref: (url: string) => url }));
afterEach(() => { cleanup(); submit.mockClear(); vi.restoreAllMocks(); });

describe("Chicago quote period controls", () => {
  it("shows month mode initially and replaces it with the day field on demand", () => {
    render(<InnovatiChicagoPilot hostname="www.innovati.tur.br" />);
    const month = screen.getByRole("combobox", {name:"Mês desejado"}) as HTMLSelectElement;
    expect(month.options).toHaveLength(14);
    expect(screen.queryByLabelText("Data exata", {selector:"input"})).toBeNull();
    fireEvent.click(screen.getByRole("button",{name:"Data exata",exact:true}));
    const day = screen.getByLabelText("Data exata", {selector:"input"}) as HTMLInputElement;
    expect(day.type).toBe("date");
    expect(day.max.startsWith(month.options[13].value)).toBe(true);
    expect(screen.queryByRole("combobox",{name:"Mês desejado"})).toBeNull();
    fireEvent.change(day,{target:{value:day.min}});
    fireEvent.change(screen.getByLabelText("Seu nome"),{target:{value:"Pessoa Fictícia"}});
    fireEvent.change(screen.getByLabelText("E-mail"),{target:{value:"teste@example.invalid"}});
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(screen.getByRole("button",{name:"Solicitar cotação à Innovati Travel"}).closest("form")!);
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({details:expect.objectContaining({data_desejada:day.min})}));
  });
  it("uses the existing seat dialog from the sector field shortcut", () => {
    HTMLDialogElement.prototype.showModal = function() { this.setAttribute("open",""); };
    HTMLDialogElement.prototype.close = function() { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
    render(<InnovatiChicagoPilot hostname="www.innovati.tur.br" />);
    const map = screen.getByRole("button",{name:"Ver mapa",exact:true});
    fireEvent.click(map);
    const dialog = screen.getByRole("dialog",{name:"Ambassador Theatre · assentos"});
    expect(dialog.querySelector("img")?.getAttribute("src")).toContain("Ambassador-Theatre-Seating-Chart");
    fireEvent.click(screen.getByRole("button",{name:"Fechar mapa"}));
    expect(document.activeElement).toBe(map);
    expect(submit).not.toHaveBeenCalled();
  });
});