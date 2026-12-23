import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { allowedAgencyHostKeys, opportunityDeepLink, renderAgencyEmail } from "./agencyRequests.ts";

Deno.test("link usa o domínio próprio da agência", () => {
  assertEquals(
    opportunityDeepLink("abc", "www.dricaviagens.com.br"),
    "https://www.dricaviagens.com.br/gestao/crm/funil?opportunity=abc",
  );
});

Deno.test("sem domínio validado, usa o app principal", () => {
  assertEquals(opportunityDeepLink("abc", null), "https://app.agentesdesonhos.com.br/crm?opportunity=abc");
});

Deno.test("prévias técnicas nunca viram link de agência", () => {
  assertEquals(
    opportunityDeepLink("abc", "drica-presentation.preview.local"),
    "https://app.agentesdesonhos.com.br/crm?opportunity=abc",
  );
});

const ROW = {
  notification_id: "n1", channel: "email_agency" as const, recipient: "a@b.com", request_id: "r1",
  protocol: "ABC12345", agency_name: "Karibu", opportunity_id: "abc", lead_name: "Maria",
  lead_phone: null, lead_email: null, service_label: "Pacotes", destination: null, summary: null,
  notes: null, details: null, created_at: "2026-12-23T12:00:00Z",
};

Deno.test("e-mail da agência leva o link da gestão no domínio dela", () => {
  const mail = renderAgencyEmail(ROW, "kaributurismo.com.br");
  const link = "https://kaributurismo.com.br/gestao/crm/funil?opportunity=abc";
  assertEquals(mail.html.includes(link), true);
  assertEquals(mail.text.includes(link), true);
  assertEquals(mail.html.includes("app.agentesdesonhos.com.br"), false);
});

Deno.test("domínio de outra agência, inativo ou sem gestão não é liberado", () => {
  const ok = allowedAgencyHostKeys([
    { hostname: "kaributurismo.com.br", user_id: "u1", is_active: true, admin_portal_enabled: true },
    { hostname: "brasil.paraisoviagens.com", user_id: "u2", is_active: true, admin_portal_enabled: false },
    { hostname: "antigo.com.br", user_id: "u3", is_active: false, admin_portal_enabled: true },
  ]);
  assertEquals(ok.has("kaributurismo.com.br|u1"), true);
  assertEquals(ok.has("kaributurismo.com.br|u2"), false);
  assertEquals(ok.has("brasil.paraisoviagens.com|u2"), false);
  assertEquals(ok.has("antigo.com.br|u3"), false);
});
