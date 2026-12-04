import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import CarRentalContent from "@/components/carRental/CarRentalContent";
import { rentalDefaults, validateRentalStep } from "@/components/carRental/rentalModel";
import { agencyServiceLandingMode } from "@/lib/agencyServiceLandings";
afterEach(cleanup);
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), {target:{value}});
const continueForm = () => fireEvent.click(screen.getByRole("button",{name:"Continuar"}));
function fillJourney() {
  fireEvent.click(screen.getByLabelText("Exterior"));
  fill("País de retirada","França");
  fill("Cidade ou aeroporto de retirada","Paris CDG");
  fill("Data de retirada","2099-10-02");
  fill("Horário de retirada (local)","12:00");
  fireEvent.click(screen.getByLabelText("Devolução no mesmo local"));
  fill("Cidade ou aeroporto de devolução","Roma, Itália");
  fill("Data de devolução","2099-10-09");
  fill("Horário de devolução (local)","12:00");
  fireEvent.click(screen.getByLabelText("Pretendo cruzar fronteiras com o carro"));
  fill("Países do trajeto","França e Itália");
  continueForm();
}
function fillContact() {
  fill("Idade do condutor principal","25 a 69 anos");
  continueForm();
  fill("Nome","Teste Pessoa");
  fill("WhatsApp com DDD","11900000000");
  fireEvent.click(screen.getByRole("checkbox"));
}
describe("locação de carro", () => {
  it("routes live service forms only on enabled matching agency domains", () => {
    expect(agencyServiceLandingMode("www.bagagemnamao.com.br","bagagemnamao.com.br")).toBe("live");
    expect(agencyServiceLandingMode("bagagemnamao.com.br","www.bagagemnamao.com.br")).toBe("live");
    expect(agencyServiceLandingMode("www.immturismo.com.br","www.bagagemnamao.com.br")).toBeNull();
    expect(agencyServiceLandingMode("www.bagagemnamao.com.br","www.immturismo.com.br")).toBeNull();
    expect(agencyServiceLandingMode("www.immturismo.com.br","id-preview--abcdef-123.lovable.app")).toBe("preview");
    expect(agencyServiceLandingMode("www.immturismo.com.br","agentedesonhoproject.lovable.app")).toBeNull();
    expect(agencyServiceLandingMode("www.immturismo.com.br","www.immturismo.com.br")).toBe("live");
    expect(agencyServiceLandingMode("www.immturismo.com.br","immturismo.com.br")).toBe("live");
    expect(agencyServiceLandingMode("www.shoppingviagens.com.br","www.immturismo.com.br")).toBeNull();
    expect(agencyServiceLandingMode("www.immturismo.com.br","id-preview--abcdef.lovable.app.invalid")).toBeNull();
    expect(agencyServiceLandingMode("shoppingviagens.com.br","www.shoppingviagens.com.br")).toBe("live");
    expect(agencyServiceLandingMode("www.shoppingviagens.com.br","shoppingviagens.com.br")).toBe("live");
    expect(agencyServiceLandingMode("www.shoppingviagens.com.br","id-preview--abcdef.lovable.app")).toBe("preview");
    expect(agencyServiceLandingMode("www.shoppingviagens.com.br","agentedesonhoproject.lovable.app")).toBeNull();
    expect(agencyServiceLandingMode("www.immturismo.com.br","www.shoppingviagens.com.br")).toBeNull();
    expect(agencyServiceLandingMode("www.shoppingviagens.com.br","www.shoppingviagens.com.br.invalid")).toBeNull();
  });
  it("rejects non-chronological same-location rentals", () => {
    const form = {...rentalDefaults,pickup:"REC",pickupDate:"2099-10-02",pickupTime:"13:00",dropoffDate:"2099-10-02",dropoffTime:"11:00"};
    expect(validateRentalStep(1,form,"2099-10-01")).toMatch(/devolução.*depois/);
  });
  it("preserves values across steps and does not submit from review", () => {
    const transport=vi.fn();
    render(<CarRentalContent preview submit={transport}/>);
    expect(screen.getAllByRole("img")).toHaveLength(13);
    expect(screen.getByRole("img", { name: /Viajante colocando malas/ })).toHaveAttribute("src", "/car-rental-media/capa-locacao.webp");
    fillJourney();
    expect(screen.queryByLabelText("País de retirada")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"Voltar"}));
    expect(screen.getByLabelText("Cidade ou aeroporto de devolução")).toHaveValue("Roma, Itália");
    expect(screen.getByLabelText("Países do trajeto")).toHaveValue("França e Itália");
    continueForm();
    fillContact();
    fireEvent.click(screen.getByRole("button",{name:"Simular envio"}));
    expect(screen.getByText("Simulação concluída")).toBeVisible();
    expect(transport).not.toHaveBeenCalled();
  });
  it("holds data after error and only shows success after explicit CRM receipt", async () => {
    const transport=vi.fn().mockResolvedValueOnce({error:true}).mockResolvedValueOnce({success:true});
    render(<CarRentalContent preview={false} submit={transport}/>);
    fillJourney();fillContact();
    fireEvent.click(screen.getByRole("button",{name:"Solicitar cotação"}));
    await waitFor(()=>expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível confirmar"));
    expect(screen.getByLabelText("Nome")).toHaveValue("Teste Pessoa");
    fireEvent.click(screen.getByRole("button",{name:"Solicitar cotação"}));
    await waitFor(()=>expect(screen.getByText("Solicitação recebida")).toBeVisible());
    expect(transport).toHaveBeenCalledWith(expect.objectContaining({service_key:"carro", details:expect.objectContaining({devolucao_cidade:"Roma, Itália",travessia_fronteiras:"França e Itália"})}));
  });
});
