import { describe, expect, it } from "vitest";
import { ELAS_VIAJAM_2027 } from "@/lib/circuits/elasViajam2027";
import { CIRCUITS, findCircuit } from "@/lib/circuits";
import { circuitDepartureDate } from "@/lib/circuits/presentation";
import source from "@/lib/circuits/data/elas-viajam-2027.json";

describe("Elas Viajam 2027", () => {
  it("imports exactly five programs", () => {
    expect(ELAS_VIAJAM_2027.map(r => r.slug)).toEqual(["tailandia-2027", "mendoza-vendimia-2027", "egito-nilo-2027", "tunisia-2027", "singapura-bali-2027"]);
  });
  it.each(["omundoemcores.com.br", "www.omundoemcores.com.br", "bagagemnamao.com.br", "www.bagagemnamao.com.br"])("allows only approved agency %s", host => {
    for (const r of ELAS_VIAJAM_2027) expect(findCircuit(r.slug, host)?.slug).toBe(r.slug);
  });
  it.each(["immturismo.com.br", "paraisoviagens.com", "destinoscomaju.com.br", "unknown.example"])("rejects unapproved host %s", host => {
    for (const r of ELAS_VIAJAM_2027) expect(findCircuit(r.slug, host)).toBeUndefined();
  });
  it("keeps global circuit list unchanged", () => {
    expect(CIRCUITS).toHaveLength(4);
    expect(CIRCUITS.some(r => ELAS_VIAJAM_2027.some(g => g.slug === r.slug))).toBe(false);
  });
  it("preserves every supplied daily program without inventing missing days", () => {
    for (const [i,r] of ELAS_VIAJAM_2027.entries()) {
      expect(r.itinerary.map(d => d.description)).toEqual((source.roteiros[i].roteiroDiaADia ?? []).map(d => d.texto));
    }
    expect(ELAS_VIAJAM_2027.map(r => r.itinerary.length)).toEqual([12,6,15,11,0]);
    expect(ELAS_VIAJAM_2027[4].groupContent?.regions).toHaveLength(4);
    expect(ELAS_VIAJAM_2027[4].hotels).toEqual([]);
  });
  it("does not import prices or expired installment terms", () => {
    for (const r of ELAS_VIAJAM_2027) {
      expect(r.priceOnRequest).toBe(true);
      expect(r.brlInstallments).toBeUndefined();
    }
  });
  it("preserves the five departure dates", () => {
    expect(ELAS_VIAJAM_2027.map(r => circuitDepartureDate(r.departures[0].month, r.departures[0].days[0]))).toEqual(["2027-02-03","2027-03-02","2027-03-29","2027-04-21","2027-08-02"]);
  });
  it("uses all six supplied photos with attribution", () => {
    const photos = ELAS_VIAJAM_2027.flatMap(r => r.groupContent?.photos ?? []);
    expect(photos).toHaveLength(6);
    for (const p of photos) {
      expect(p.url).toMatch(/^\/__l5e\/assets-v1\//);
      expect(p.fonte).toMatch(/^https:\/\//);
      expect(p.linkLicenca).toMatch(/^https:\/\//);
    }
  });
  it("preserves source map segments and never infers overnight cities", () => {
    for (const [i,r] of ELAS_VIAJAM_2027.entries()) {
      expect(r.groupContent?.map.geojson).toEqual(source.roteiros[i].mapa.geojson);
      expect(r.itinerary.every(d => d.overnightCity === undefined)).toBe(true);
    }
  });
});