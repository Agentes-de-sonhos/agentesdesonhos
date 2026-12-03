import { describe, expect, it } from "vitest";
import { futureFlightRows, flightSearchMonths, parseImmLocalCatalog, flightSpotlightWindow, immSpotlightExamples, pickFlightSpotlight, isImmFlightHomePreview, IMM_FLIGHT_HOME_PREVIEW_HOST } from "./immFlightSpotlight";
const dates = new Date("2026-12-04T02:00:00Z");
describe("IMM home flight preview", () => {
  it("includes December, January and February in São Paulo and respects year rollover", () => {
    const w = flightSpotlightWindow(dates);
    expect(w.today).toBe("2026-12-03");
    expect(w.months.map(m => m.key)).toEqual(["2026-12","2027-01","2027-02"]);
    expect(w.limit).toBe("2027-03-01");
    expect(flightSpotlightWindow(new Date("2027-01-01T01:00:00Z")).today).toBe("2026-12-31");
  });
  it("chooses at most six relevant rows, two per month if possible, omitting stale and distant departures", () => {
    const sample = immSpotlightExamples(dates);
    const rows = sample.concat(
      { ...sample[0], id:"old", out:"2026-12-02" },
      { ...sample[0], id:"future", out:"2027-03-01" },
    );
    for(const market of ["nacional", "internacional"] as const){
      const picked = pickFlightSpotlight(rows, market, dates);
      expect(picked).toHaveLength(6);
      expect(picked.map(row => row.out.slice(0,7))).toEqual(["2026-12","2026-12","2027-01","2027-01","2027-02","2027-02"]);
      expect(picked.every(row => row.market === market && row.id.startsWith("exemplo-"))).toBe(true);
    }
    const last = new Date("2027-02-28T20:00:00Z");
    expect(pickFlightSpotlight(immSpotlightExamples(last), "nacional", last)).toHaveLength(6);
  });
  it("only turns on the sample section for the intended IMM technical fixture", () => {
    const lovable = "id-preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9.lovable.app";
    expect(isImmFlightHomePreview(lovable, IMM_FLIGHT_HOME_PREVIEW_HOST, true)).toBe(true);
    expect(isImmFlightHomePreview(lovable, "www.immturismo.com.br", false)).toBe(true);
    expect(isImmFlightHomePreview(lovable, "immturismo.com.br", false)).toBe(true);
    expect(isImmFlightHomePreview(lovable, "shoppingviagens.com.br", false)).toBe(false);
    const query = "?__agency_host=www.immturismo.com.br";
    expect(isImmFlightHomePreview("runner.lovableproject.com", "www.immturismo.com.br", false, query)).toBe(true);
    expect(isImmFlightHomePreview("runner.lovableproject-dev.com", "www.immturismo.com.br", false, query)).toBe(true);
    expect(isImmFlightHomePreview("runner.lovableproject.com", "www.immturismo.com.br", false)).toBe(false);
    expect(isImmFlightHomePreview("agentedesonhoproject.lovable.app", "www.immturismo.com.br", false, query)).toBe(false);
    expect(isImmFlightHomePreview("www.immturismo.com.br", "www.immturismo.com.br", false, query, true)).toBe(false);
    expect(isImmFlightHomePreview("immturismo.com.br", "immturismo.com.br", false)).toBe(false);
    expect(isImmFlightHomePreview("agentedesonhoproject.lovable.app", "immturismo.com.br", false)).toBe(false);
    expect(isImmFlightHomePreview(lovable, IMM_FLIGHT_HOME_PREVIEW_HOST, false)).toBe(false);
    for (const host of ["immturismo.com.br","shoppingviagens.com.br","agentedesonhoproject.lovable.app"]) {
      expect(isImmFlightHomePreview(host, IMM_FLIGHT_HOME_PREVIEW_HOST, true)).toBe(false);
    }
  });
});

it("allows full search beyond the three-month home gallery", () => {
  const examples = immSpotlightExamples(dates);
  const future = {...examples[0],sample:undefined,id:"later",out:"2027-04-03",back:"2027-04-09"};
  const past = {...future,id:"past",out:"2026-11-02"};
  const rows = [...examples,past,future];
  expect(pickFlightSpotlight(rows,"nacional",dates).some(r=>r.id==="later")).toBe(false);
  expect(flightSearchMonths(futureFlightRows(rows,"nacional",dates)).map(r=>r.key)).toContain("2027-04");
  expect(futureFlightRows(rows,"nacional",dates).some(r=>r.id==="past")).toBe(false);
});
it("projects verified local fields without exposing extra supplier columns or sold-out rows", () => {
  const br={id:1,o:"GRU",d:"FOR",market:"BRL",currency:"BRL",out:"2027-01-17",back:"2027-01-24",total:950};
  const us={...br,id:2,d:"BCN",market:"USD",currency:"USD",total:1190,booking:"not exposed"};
  const [real, converted] = parseImmLocalCatalog([br,us,{...br,id:3,seats:0}],5.6065);
  expect(real).toMatchObject({origin:"Guarulhos",destination:"Fortaleza",priceBrl:950});
  expect(converted.priceBrl).toBe(6905.25);
  expect(converted).not.toHaveProperty("booking");
  expect(parseImmLocalCatalog([us])[0].priceBrl).toBeUndefined();
  expect(()=>parseImmLocalCatalog([{...br,o:"__proto__"}])).toThrow();
});
