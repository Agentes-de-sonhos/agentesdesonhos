import { describe, expect, it, vi } from "vitest";
import { buildSupportTicketEmail, drainSupportTicketEmails } from "../../supabase/functions/_shared/supportTicketEmail";

const notice = { ticket_id: "aabbccdd", subject: "Ajuda", category: "geral", content: "Solicitação de teste", user_name: "Agente", agency_name: "Agência" };

describe("Support ticket notification rules", () => {
  it("sends only to Fernando's configured inbox", () => {
    expect(buildSupportTicketEmail(notice).to).toEqual(["fernando.nobre@agentesdesonhos.com.br"]);
  });
  it("does not mark a rejected provider send as successful", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: [notice] }).mockResolvedValueOnce({ error: null });
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 429 }));
    const result = await drainSupportTicketEmails({ rpc }, "test-key", 10, send);
    expect(result).toEqual({ claimed: 1, sent: 0, failed: 1 });
    expect(rpc).toHaveBeenLastCalledWith("complete_support_ticket_email", { p_ticket_id: "aabbccdd", p_provider_id: null, p_error: "Provedor de e-mail retornou 429." });
  });
  it("uses a stable per-ticket key to prevent duplicate email on retries", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: [notice] }).mockResolvedValueOnce({ error: null });
    const send = vi.fn().mockResolvedValue(new Response('{"id":"sent-1"}', { status: 200 }));
    await drainSupportTicketEmails({ rpc }, "test-key", 10, send);
    const options = send.mock.calls[0]?.[1];
    expect(options?.headers["Idempotency-Key"]).toBe("support-ticket/aabbccdd");
    expect(rpc).toHaveBeenLastCalledWith("complete_support_ticket_email", { p_ticket_id: "aabbccdd", p_provider_id: "sent-1", p_error: null });
  });
});