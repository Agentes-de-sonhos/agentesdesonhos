import { describe, expect, it, vi } from "vitest";
import { detailedAgencyWhatsapp, opportunityDeepLink, resolveAgencyHosts, type AgencyRequestRow } from "../../supabase/functions/product-landing-lead-emails/agencyRequests";

const base: AgencyRequestRow = {
  notification_id: "notice", channel: "whatsapp_agency", recipient: "+5511900000000",
  request_id: "req", protocol: "TESTE", agency_name: "IMM", opportunity_id: "op-demo",
  lead_name: "Cliente Exemplo", lead_phone: "(55) 99999-0000", lead_email: "cliente@example.test",
  service_label: "Hospedagem", destination: "Orlando", summary: "Dados privados", notes: "Documento privado",
  details: { check_in: "2027-02-01", check_out: "2027-02-08", adultos: "2", criancas: "1", documento: "01234567890" },
  created_at: "2026-12-01",
};

describe("aviso WhatsApp das solicitações do site", () => {
  it("inclui contato clicável, serviço, datas e viajantes sem jogar dados privados no aviso", () => {
    const fields = detailedAgencyWhatsapp(base, "www.immturismo.com.br");
    expect(fields["2"]).toBe("Cliente Exemplo");
    expect(fields["3"]).toBe("+5555999990000 (https://wa.me/5555999990000)");
    expect(fields["4"]).toBe("Hospedagem");
    expect(fields["5"]).toBe("Destino: Orlando · Datas: 01/02/2027 a 08/02/2027 · Viajantes: 2 adulto(s), 1 criança(s)");
    expect(fields["6"]).toBe("https://www.immturismo.com.br/gestao/crm/funil?opportunity=op-demo");
    expect(JSON.stringify(fields)).not.toMatch(/@|privado|01234567890/i);
  });
  it("funciona sem telefone e adapta o resumo à locação e a mais de um serviço", () => {
    const fields = detailedAgencyWhatsapp({ ...base, lead_phone: null, service_label: "Locação de carro",
      details: { retirada_data: "2027-04-01", devolucao_data: "2027-04-07", devolucao_cidade: "Miami", passageiros: "4", servicos: "Transfer" } });
    expect(fields["3"]).not.toContain("wa.me");
    expect(fields["4"]).toBe("Locação de carro · Transfer");
    expect(fields["5"]).toContain("Datas: 01/04/2027 a 07/04/2027 · Viajantes: 4 · Devolução: Miami");
  });
  it("mantém o identificador no funil central quando não há gestão validada", () => {
    expect(opportunityDeepLink("exemplo&teste", "vitrine.tur.br")).toBe("https://app.agentesdesonhos.com.br/gestao-clientes/funil?opportunity=exemplo%26teste");
  });
  it("só escolhe domínio ativo da mesma agência e não adivinha quando há múltiplos sites", async () => {
    const requests = [
      { id: "a", hostname: "immturismo.com.br", agency_user_id: "imm" },
      { id: "b", hostname: "vitrine.tur.br", agency_user_id: "imm" },
      { id: "c", hostname: "www.immturismo.com.br", agency_user_id: "outra" },
      { id: "d", hostname: "vitrine.tur.br", agency_user_id: "sem" },
    ];
    const domains = [
      { hostname: "www.immturismo.com.br", user_id: "imm", is_active: true, admin_portal_enabled: true },
      { hostname: "www.sitea.com.br", user_id: "outra", is_active: true, admin_portal_enabled: true },
      { hostname: "www.siteb.com.br", user_id: "outra", is_active: true, admin_portal_enabled: true },
      { hostname: "www.sitesemportal.com.br", user_id: "sem", is_active: true, admin_portal_enabled: false },
    ];
    const select = vi.fn().mockReturnValueOnce({ in: async () => ({ data: requests }) })
      .mockReturnValueOnce({ in: () => ({ eq: () => ({ eq: async () => ({ data: domains }) }) }) });
    expect(await resolveAgencyHosts({ from: () => ({ select }) }, requests.map(r => r.id)))
      .toEqual(new Map([["a", "www.immturismo.com.br"], ["b", "www.immturismo.com.br"]]));
  });
});
