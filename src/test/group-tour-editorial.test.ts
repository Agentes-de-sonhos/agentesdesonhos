import { describe, expect, it } from "vitest";
import { ELAS_PRICE_FX, groupDayPresentation, groupFlights, groupInvestment } from "@/lib/circuits/groupTourEditorial";
import { ELAS_VIAJAM_2027 } from "@/lib/circuits/elasViajam2027";
import { CIRCUITS } from "@/lib/circuits";
import { TOURISM_FX_MARKUP } from "@/lib/circuits/presentation";

const line = (amount: number) => ({ amount, installments: 15, label: "Terrestre", note: "" });
describe("Elas Viajam investment rules", () => {
  it.each([[1719, 25785], [759, 11385], [1373, 20595], [2279, 34185], [442, 6630], [2465, 36975], [379, 5685], [2647, 39705], [714, 10710]])("sums the original 15 installments of %s without a discount", (amount, total) => {
    expect(groupInvestment(line(amount), ELAS_PRICE_FX).baseTotal).toBe(total);
  });
  it("derives dollars with the 01 December base rate of 5.72", () => {
    expect(ELAS_PRICE_FX.baseDate).toBe("2026-12-01");
    expect(groupInvestment(line(2279), ELAS_PRICE_FX).usdTotal).toBeCloseTo(5976.398601398601, 10);
  });
  it("applies exactly 3.5 percent once to the available daily rate", () => {
    const value = groupInvestment(line(2279), ELAS_PRICE_FX, 6);
    expect(value.effectiveRate).toBeCloseTo(6.21, 10);
    expect(value.total).toBe(37113.44);
    expect(value.installment).toBe(2474.23);
  });
  it("revalues both land and air when the rate changes", () => {
    expect(groupInvestment(line(442), ELAS_PRICE_FX, 6).total).toBe(7197.95);
    expect(groupInvestment(line(442), ELAS_PRICE_FX, 5.72).total).toBe(6862.05);
  });
  it.each([undefined, 0, NaN, -2])("never fabricates a BRL conversion for invalid rate %s", rate => {
    expect(groupInvestment(line(2279), ELAS_PRICE_FX, rate).total).toBeUndefined();
  });
  it("keeps legacy circuits and their 4 percent markup untouched", () => {
    expect(CIRCUITS.every(c => c.priceFx === undefined)).toBe(true);
    expect(TOURISM_FX_MARKUP).toBe(0.04);
  });
});

describe("operator-backed group day and flight facts", () => {
  const egypt = ELAS_VIAJAM_2027[2];
  it("extracts all three explicitly included meals on Egypt day eight", () => {
    expect(groupDayPresentation(egypt.itinerary[7]).meals).toEqual(["Café da manhã incluído", "Almoço incluído", "Jantar incluído"]);
  });
  it("does not turn free lunch and dinner in Thailand into included meals", () => {
    expect(groupDayPresentation(ELAS_VIAJAM_2027[0].itinerary[9]).meals).toEqual(["Café da manhã incluído"]);
  });
  it("does not add meals on air-only Egypt departure day", () => {
    expect(groupDayPresentation(egypt.itinerary[0]).meals).toEqual([]);
  });
  it("preserves every supplied flight number and time", () => {
    expect(groupFlights(egypt.groupContent?.flightsText ?? "")).toEqual([
      { date: "29 Março", code: "QR786", origin: "São Paulo", departure: "10:40", destination: "Doha", arrival: "06:30" },
      { date: "30 Março", code: "QR1303", origin: "Doha", departure: "08:30", destination: "Cairo", arrival: "11:05" },
      { date: "11 Abril", code: "QR1302", origin: "Cairo", departure: "18:50", destination: "Doha", arrival: "22:25" },
      { date: "12 Abril", code: "QR779", origin: "Doha", departure: "01:25", destination: "São Paulo", arrival: "10:35" },
    ]);
  });
  it("does not invent scheduled flights for Singapore and Bali", () => {
    expect(groupFlights(ELAS_VIAJAM_2027[4].groupContent?.flightsText ?? "")).toEqual([]);
  });
});