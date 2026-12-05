import { describe, expect, it } from "vitest";
import { bagagemGuidingContactHref } from "@/lib/bagagem/guidingContact";
import content from "@/lib/bagagem/guiamento-remoto-disney.json";

describe("Guiamento da Bagagem na Mão", () => {
  it("consulta o contato oficial da Márcia, não o grupo de oportunidades", () => {
    expect(bagagemGuidingContactHref()).toBe("https://wa.me/5521988559515");
  });
  it("preserva a diária de R$ 1.200 para até cinco pessoas", () => {
    const numbers = content.pagina.investimento.preco_principal.match(/\d[\d.]*/g)?.map(value => Number(value.replace(/\./g, "")));
    expect(numbers).toEqual([1200, 5]);
  });
  it("preserva adicional de R$ 50 apenas além das primeiras cinco pessoas, até oito", () => {
    const numbers = content.pagina.investimento.adicionais.match(/\d+/g)?.map(Number);
    expect(numbers).toEqual([6, 8, 50]);
  });
  it("preserva sinal de R$ 200 por data e saldo 15 dias antes", () => {
    const numbers = content.pagina.investimento.reserva.match(/\d+/g)?.map(Number);
    expect(numbers).toEqual([200, 15]);
  });
});