import { describe, expect, it } from "vitest";
import {
  agendaWindow,
  agendaEventOrder,
  birthdayDate,
  birthdayEvents,
  documentExpiryEvents,
  isProjectedAgendaEvent,
  tripEvents,
} from "@/lib/agendaProjection";

const w2027 = agendaWindow(2027);

describe("itens calculados da agenda", () => {
  it("o período de um ano cobre a virada: dezembro anterior e o início do ano seguinte", () => {
    expect(agendaWindow(2026)).toEqual({ start: "2025-12-01", end: "2027-03-31" });
  });

  it("aniversário do cadastro aparece em todos os anos, não só no próximo", () => {
    const client = { id: "c1", name: "Marina Prado", birthday_day: 14, birthday_month: 8, birthday_year: 1990 };
    const in2027 = birthdayEvents([client], w2027);
    expect(in2027.map((e) => e.event_date)).toEqual(["2027-08-14"]);
    expect(in2027[0]).toMatchObject({ id: "birthday_c1_2027", event_type: "aniversario", client_id: "c1", description: "Completa 37 anos." });
    expect(birthdayEvents([client], agendaWindow(2031))[0].event_date).toBe("2031-08-14");
  });

  it("aniversário já gravado na agenda para o mesmo cliente e ano não aparece duas vezes", () => {
    const client = { id: "c1", name: "Marina Prado", birthday_day: 14, birthday_month: 8 };
    expect(birthdayEvents([client], w2027, [{ client_id: "c1", event_date: "2027-08-14" }])).toEqual([]);
    expect(birthdayEvents([client], w2027, [{ client_id: "c1", event_date: "2026-08-14" }])).toHaveLength(1);
    expect(birthdayEvents([client], w2027, [{ client_id: "outro", event_date: "2027-08-14" }])).toHaveLength(1);
  });

  it("cliente sem dia ou mês não gera aniversário e 29/02 cai em 28/02 fora de ano bissexto", () => {
    expect(birthdayEvents([{ id: "c2", name: "Sem data", birthday_day: null, birthday_month: 5 }], w2027)).toEqual([]);
    expect(birthdayDate(29, 2, 2027)).toBe("2027-02-28");
    expect(birthdayDate(29, 2, 2028)).toBe("2028-02-29");
    expect(birthdayDate(10, 13, 2027)).toBeNull();
  });

  it("viagem aparece apenas no embarque, inclusive atravessando a virada do ano", () => {
    const events = tripEvents(
      [{ id: "t1", client_name: "Família Souza", destination: "Lisboa", start_date: "2026-12-29", end_date: "2027-01-02" }],
      w2027,
    );
    expect(events.map((e) => e.event_date)).toEqual(["2026-12-29"]);
    expect(events[0]).toMatchObject({ id: "trip_t1", isContinuation: false });
    expect(events[0].description).toBe("Viagem: Lisboa (29/12/2026 a 02/01/2027)");
  });

  it("viagem sem volta ocupa um dia e embarque fora do período não aparece", () => {
    expect(tripEvents([{ id: "t2", client_name: "Ana", destination: "Paris", start_date: "2027-05-10", end_date: null }], w2027)).toHaveLength(1);
    const ongoing = tripEvents(
      [{ id: "t3", client_name: "Ana", destination: "Volta ao mundo", start_date: "2026-11-20", end_date: "2026-12-02" }],
      w2027,
    );
    expect(ongoing).toEqual([]);
  });

  it("viagem longa gera um único evento e compromissos com horário aparecem antes", () => {
    const trips = tripEvents([{ id: "long", client_name: "Cliente", destination: "Gold Coast", start_date: "2026-12-14", end_date: "2027-02-08" }], agendaWindow(2026));
    expect(trips).toHaveLength(1);
    expect(trips[0].description).toBe("Viagem: Gold Coast (14/12/2026 a 08/02/2027)");
    const early = { ...trips[0], id: "early", event_type: "lembrete", event_time: "11:00:00" };
    const late = { ...early, id: "late", event_time: "14:00:00" };
    expect([trips[0], late, early].sort(agendaEventOrder).map(e => e.id)).toEqual(["early", "late", "trip_long"]);
  });

  it("passaporte mostra os avisos de 8, 6 e 3 meses e também o dia do vencimento", () => {
    const doc = {
      id: "passport-9", kind: "passaporte" as const, documentLabel: "Passaporte", data_vencimento: "2027-10-20",
      travelerName: "Pedro Lima", clientId: "c9", clientName: "Juliana Lima",
    };
    const events = documentExpiryEvents([doc], w2027);
    expect(events.map((e) => e.event_date)).toEqual(["2027-02-22", "2027-04-23", "2027-07-22", "2027-10-20"]);
    expect(events[3]).toMatchObject({ id: "docexp_passport-9_vencimento", event_type: "vencimento_documento", client_id: "c9" });
    expect(events[3].title).toContain("Passaporte de Pedro Lima");
  });

  it("vencimento em outro ano não aparece no ano consultado, mas o aviso antecipado sim", () => {
    const doc = {
      id: "visa-1", kind: "visto" as const, documentLabel: "Visto Americano", data_vencimento: "2028-06-10",
      travelerName: "Pedro Lima", clientId: null, clientName: "Juliana Lima",
    };
    expect(documentExpiryEvents([doc], w2027).map((e) => e.event_date)).toEqual(["2027-12-13", "2028-03-12"]);
    expect(documentExpiryEvents([doc], agendaWindow(2026))).toEqual([]);
  });

  it("itens calculados abrem só para leitura; compromissos gravados continuam editáveis", () => {
    expect(isProjectedAgendaEvent("trip_abc")).toBe(true);
    expect(isProjectedAgendaEvent("birthday_c1_2027")).toBe(true);
    expect(isProjectedAgendaEvent("docexp_passport-9_vencimento")).toBe(true);
    expect(isProjectedAgendaEvent("followup_1")).toBe(false);
    expect(isProjectedAgendaEvent("3edd0173-a6e1-44de-a2d4-7bc7d799ca17")).toBe(false);
  });
});
