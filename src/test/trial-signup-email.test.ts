import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildTrialSignupEmail, drainTrialSignupEmails } from "../../supabase/functions/_shared/trialSignupEmail";

const notice = {
  user_id: "trial-agent", registered_at: "2026-12-09T22:47:00Z",
  full_name: "Maria de Souza", email: "maria@example.com", phone: "11987654321",
  agency_name: "Viagens Teste", city: "São Paulo", state: "SP",
};

describe("aviso de novo cadastro de 30 dias grátis", () => {
  // jsdom has no AbortSignal.timeout; Deno's email worker does.
  beforeEach(() => vi.stubGlobal("AbortSignal", { timeout: () => new AbortController().signal }));
  afterEach(() => vi.unstubAllGlobals());

  it("envia para Fernando com todos os dados solicitados e horário de Brasília", () => {
    const email = buildTrialSignupEmail(notice);
    expect(email.to).toEqual(["fernando.nobre@agentesdesonhos.com.br"]);
    for (const value of ["Maria de Souza", "maria@example.com", "(11) 98765-4321", "Viagens Teste", "São Paulo", "SP", "09/12/2026", "19:47:00", "horário de Brasília", "30 dias grátis"]) {
      expect(email.text).toContain(value);
    }
    expect(email.text).not.toContain("22:47:00");
  });

  it("escapa dados pessoais no HTML e remove quebras no assunto", () => {
    const email = buildTrialSignupEmail({ ...notice, full_name: "<script>alert(1)</script>", agency_name: "Viagens\r\nTeste" });
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).not.toContain("<script>");
    expect(email.subject).not.toMatch(/[\r\n]/);
  });

  it("não envia nada quando não há novo cadastro concluído na fila", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [], error: null });
    const send = vi.fn();
    expect(await drainTrialSignupEmails({ rpc }, "test-key", 10, send)).toEqual({ claimed: 0, sent: 0, failed: 0 });
    expect(send).not.toHaveBeenCalled();
  });

  it("registra envio aceito e usa chave estável para não duplicar nas tentativas", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: [notice] }).mockResolvedValueOnce({ error: null });
    const send = vi.fn().mockResolvedValue(new Response('{"id":"email-1"}', { status: 200 }));
    expect(await drainTrialSignupEmails({ rpc }, "test-key", 10, send)).toEqual({ claimed: 1, sent: 1, failed: 0 });
    expect(send.mock.calls[0][1].headers["Idempotency-Key"]).toBe("trial-signup/trial-agent");
    expect(JSON.parse(send.mock.calls[0][1].body).to).toEqual(["fernando.nobre@agentesdesonhos.com.br"]);
    expect(rpc).toHaveBeenLastCalledWith("complete_trial_signup_email", { p_user_id: notice.user_id, p_provider_id: "email-1", p_error: null });
  });

  it.each([429, 500])("mantém falha para nova tentativa quando o provedor responde %s", async (status) => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: [notice] }).mockResolvedValueOnce({ error: null });
    const send = vi.fn().mockResolvedValue(new Response('{}', { status }));
    expect(await drainTrialSignupEmails({ rpc }, "test-key", 10, send)).toEqual({ claimed: 1, sent: 0, failed: 1 });
    expect(rpc).toHaveBeenLastCalledWith("complete_trial_signup_email", { p_user_id: notice.user_id, p_provider_id: null, p_error: `Provedor de e-mail retornou ${status}.` });
  });

  it("registra falhas de rede sem expor dados pessoais ou credenciais", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: [notice] }).mockResolvedValueOnce({ error: null });
    const send = vi.fn().mockRejectedValue(new Error("private data"));
    await drainTrialSignupEmails({ rpc }, "test-key", 10, send);
    expect(rpc).toHaveBeenLastCalledWith("complete_trial_signup_email", { p_user_id: notice.user_id, p_provider_id: null, p_error: "Falha temporária no envio." });
  });
});