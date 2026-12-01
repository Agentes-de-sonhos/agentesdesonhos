import { describe, expect, it } from "vitest";
import { initialInsuranceQuote, insurancePayload, insuranceValidation } from "./insuranceModel";

const quote = { ...initialInsuranceQuote, destination: "França", start: "2027-03-01", end: "2027-03-14", ages: "34, 9", name: "Pessoa Teste", phone: "(11) 90000-0000", consent: true };
const today = "2027-02-01";
describe("cotação de seguro viagem", () => {
  it("valida as datas em ordem, sem aceitar uma partida já ocorrida", () => {
    expect(insuranceValidation(quote, 1, today)).toBeNull();
    expect(insuranceValidation({ ...quote, end: "2027-02-28" }, 1, today)).toBeTruthy();
    expect(insuranceValidation(quote, 1, "2027-03-02")).toBeTruthy();
  });
  it("pede a modalidade só em viagens esportivas e valida idades", () => {
    expect(insuranceValidation(quote, 2, today)).toBeNull();
    expect(insuranceValidation({ ...quote, ages: "130" }, 2, today)).toBeTruthy();
    expect(insuranceValidation({ ...quote, purpose: "Esportes" }, 2, today)).toBeTruthy();
    const sports = { ...quote, purpose: "Esportes", sport: "Esqui" };
    expect(insuranceValidation(sports, 2, today)).toBeNull();
    expect(insurancePayload(sports).details.atividade).toBe("Esqui");
    expect(insurancePayload(quote).details).not.toHaveProperty("atividade");
  });
  it("exige consentimento e usa o serviço existente da agência", () => {
    expect(insuranceValidation({ ...quote, consent: false }, 3, today)).toBeTruthy();
    expect(insuranceValidation(quote, 3, today)).toBeNull();
    expect(insurancePayload(quote)).toMatchObject({service_key:"seguro", destination:"França", consent:true});
  });
});
