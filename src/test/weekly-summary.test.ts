import { describe, it, expect, vi, afterEach } from "vitest";
import {
  birthdayWindowMonths,
  documentsExpiringSoon,
  upcomingBirthdays,
  weekStartIso,
} from "@/lib/weeklySummary";
import { documentStatus, reminderDates } from "@/lib/documentExpiry";
import { eventTimeRangeError, formatEventTimeRange } from "@/lib/agendaTime";

afterEach(() => vi.useRealTimers());

const client = (id: string, d: number | null, m: number | null, y: number | null = null) => ({
  id, name: id, phone: null, birthday_day: d, birthday_month: m, birthday_year: y,
});

describe("resumo semanal", () => {
  it("abre uma vez por semana: segunda e quarta caem na mesma semana, a segunda seguinte não", () => {
    expect(weekStartIso(new Date(2026, 11, 7, 9))).toBe("2026-12-07"); // segunda
    expect(weekStartIso(new Date(2026, 11, 9, 9))).toBe("2026-12-07"); // quarta
    expect(weekStartIso(new Date(2026, 11, 13, 23))).toBe("2026-12-07"); // domingo
    expect(weekStartIso(new Date(2026, 11, 14, 0))).toBe("2026-12-14");
  });

  it("lista só aniversariantes dos próximos 7 dias, inclusive na virada do ano", () => {
    const now = new Date(2026, 11, 28, 10);
    const list = upcomingBirthdays(
      [client("hoje", 28, 12, 1990), client("limite", 4, 1), client("fora", 5, 1), client("ontem", 27, 12), client("sem", null, null)],
      now,
    );
    expect(list.map((b) => b.id)).toEqual(["hoje", "limite"]);
    expect(list[0].turning).toBe(36);
    expect(list[1].daysAway).toBe(7);
    expect(birthdayWindowMonths(now).sort((a, b) => a - b)).toEqual([1, 12]);
  });

  it("lista só documentos que vencem de hoje até 15 dias", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00"));
    const docs = ["2025-12-31", "2026-01-01", "2026-01-16", "2026-01-17"].map((data_vencimento) => ({ data_vencimento }));
    expect(documentsExpiringSoon(docs).map((d) => d.data_vencimento)).toEqual(["2026-01-01", "2026-01-16"]);
  });
});

describe("passaporte com 8 meses", () => {
  it("entra no radar até 240 dias; visto continua na faixa de 6 meses", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00"));
    expect(documentStatus("2026-08-20", "passaporte")?.key).toBe("preventivo"); // 231 dias
    expect(documentStatus("2026-08-20", "visto")?.key).toBe("em_dia");
    expect(documentStatus("2026-09-15", "passaporte")?.key).toBe("em_dia"); // 257 dias
  });

  it("projeta aviso na agenda 8 meses antes só para passaporte", () => {
    expect(reminderDates("2026-12-31", "passaporte").map((d) => d.label)).toEqual(["8 meses", "6 meses", "3 meses"]);
    expect(reminderDates("2026-12-31", "passaporte")[0].date).toBe("2026-05-05");
    expect(reminderDates("2026-12-31", "visto").map((d) => d.label)).toEqual(["6 meses", "3 meses"]);
  });
});

describe("horário de início e término do evento", () => {
  it("exige início e término posterior", () => {
    expect(eventTimeRangeError("09:00", "10:30")).toBeNull();
    expect(eventTimeRangeError("09:00", "")).toBeNull();
    expect(eventTimeRangeError("", "10:00")).not.toBeNull();
    expect(eventTimeRangeError("09:00", "09:00")).not.toBeNull();
    expect(eventTimeRangeError("09:00:00", "08:30")).not.toBeNull();
  });

  it("exibe o intervalo", () => {
    expect(formatEventTimeRange("09:00:00", "10:30:00")).toBe("09:00–10:30");
    expect(formatEventTimeRange("09:00:00", null)).toBe("09:00");
  });
});
