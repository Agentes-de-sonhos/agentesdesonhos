import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { BAGAGEM_NA_MAO_PREVIEW_INFO } from "@/lib/adsBriefingPreview";
import { BAGAGEM_DISNEY_SHIPS } from "@/lib/cruiseShips/disneyAgencyRelease";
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
  it("padroniza as oito páginas apenas onde a frota já foi ativada", () => {
    for (const host of ["www.omundoemcores.com.br", "bagagemnamao.com.br"]) {
      for (const [i, slug] of BAGAGEM_DISNEY_SHIPS.entries()) {
        const instance = mount(host, `disney-${slug}`);
        expect(screen.getByTestId("cruise-ship-page")).toHaveClass("csp-disney-editorial");
        expect(screen.getByText("Inauguração")).toBeInTheDocument();
        expect(within(screen.getByText("Inauguração").parentElement!).getByText(String([1998, 1999, 2011, 2012, 2022, 2024, 2025, 2026][i]), { exact: true })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Ver ficha técnica" })).not.toBeInTheDocument();
        expect(screen.queryByText("Conhecer a categoria +")).not.toBeInTheDocument();
        expect(screen.getByRole("region", { name: /^Cabines do Disney/ })).toBeInTheDocument();
        expect(screen.getByRole("region", { name: /^Temporadas do Disney/ })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Exemplos de itinerários" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("tab", { name: "Entretenimento" }));
        const panel = within(screen.getByRole("tabpanel", { name: "Entretenimento" }));
        expect(panel.getAllByRole("img")).toHaveLength(1);
        expect(panel.queryByRole("button")).not.toBeInTheDocument();
        expect(panel.queryByRole("link")).not.toBeInTheDocument();
        if (slug === "magic") expect(panel.getByRole("img")).toHaveAttribute("src", "/images/disney-magic/buena-vista-theatre.webp");
        instance.unmount();
      }
    }
    for (const [host, slug] of [["www.destinoscomaju.com.br", "magic"], ["www.omundoemcores.com.br", "believe"]]) {
      const instance = mount(host, `disney-${slug}`);
      expect(screen.getByText("Página indisponível")).toBeInTheDocument();
      instance.unmount();
    }
  });

  it("mantém as cinco abas do Magic e ilustra o entretenimento com o cinema", () => {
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
    expect(within(screen.getByRole("tabpanel", { name: "Entretenimento" })).getByRole("img", { name: "Buena Vista Theatre, cinema a bordo" })).toBeInTheDocument();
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
    expect(screen.getByTestId("cruise-ship-page")).toHaveClass("csp-disney-editorial");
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

  it("mantém o contexto da agência ao trocar de navio, sem publicar o Believe", () => {
    const page = mountReview("?__agency_host=www.omundoemcores.com.br");
    fireEvent.change(screen.getByRole("combobox", { name: "Navio" }), { target: { value: "disney-wonder" } });
    expect(screen.getByText("Disney Wonder · prévia de O Mundo em Cores")).toBeInTheDocument();
    expect(screen.getByTestId("cruise-ship-page")).toHaveClass("csp-disney-editorial");
    page.unmount();
    for (const [q, ship] of [["", "disney-magic"], ["?__agency_host=www.destinoscomaju.com.br", "disney-magic"], ["?__agency_host=www.omundoemcores.com.br", "disney-believe"]]) {
      const instance = mountReview(q, ship);
      expect(screen.getByText("Disney Cruise Line · revisão privada")).toBeInTheDocument();
      expect(screen.getByTestId("cruise-ship-page")).not.toHaveClass("csp-disney-editorial");
      instance.unmount();
    }
  });
});
