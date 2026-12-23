import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import CruisesContent from "@/components/cruisesLanding/CruisesContent";
import { cruiseDefaults, cruiseRequest, validateCruiseStep } from "@/components/cruisesLanding/cruisesModel";
import { CRUISES_PATH, cruisesLandingMode } from "@/lib/agencyServiceLandings";
import { siteNavLinks, withCruisesLink } from "@/components/whitelabel/AgencySiteLayout";
import { tripItemFromRequest } from "@/lib/tripCart";

afterEach(cleanup);
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const next = () => fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
const LIMITES = "9433421c-2252-4030-acab-135c03ab009e";

describe("página de cruzeiros", () => {
  it("vale para todos os sites, menos a 100 Limites, e só simula em endereços técnicos", () => {
    expect(cruisesLandingMode({ hostname: "www.kaributurismo.com.br" }, "www.kaributurismo.com.br")).toBe("live");
    expect(cruisesLandingMode({ hostname: "paraisoviagens.com" }, "paraisoviagens.com")).toBe("live");
    expect(cruisesLandingMode({ hostname: "immturismo.com.br" }, "id-preview--abcdef-123.lovable.app")).toBe("preview");
    expect(cruisesLandingMode({ hostname: "www.100limites.tur.br" }, "www.100limites.tur.br")).toBeNull();
    expect(cruisesLandingMode({ hostname: "outro.tur.br", user_id: LIMITES }, "outro.tur.br")).toBeNull();
    expect(cruisesLandingMode({ hostname: "100limites.tur.br" }, "localhost")).toBeNull();
  });

  it("põe Cruzeiros no menu principal ao lado de Locação de carro, nunca na 100 Limites", () => {
    const beside = withCruisesLink([{ label: "Início", to: "/" }, { label: "Locação de carro", to: "/locacao-de-carro" }, { label: "Seguro viagem", to: "/seguro-viagem" }, { label: "Sobre", to: "/#sobre" }], "kaributurismo.com.br");
    expect(beside.map(item => item.label)).toEqual(["Início", "Cruzeiros", "Locação de carro", "Seguro viagem", "Sobre"]);
    expect(withCruisesLink(beside, "kaributurismo.com.br")).toHaveLength(5);
    for (const host of ["kaributurismo.com.br", "paraisoviagens.com", "destinoscomaju.com.br", "immturismo.com.br", "pristur.com.br"]) {
      expect(siteNavLinks(host).filter(item => item.to === CRUISES_PATH)).toHaveLength(1);
    }
    expect(siteNavLinks("100limites.tur.br").some(item => item.to === CRUISES_PATH)).toBe(false);
  });

  it("repete MSC e Costa no exterior e identifica Grand Amazon sem Iberostar", () => {
    render(<CruisesContent preview />);
    const names = (list: string) => Array.from(screen.getByRole("list", { name: list }).querySelectorAll("li")).map(li => li.getAttribute("data-brand"));
    expect(names("No Brasil")).toEqual(["MSC Cruzeiros", "Costa Cruzeiros", "Grand Amazon"]);
    expect(names("No exterior")).toEqual(["MSC Cruzeiros", "Costa Cruzeiros", "Princess Cruises", "Royal Caribbean", "Norwegian Cruise Line", "Disney Cruise Line"]);
    expect(screen.queryByRole("img", { name: /Iberostar/ })).not.toBeInTheDocument();
  });

  it("exige a idade de cada criança e recusa mês passado", () => {
    expect(validateCruiseStep(1, { ...cruiseDefaults, region: "Caribe e Bahamas", periods: ["2027-03", "2020-01"] }, "2026-12")).toMatch(/mês passado/);
    expect(validateCruiseStep(1, { ...cruiseDefaults, region: "Caribe e Bahamas", periods: ["2027-13"] }, "2026-12")).toMatch(/válidos/);
    expect(validateCruiseStep(1, { ...cruiseDefaults, region: "Caribe e Bahamas", periods: [] }, "2026-12")).toBeNull();
    expect(validateCruiseStep(2, { ...cruiseDefaults, children: "2", ages: "4" }, "2026-12")).toMatch(/idade de cada criança/);
    expect(validateCruiseStep(2, { ...cruiseDefaults, children: "2", ages: "4, 9" }, "2026-12")).toBeNull();
  });

  it("leva o pedido completo para a cesta em um único item, sem dados de contato", () => {
    const request = cruiseRequest({ ...cruiseDefaults, region: "Caribe e Bahamas", periods: ["2099-07"], duration: "6 a 8 noites", children: "1", ages: "9", cabin: "Com varanda", lines: ["Royal Caribbean", "Disney Cruise Line"], notes: "Aniversário", name: "Fulana", phone: "11900000000" });
    const item = tripItemFromRequest({ ...request, details: {} });
    expect(item).toMatchObject({ service_key: "cruzeiros", title: "Cruzeiro", destination: "Caribe e Bahamas" });
    expect(item?.summary).toBe("Destino: Caribe e Bahamas | Embarque: julho de 2099 | Duração: 6 a 8 noites | Passageiros: 2 adulto(s), 1 criança(s) (9 anos) | Cabine: Com varanda | Companhias de interesse: Royal Caribbean, Disney Cruise Line | Observações: Aniversário");
    expect(item?.summary).not.toMatch(/Fulana|11900000000/);
  });

  it("preserva todos os meses de anos diferentes, ordenados e sem duplicação", () => {
    const request = cruiseRequest({ ...cruiseDefaults, region: "Alasca", periods: ["2028-01", "2027-07", "2027-07"] });
    expect(request.details.periodo_desejado).toBe("julho de 2027, janeiro de 2028");
    expect(tripItemFromRequest({ ...request, details: {} })?.summary).toContain("Embarque: julho de 2027, janeiro de 2028");
  });

  it("só confirma o envio direto depois do recebimento no CRM", async () => {
    const transport = vi.fn().mockResolvedValueOnce({ error: true }).mockResolvedValueOnce({ success: true });
    render(<CruisesContent preview={false} submit={transport} />);
    fill("Região do cruzeiro", "Costa brasileira"); next();
    next();
    fill("Nome", "Teste Pessoa"); fill("WhatsApp com DDD", "11900000000");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Solicitar cotação" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível confirmar"));
    expect(screen.getByLabelText("Nome")).toHaveValue("Teste Pessoa");
    fireEvent.click(screen.getByRole("button", { name: "Solicitar cotação" }));
    await waitFor(() => expect(screen.getByText("Solicitação recebida")).toBeVisible());
    expect(transport).toHaveBeenCalledWith(expect.objectContaining({ service_key: "cruzeiros", details: expect.objectContaining({ regiao: "Costa brasileira", companhia: "Sem preferência" }) }));
  });
});
