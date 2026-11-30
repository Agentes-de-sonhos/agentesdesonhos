export const SUPPORT_RECIPIENT = "fernando.nobre@agentesdesonhos.com.br";

export interface SupportNotice {
  ticket_id: string;
  subject: string;
  category: string;
  content: string;
  user_name: string | null;
  agency_name: string | null;
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] ?? char));

export function buildSupportTicketEmail(row: SupportNotice) {
  const url = "https://app.agentesdesonhos.com.br/admin?tab=tickets";
  const text = `Olá, Nina!\n\nUm novo chamado de suporte foi aberto na plataforma.\n\nUsuário: ${row.user_name || "Não informado"}\nAgência: ${row.agency_name || "Não informada"}\nCategoria: ${row.category}\nAssunto: ${row.subject}\nChamado: ${row.ticket_id}\n\n${row.content}\n\nVisualizar e responder: ${url}`;
  return {
    from: "Agentes de Sonhos <fernando.nobre@agentesdesonhos.com.br>",
    to: [SUPPORT_RECIPIENT],
    subject: `Novo chamado de suporte: ${row.subject.replace(/[\r\n]/g, " ").slice(0, 160)}`,
    text,
    html: `<p>${escapeHtml(text).replace(/\n/g, "<br>")}</p><p><a href="${url}">Visualizar e responder ao chamado</a></p>`,
  };
}

// Queue access is service-role-only; payloads never come from a public caller.
export async function drainSupportTicketEmails(client: any, resendKey: string, limit = 10, send = fetch) {
  const { data: rows, error } = await client.rpc("claim_support_ticket_emails", { p_limit: limit });
  if (error) throw new Error("Falha ao consultar avisos de suporte.");
  let sent = 0;
  let failed = 0;
  for (const row of (rows ?? []) as SupportNotice[]) {
    let providerId: string | null = null;
    let safeError: string | null = null;
    try {
      if (!resendKey) throw new Error("Credencial ausente");
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}`, "Idempotency-Key": `support-ticket/${row.ticket_id}` },
        body: JSON.stringify(buildSupportTicketEmail(row)),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok && typeof body?.id === "string" && body.id) providerId = body.id;
      else safeError = `Provedor de e-mail retornou ${response.status}.`;
    } catch {
      safeError = resendKey ? "Falha temporária no envio." : "Credencial de e-mail não configurada.";
    }
    const { error: completeError } = await client.rpc("complete_support_ticket_email", {
      p_ticket_id: row.ticket_id, p_provider_id: providerId, p_error: safeError,
    });
    if (completeError) throw new Error("Falha ao registrar envio de suporte.");
    if (providerId) sent++; else failed++;
  }
  return { claimed: rows?.length ?? 0, sent, failed };
}