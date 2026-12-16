import { describe, expect, it } from "vitest";
import { draftToBriefing, itineraryAiMissing, validateItineraryDraft } from "@/lib/itineraryAi";
import { briefingToFormData, validateBriefingStep } from "@/lib/itineraryBriefing";

const base = {
  origin: "São Paulo", start_date: "2027-10-04", end_date: "2027-10-16", adults: 2, children_ages: [8],
  stages: [
    { city: "Florença", nights: 6, transport: "a_definir", lodging: "sugestoes", hotel: "", why: "Base plana e central." },
    { city: "Roma", nights: 6, transport: "trem", lodging: "definido", hotel: "Hotel Exemplo", why: "Fecha a viagem perto do aeroporto." },
  ],
  must_include: "Degustação de vinhos para o avô; gelato e parques para a neta.", avoid: "Escadarias e longas caminhadas.",
  essential_request: "Não trocar de hotel toda noite", commitments: [{ description: "Jantar reservado", date: "2027-10-10", time: "20:00" }],
  pace: "tranquilo", investment: "conforto", interests: ["gastronomia", "parques"], other_interest: "vinhos",
  occasion: "Viagem de avós com a neta", accessibility: "Avó com dor no joelho", breaks: "Pausa após o almoço", notes: "Preferem trem.",
  arrival: { mode: "periodo", time: "", period: "manha", place: "Florença" }, departure: { mode: "a_definir", time: "", period: "", place: "" },
  outline: [{ title: "Toscana sem pressa", detail: "Florença com bate-volta a Siena." }], insights: ["Outubro é vindima."], questions: [],
};
const client = { id: "client-1", name: "Cliente Teste" };

describe("Prévia do roteiro por conversa", () => {
  it("fica pronta para gerar apenas com cliente, cidade, datas, adultos e noites fechando o período", () => {
    const draft = validateItineraryDraft(base);
    expect(itineraryAiMissing(draft, client.id)).toEqual([]);
    expect(itineraryAiMissing(draft, null)).toEqual(["Selecione o cliente do roteiro."]);
    expect(itineraryAiMissing(validateItineraryDraft({}), client.id)).toEqual([
      "Falta definir ao menos uma cidade.", "Faltam as datas de ida e volta.", "Informe quantos adultos viajam.",
    ]);
  });

  it("aponta noites sobrando ou faltando entre as cidades", () => {
    const short = validateItineraryDraft({ ...base, stages: [{ ...base.stages[0], nights: 5 }, base.stages[1]] });
    expect(itineraryAiMissing(short, client.id)).toEqual(["Falta distribuir 1 noite entre as cidades."]);
    const long = validateItineraryDraft({ ...base, stages: [{ ...base.stages[0], nights: 8 }, base.stages[1]] });
    expect(itineraryAiMissing(long, client.id)).toEqual(["Há 2 noites a mais que o período."]);
  });

  it("recusa data inexistente e volta antes da ida", () => {
    expect(validateItineraryDraft({ ...base, start_date: "2027-02-30" }).start_date).toBe("");
    const inverted = validateItineraryDraft({ ...base, start_date: "2027-10-16", end_date: "2027-10-04" });
    expect(itineraryAiMissing(inverted, client.id)).toEqual(["A volta precisa ser depois da ida."]);
  });

  it("não libera o que o gerador recusaria: mais de 30 dias ou mais de 50 viajantes", () => {
    const one = [base.stages[0]];
    expect(itineraryAiMissing(validateItineraryDraft({ ...base, stages: one, end_date: "2027-11-02" }), client.id)).toEqual([]);
    expect(itineraryAiMissing(validateItineraryDraft({ ...base, stages: one, end_date: "2027-11-03" }), client.id))
      .toEqual(["O roteiro aceita viagens de até 30 dias. Divida a viagem em dois roteiros."]);
    expect(itineraryAiMissing(validateItineraryDraft({ ...base, adults: 49 }), client.id)).toEqual([]);
    expect(itineraryAiMissing(validateItineraryDraft({ ...base, adults: 50 }), client.id)).toEqual(["O roteiro aceita até 50 viajantes."]);
  });

  it("dá todas as noites do período a uma única cidade-base", () => {
    const draft = validateItineraryDraft({ ...base, stages: [{ ...base.stages[0], nights: 2 }] });
    expect(draft.stages[0].nights).toBe(12);
    expect(itineraryAiMissing(draft, client.id)).toEqual([]);
  });

  it("não mantém hotel, horário ou opção que não foram informados", () => {
    const draft = validateItineraryDraft({
      ...base, pace: "frenético", interests: ["gastronomia", "inventado", "gastronomia"],
      stages: [{ ...base.stages[0], lodging: "definido", hotel: "" }, { ...base.stages[1], lodging: "sugestoes", hotel: "Hotel Exemplo", transport: "foguete" }],
      arrival: { mode: "horario", time: "25:00", period: "", place: "" }, children_ages: [8, 40, "x"],
    });
    expect(draft.pace).toBe("equilibrado");
    expect(draft.interests).toEqual(["gastronomia"]);
    expect(draft.stages[0]).toMatchObject({ lodging: "a_definir", hotel: "" });
    expect(draft.stages[1]).toMatchObject({ lodging: "sugestoes", hotel: "", transport: "a_definir" });
    expect(draft.arrival).toEqual({ mode: "a_definir", time: "", period: "", place: "" });
    expect(draft.children_ages).toEqual([8, null, null]);
  });

  it("entrega ao gerador o briefing da conversa, com rota, pedidos e a linha combinada", () => {
    const briefing = draftToBriefing(validateItineraryDraft(base), client);
    expect(validateBriefingStep(briefing, 0)).toEqual({});
    expect(validateBriefingStep(briefing, 2)).toEqual({});
    expect(briefing.stages).toEqual([
      { city: "Florença", nights: 6, transportFromPrevious: "a_definir", lodging: { mode: "sugestoes" } },
      { city: "Roma", nights: 6, transportFromPrevious: "trem", lodging: { mode: "definido", hotel: "Hotel Exemplo" } },
    ]);
    expect(briefing).toMatchObject({
      client, pace: "tranquilo", avoid: "Escadarias e longas caminhadas.", essentialRequest: "Não trocar de hotel toda noite",
      children: [{ age: 8 }], arrival: { mode: "periodo", period: "manha", place: "Florença" }, departure: { mode: "a_definir" },
      commitments: [{ description: "Jantar reservado", date: "2027-10-10", time: "20:00" }],
    });
    expect(briefing.details.notes).toBe("Preferem trem.\nLinha combinada com o agente: Toscana sem pressa: Florença com bate-volta a Siena.");
    const form = briefingToFormData(briefing);
    expect(form).toMatchObject({ clientId: "client-1", destination: "Florença", travelersCount: 3, adultsCount: 2, childrenCount: 1, travelPace: "leve" });
  });

  it("mantém as observações dentro do limite aceito pelo gerador", () => {
    const outline = Array.from({ length: 20 }, (_, i) => ({ title: `Bloco ${i}`, detail: "x".repeat(400) }));
    expect(draftToBriefing(validateItineraryDraft({ ...base, outline }), client).details.notes!.length).toBe(1000);
  });
});
