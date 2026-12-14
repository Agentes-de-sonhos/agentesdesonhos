import {describe,expect,it} from "vitest";
import {chicago, chicagoBroadwayInboundFaq} from "@/lib/broadway/chicagoPilot";

describe("Chicago FAQ based on the supplied Broadway Inbound reference",()=>{
  it("preserves all 20 question topics in the reference order and groups",()=>{
    expect(chicago.faq).toHaveLength(20);
    expect(new Set(chicago.faq.map(([q])=>q)).size).toBe(20);
    expect(chicagoBroadwayInboundFaq.map(g=>[g.title,g.items.length])).toEqual([["Informações gerais",8],["Sobre o espetáculo",8],["Outras dúvidas",4]]);
  });
  it("uses the distributor's own distinct details",()=>{
    expect(chicago.faq.find(([q])=>q.includes("Quantos lugares"))?.[1]).toContain("1.125");
    expect(chicago.faq.find(([q])=>q.includes("Que horas"))?.[1]).toContain("30 minutos");
    expect(chicago.faq.find(([q])=>q.includes("antecedência"))?.[1]).toContain("três meses");
    expect(chicago.faq.find(([q])=>q.includes("bastidores"))?.[1]).toContain("oficinas separadas");
  });
});
