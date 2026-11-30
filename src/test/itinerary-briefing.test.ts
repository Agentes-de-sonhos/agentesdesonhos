import { describe, expect, it } from "vitest";
import { briefingToFormData, emptyBriefing, nightsBalance, nightsBalanceMessage, openLogisticsNotes, validateBriefingStep } from "@/lib/itineraryBriefing";

const base = () => ({ ...emptyBriefing(), startDate: "2027-03-10", endDate: "2027-03-15" });

describe("briefing do novo assistente de roteiros", () => {
  it("aponta noites faltando entre etapas e exige escolha do agente", () => {
    const b = { ...base(), stages: [
      { city: "Nova York", nights: 3, transportFromPrevious: "a_definir" as const, lodging: { mode: "definido" as const, hotel: "Hotel X" } },
      { city: "Boston", nights: 1, transportFromPrevious: "trem" as const, lodging: { mode: "a_definir" as const } },
    ] };
    expect(nightsBalance(b)).toBe(1);
    expect(nightsBalanceMessage(1)).toBe("Falta distribuir 1 noite");
    expect(validateBriefingStep(b, 0).nights).toBe("Falta distribuir 1 noite");
  });

  it("gera com cliente, voo e hotel em aberto numa única cidade", () => {
    const b = { ...base(), stages: [{ city: "Paris", nights: 0, transportFromPrevious: "a_definir" as const, lodging: { mode: "a_definir" as const } }] };
    expect(validateBriefingStep(b, 0)).toEqual({});
    expect(validateBriefingStep(b, 2)).toEqual({});
    const fd = briefingToFormData(b);
    expect(fd.destination).toBe("Paris");
    expect(fd.clientId).toBeUndefined();
    expect(fd.arrivalInfo).toBeUndefined();
    expect(fd.briefing).toBe(b);
    expect(openLogisticsNotes(b)).toContain("Como o horário de chegada está em aberto, o primeiro dia ficará flexível.");
  });

  it("criança de cinco anos vira família com criança pequena e ritmo tranquilo vira leve", () => {
    const b = { ...base(), children: [{ age: 5 }], pace: "tranquilo" as const, stages: [{ city: "Orlando", nights: 0, transportFromPrevious: "a_definir" as const, lodging: { mode: "a_definir" as const } }] };
    const fd = briefingToFormData(b);
    expect(fd.tripType).toBe("familia_crianca_pequena");
    expect(fd.travelPace).toBe("leve");
    expect(fd.travelersCount).toBe(3);
  });

  it("segunda cidade segue como etapa extra com noites próprias", () => {
    const b = { ...base(), stages: [
      { city: "Lisboa", nights: 3, transportFromPrevious: "a_definir" as const, lodging: { mode: "definido" as const, hotel: "H" } },
      { city: "Porto", nights: 2, transportFromPrevious: "trem" as const, lodging: { mode: "a_definir" as const } },
    ] };
    const fd = briefingToFormData(b);
    expect(fd.extraDestinations).toEqual([{ city: "Porto", kind: "extensao", nights: 2, transportFromPrevious: "trem" }]);
  });
});
