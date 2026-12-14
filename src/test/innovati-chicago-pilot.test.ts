import { describe, expect, it } from "vitest";
import { CHICAGO_PILOT_PATH, CHICAGO_LEGACY_PATH, chicagoBookingMonths, chicagoRequest, isChicagoInnovatiHost } from "@/lib/broadway/chicagoRequest";
const date = new Date("2026-12-14T16:00:00Z");
const fields = () => { const f = new FormData(); for (const [key, value] of Object.entries({name:"Pessoa Fictícia", email:"test@example.invalid", month:"2027-01", date:"2027-01-15",tickets:"2",sector:"Orquestra",flex:"Só nessa data",consent:"on"})) f.set(key, value); return f; };
describe("Innovati Chicago pilot",()=>{
  it("keeps the verified public path and legacy alias",()=>{
    expect(CHICAGO_PILOT_PATH).toBe("/shows/broadway/chicago");
    expect(CHICAGO_LEGACY_PATH).toBe("/broadway/chicago");
  });
  it("allows only the two real Innovati hosts",()=>{
    expect(["innovati.tur.br","www.innovati.tur.br"].every(isChicagoInnovatiHost)).toBe(true);
    expect(["briefing-24-v1.preview.local","imm.tur.br","innovati.tur.br.example.org","localhost"].some(isChicagoInnovatiHost)).toBe(false);
  });
  it("maps the fictitious request to the existing tickets category without client agency id",()=>{
    const p=chicagoRequest(fields(), date);
    expect(p).toMatchObject({service_key:"ingressos",preferred_channel:"email",consent:true,details:{show_slug:"chicago",ingressos:"2",setor:"Orquestra"}});
    expect(p).not.toHaveProperty("agency_id");
  });
  it("accepts a desired month without inventing a day",()=>{
    const f=fields(); f.delete("date"); f.set("flex","Somente nesse mês");
    const p=chicagoRequest(f,date);
    expect(p?.details).toMatchObject({mes_desejado:"2027-01"});
    expect(p?.details).not.toHaveProperty("data_desejada");
    expect(p?.summary).toContain("janeiro de 2027");
  });
  it("lists the current month plus the next twelve using Brasília time",()=>{
    const m=chicagoBookingMonths(date);
    expect(m).toHaveLength(13);
    expect(m[0].key).toBe("2026-12");
    expect(m[m.length - 1]?.key).toBe("2027-12");
    expect(chicagoBookingMonths(new Date("2027-01-01T01:00:00Z"))[0].key).toBe("2026-12");
  });
  it("accepts exact-date mode without a separate month field",()=>{
    const f=fields(); f.delete("month"); f.set("date","2027-12-31");
    expect(chicagoRequest(f,date)?.details).toMatchObject({mes_desejado:"2027-12",data_desejada:"2027-12-31"});
    f.set("date","2028-01-01"); expect(chicagoRequest(f,date)).toBeNull();
  });
  it("rejects a month outside the quotation window",()=>{
    const f=fields(); f.delete("date"); f.set("flex","Somente nesse mês");
    for(const month of ["2026-11","2028-01"]){ f.set("month",month); expect(chicagoRequest(f,date)).toBeNull(); }
  });
  it("rejects a day outside the month even if it is in the future",()=>{
    const f=fields(); f.set("date","2027-02-01");
    expect(chicagoRequest(f,date)).toBeNull();
  });
  it("rejects consent, date and count failures",()=>{
    for (const [key,value] of [["consent",""],["date","2026-12-13"],["date","2027-02-30"],["tickets","2.5"],["website","bot"],["email",""]]) {
      const f=fields(); f.set(key,value); expect(chicagoRequest(f,date)).toBeNull();
    }
  });
});
