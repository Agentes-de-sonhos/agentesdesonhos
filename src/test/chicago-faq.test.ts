import {describe,expect,it} from "vitest";
import {chicago} from "@/lib/broadway/chicagoPilot";
describe("Chicago official FAQ in Brazilian Portuguese",()=>{
  it("covers all fourteen topics from the New York production FAQ",()=>{
    expect(chicago.faq).toHaveLength(14);
    expect(new Set(chicago.faq.map(([q])=>q)).size).toBe(14);
    expect(chicago.faq.find(([q])=>q.includes("antecedência"))?.[1]).toMatch(/45 minutos.*15 minutos/);
    expect(chicago.faq.find(([q])=>q.includes("elevador"))?.[1]).toMatch(/^Não/);
    expect(chicago.faq.find(([q])=>q.includes("degraus"))?.[1]).toMatch(/34 degraus.*26 degraus/);
  });
});
