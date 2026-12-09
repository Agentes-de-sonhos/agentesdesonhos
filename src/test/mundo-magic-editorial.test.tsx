import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { BAGAGEM_NA_MAO_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import { isMundoMagicPilot } from "@/lib/cruiseShips/mundoMagicEditorial";
import CruiseShipRoutePage from "@/pages/whitelabel/CruiseShipRoutePage";

vi.mock("@/hooks/useAgencySiteRequest", () => ({
  useAgencySiteRequest: () => ({ state: "idle", error: null, submit: vi.fn(), reset: vi.fn() }),
}));

function mount(host = "www.omundoemcores.com.br", ship = "disney-magic") {
  return render(<MemoryRouter initialEntries={[`/cruzeiros/disney-cruise-line/${ship}`]}>
    <Routes><Route path="/cruzeiros/:line/:ship" element={<CruiseShipRoutePage info={{ ...BAGAGEM_NA_MAO_PREVIEW_INFO, hostname: host, agency_name: "O Mundo em Cores" }} />} /></Routes>
  </MemoryRouter>);
}

describe("Piloto editorial do Disney Magic", () => {
  it("restringe o piloto aos dois domínios oficiais e somente ao Magic", () => {
    expect(isMundoMagicPilot("omundoemcores.com.br", "disney-cruise-line", "disney-magic")).toBe(true);
    for (const hostname of ["bagagemnamao.com.br", "omundoemcores.com.br.example.com", "briefing-31-v1.preview.local"]) {
      expect(isMundoMagicPilot(hostname, "disney-cruise-line", "disney-magic")).toBe(false);
    }
    for (const [host, ship] of [["www.omundoemcores.com.br", "disney-wonder"], ["bagagemnamao.com.br", "disney-magic"]]) {
      const instance = mount(host, ship);
      expect(screen.getByTestId("cruise-ship-page")).not.toHaveClass("csp-magic-pilot");
      expect(screen.getAllByText("Conhecer a categoria +")).toHaveLength(4);
      instance.unmount();
    }
  });

  it("mostra apenas o ano de inauguração do Magic em ambos os sites", () => {
    for (const host of ["www.omundoemcores.com.br", "bagagemnamao.com.br"]) {
      const magic = mount(host, "disney-magic");
      expect(screen.getByText("Inauguração")).toBeInTheDocument();
      expect(screen.getByText("1998", { exact: true })).toBeInTheDocument();
      expect(screen.queryByText("30/07/1998")).not.toBeInTheDocument();
      magic.unmount();
    }
    mount("www.omundoemcores.com.br", "disney-wonder");
    expect(screen.getByText("Estreia")).toBeInTheDocument();
    expect(screen.queryByText("Inauguração")).not.toBeInTheDocument();
  });

  it("enriquece as cinco abas e usa texto em largura inteira sem imagem", () => {
    mount();
    for (const [label, detail] of [
      ["Ao ar livre", "AquaDunk"], ["Família", "De 3 a 10 anos"], ["Gastronomia", "Rapunzel’s Royal Table"],
      ["Entretenimento", "Tangled: The Musical"], ["Adultos e bem-estar", "Quiet Cove Pool"],
    ]) {
      fireEvent.click(screen.getByRole("tab", { name: label }));
      const tab = within(document.querySelector(".experience-panel")!);
      expect(tab.getByText(detail)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("tab", { name: "Entretenimento" }));
    expect(document.querySelector(".experience-panel")).toHaveClass("experience-panel-text-only");
    fireEvent.click(screen.getByRole("tab", { name: "Gastronomia" }));
    expect(document.querySelector(".experience-panel img")).toHaveAttribute("src", "/images/disney-magic/rapunzels-royal-table.webp");
    expect(screen.getByRole("heading", { name: "Documentação" })).toBeInTheDocument();
  });

  it("simplifica as cabines e mantém destinos sem inventar a ordem de escalas", () => {
    mount();
    expect(screen.queryByText("Conhecer a categoria +")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Cabines do Disney Magic" })).getAllByRole("img")).toHaveLength(4);
    expect(screen.getByRole("region", { name: "Temporadas do Disney Magic" })).toBeInTheDocument();
    const embarkation = screen.getByRole("group", { name: "Escolha de onde quer embarcar para ver os roteiros." });
    expect(within(embarkation).getAllByRole("button")).toHaveLength(3);
    fireEvent.click(within(embarkation).getByRole("button", { name: /Vancouver/ }));
    expect(screen.getByText("Escalas sem ordem confirmada · sem traçado")).toBeInTheDocument();
    expect(screen.getByTestId("route-details")).toHaveTextContent("Destinos identificados, sem ordem ou dias confirmados");
    fireEvent.click(screen.getByRole("button", { name: "Quero orçamento deste roteiro" }));
    expect(within(screen.getByRole("form", { name: "Solicitar orçamento" })).getByLabelText(/Roteiro/)).not.toHaveValue("");
  });
});

import DisneyCruiseDraftPreview from "@/pages/whitelabel/DisneyCruiseDraftPreview";

function mountReview(query = "", ship = "disney-magic") {
  return render(<MemoryRouter initialEntries={[`/cruzeiros/disney-cruise-line/${ship}${query}`]}>
    <Routes><Route path="/cruzeiros/disney-cruise-line/:ship" element={<DisneyCruiseDraftPreview />} /></Routes>
  </MemoryRouter>);
}

describe("Prévia técnica aberta pelo editor do Lovable", () => {
  it("usa o piloto pela URL contextual e simula a cotação sem disparos", () => {
    mountReview("?__agency_host=www.omundoemcores.com.br");
    expect(screen.getByText("Disney Magic · prévia de O Mundo em Cores")).toBeInTheDocument();
    expect(screen.getByTestId("cruise-ship-page")).toHaveClass("csp-magic-pilot");
    expect(screen.getByText("Do mergulho ao cinema no convés")).toBeInTheDocument();
    expect(screen.getByText("Apresentação: nenhum dado será enviado.")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Cabines do Disney Magic" })).getAllByRole("img")).toHaveLength(4);
    expect(screen.getAllByText("© Disney.", {exact: false}).every(credit => !credit.closest("a"))).toBe(true);
    const form = within(screen.getByRole("form", { name: "Solicitar orçamento" }));
    fireEvent.change(form.getByLabelText("Nome completo"), { target: { value: "Pessoa Teste" } });
    fireEvent.change(form.getByLabelText("WhatsApp com DDD"), { target: { value: "11999999999" } });
    fireEvent.click(form.getByRole("checkbox", { name: /Concordo/ }));
    fireEvent.submit(screen.getByRole("form", { name: "Solicitar orçamento" }));
    expect(screen.getByText("Simulação concluída.")).toBeInTheDocument();
  });

  it("não altera a prévia genérica, outros navios ou outra agência", () => {
    for (const [q, ship] of [["", "disney-magic"], ["?__agency_host=www.bagagemnamao.com.br", "disney-magic"], ["?__agency_host=www.omundoemcores.com.br", "disney-wonder"]]) {
      const instance = mountReview(q, ship);
      expect(screen.getByText("Disney Cruise Line · revisão privada")).toBeInTheDocument();
      expect(screen.getByTestId("cruise-ship-page")).not.toHaveClass("csp-magic-pilot");
      instance.unmount();
    }
  });
});
