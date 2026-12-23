import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildRequestDetailsText,
  sendWhatsappTemplate,
  whatsappRequestMessage,
  WHATSAPP_DETAILS_MAX,
} from "../../supabase/functions/_shared/whatsapp-request-notify";

const DETAILS_SID = "HX066188772341df878ba480dad112ff21";
const LINK = "https://app.agentesdesonhos.com.br/crm?opportunity=abc";

const hotel = {
  lead_name: "Maria Souza",
  lead_phone: "(11) 98888-7777",
  lead_email: "maria@exemplo.com",
  service_label: "Hospedagem",
  destination: "Iberostar Selection Praia do Forte · Mata de São João · Bahia",
  summary: "Serviços solicitados: Hospedagem",
  notes: "Quarto com vista\npara o mar",
  details: {
    adultos: "2",
    criancas: "1",
    idades_criancas: "6",
    check_in: "2026-12-22",
    check_out: "2026-12-29",
    hotel: "Iberostar Selection Praia do Forte",
    hotel_slug: "iberostar-praia-do-forte",
    tipo_hospedagem: "Resort",
    servicos_keys: "hospedagem",
  },
};

describe("aviso por WhatsApp com os dados da solicitação em um único campo", () => {
  it("reúne nome, telefone, e-mail, serviço, destino, período, viajantes e detalhes", () => {
    const text = buildRequestDetailsText(hotel);
    expect(text).toContain("*Cliente:* Maria Souza");
    expect(text).toContain("*WhatsApp:* +5511988887777");
    expect(text).toContain("*E-mail:* maria@exemplo.com");
    expect(text).toContain("*Serviço:* Hospedagem");
    expect(text).toContain("*Destino:* Iberostar Selection Praia do Forte · Mata de São João · Bahia");
    expect(text).toContain("*Período:* 22/12/2026 a 29/12/2026");
    expect(text).toContain("*Viajantes:* 2 adultos, 1 criança (6 anos)");
    expect(text).toContain("*Hotel:* Iberostar Selection Praia do Forte");
    expect(text).toContain("*Tipo hospedagem:* Resort");
    expect(text).toContain("*Observações:* Quarto com vista para o mar");
    expect(text).not.toContain("iberostar-praia-do-forte");
    expect(text).not.toContain("servicos keys");
  });

  it("fica em uma linha só, como o WhatsApp exige nas variáveis", () => {
    const text = buildRequestDetailsText({ ...hotel, notes: "linha 1\n\n\tlinha 2      fim" });
    expect(text).not.toMatch(/[\n\r\t]/);
    expect(text).not.toMatch(/ {2,}/);
  });

  it("lista os itens da cesta Minha Viagem na ordem, com datas e Brasil em português", () => {
    const text = buildRequestDetailsText({
      lead_name: "Fernando",
      lead_phone: "+5511999990000",
      lead_email: null,
      service_label: "Minha viagem (2 itens)",
      destination: "Salvador, Bahia, Brazil",
      summary: null,
      notes: null,
      details: {
        item_2: "Hospedagem: Check-in: 2027-01-12 | Check-out: 2027-01-19",
        item_1: "Passagem aérea — Aéreo: Origem: São Paulo, São Paulo, Brazil | Data de ida: 2027-01-12",
        origem_pagina: "Cesta Minha Viagem",
        total_itens: "2",
      },
    });
    expect(text).toContain("*Destino:* Salvador, Bahia, Brasil");
    expect(text.indexOf("*Item 1:* Passagem aérea")).toBeLessThan(text.indexOf("*Item 2:* Hospedagem"));
    expect(text).toContain("Data de ida: 12/01/2027");
    expect(text).not.toContain("Brazil");
    expect(text).not.toContain("E-mail");
    expect(text).not.toContain("Cesta Minha Viagem");
  });

  it("usa o resumo quando a solicitação não traz detalhes e não inventa campos", () => {
    const text = buildRequestDetailsText({
      lead_name: "Ana",
      lead_phone: null,
      lead_email: null,
      service_label: "Oferta do Site",
      destination: null,
      summary: "Oferta: Carnaval 2027 em Buenos Aires",
      notes: null,
      details: null,
    });
    expect(text).toBe("*Cliente:* Ana • *Serviço:* Oferta do Site • *Pedido:* Oferta: Carnaval 2027 em Buenos Aires");
  });

  it("respeita o limite do template em solicitações longas", () => {
    const text = buildRequestDetailsText({ ...hotel, notes: "x".repeat(3000) });
    expect(text.length).toBeLessThanOrEqual(WHATSAPP_DETAILS_MAX);
    expect(text.endsWith("… (completo no CRM)")).toBe(true);
    expect(text).toContain("*Cliente:* Maria Souza");
  });
});

describe("escolha do template do aviso", () => {
  const base = { contentSid: "HXantigo", from: "whatsapp:+551130000000" };

  it("sem o template de detalhes configurado, mantém o aviso anterior só com o link", () => {
    const msg = whatsappRequestMessage("Karibu", hotel, LINK, base);
    expect(msg.template).toBe("link");
    expect(msg.config.contentSid).toBe("HXantigo");
    expect(msg.variables).toEqual({ "1": "Karibu", "2": LINK });
  });

  it("com o template de detalhes, {{1}} é a agência, {{2}} os dados e {{3}} o link do CRM", () => {
    const msg = whatsappRequestMessage("Karibu", hotel, LINK, { ...base, detailsContentSid: DETAILS_SID });
    expect(msg.template).toBe("details");
    expect(msg.config.contentSid).toBe(DETAILS_SID);
    expect(Object.keys(msg.variables)).toEqual(["1", "2", "3"]);
    expect(msg.variables["1"]).toBe("Karibu");
    expect(msg.variables["2"]).toContain("*Cliente:* Maria Souza");
    expect(msg.variables["3"]).toBe(LINK);
  });

  it("ignora um identificador de template fora do padrão", () => {
    expect(whatsappRequestMessage("Karibu", hotel, LINK, { ...base, detailsContentSid: "abc" }).template).toBe("link");
  });
});

describe("envio pela Twilio (simulado, nenhuma mensagem real)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("manda o template de detalhes com as três variáveis para o WhatsApp da agência", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ sid: "SM123" }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const msg = whatsappRequestMessage("Karibu", hotel, LINK, {
      contentSid: "HXantigo",
      from: "+551130000000",
      detailsContentSid: DETAILS_SID,
    });
    const env = (k: string) => ({ LOVABLE_API_KEY: "test-key", TWILIO_API_KEY: "test-conn" })[k];
    const outcome = await sendWhatsappTemplate("+5511977776666", msg.variables, msg.config, env);

    expect(outcome).toMatchObject({ ok: true, status: "sent", providerMessageId: "SM123" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://connector-gateway.lovable.dev/twilio/Messages.json");
    const body = init.body as URLSearchParams;
    expect(body.get("To")).toBe("whatsapp:+5511977776666");
    expect(body.get("From")).toBe("whatsapp:+551130000000");
    expect(body.get("ContentSid")).toBe(DETAILS_SID);
    expect(body.get("Body")).toBeNull();
    expect(JSON.parse(body.get("ContentVariables") as string)).toEqual(msg.variables);
  });

  it("não chama a Twilio quando a agência não tem WhatsApp válido", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await sendWhatsappTemplate("11977776666", { "1": "a" }, { contentSid: DETAILS_SID, from: "+551130000000" }, () => "x");
    expect(outcome.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
