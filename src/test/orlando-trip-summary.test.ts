/**
 * Ingressos de Orlando na cesta "Minha Viagem": uma seleção grande cabe em um
 * único item, e o resumo não carrega frases automáticas nem contadores zerados.
 */
import { describe, expect, it } from "vitest";
import { orlandoTripNotes, orlandoTripSummary } from "@/components/orlando/orlandoTripSummary";
import { buildTripCartPayload, tripItemFromRequest } from "@/lib/tripCart";

const experiences = [
  "Magic Kingdom", "Universal Studios Florida", "LEGOLAND Florida Resort", "Kennedy Space Center Visitor Complex",
  "Universal Volcano Bay", "The Orlando Eye", "Madame Tussauds Orlando", "Drawn to Life — Cirque du Soleil", "Orlando Magic — NBA",
];
const base = { periodText: "Ainda não definido", paxText: "2 adultos e 2 crianças (5, 9 anos)", experiences };

describe("resumo de ingressos de Orlando na cesta", () => {
  it("aceita nove experiências em um único item, sem cortar nenhuma", () => {
    const item = tripItemFromRequest({
      service_key: "ingressos", service_label: "Ingressos", destination: "Orlando, Flórida",
      summary: orlandoTripSummary({ ...base, disneyDays: 1, universalDays: 2 }),
      notes: orlandoTripNotes({ notes: "", expressInterest: false, participants: null }),
    });
    expect(item).not.toBeNull();
    const line = buildTripCartPayload([item!]).details.item_1;
    for (const name of experiences) expect(line).toContain(name);
    expect(line).toContain("Disney: 1 dia · Universal: 2 dias");
  });

  it("omite contadores zerados e o padrão de participantes", () => {
    const summary = orlandoTripSummary({ ...base, disneyDays: 0, universalDays: 0 });
    expect(summary).not.toMatch(/Disney|Universal:|dia\(s\)/);
    expect(orlandoTripSummary({ ...base, disneyDays: 3, universalDays: 0 })).toMatch(/\| Disney: 3 dias$/);
    expect(orlandoTripNotes({ notes: "", expressInterest: false, participants: null })).toBe("");
  });

  it("mantém a divisão de participantes e as observações quando informadas", () => {
    expect(orlandoTripNotes({ notes: " Aniversário ", expressInterest: true, participants: "Magic Kingdom: Adulto 1" }))
      .toBe("Aniversário | Quer orientação sobre Universal Express. | Participantes: Magic Kingdom: Adulto 1");
  });
});
