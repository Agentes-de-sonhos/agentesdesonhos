export const TRIAL_SIGNUP_RECIPIENT = "fernando.nobre@agentesdesonhos.com.br";

export interface TrialSignupNotice {
  user_id: string;
  registered_at: string;
  full_name: string;
  email: string;
  phone: string;
  agency_name: string;
  city: string;
  state: string;
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] ?? char));

export function buildTrialSignupEmail(row: TrialSignupNotice) {
  const registered = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium",
  }).format(new Date(row.registered_at));
  const phone = row.phone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
  const text = `Olá!\n\nUm novo cadastro com 30 dias grátis foi concluído no Agentes de Sonhos.\n\nData e horário do cadastro: ${registered} (horário de Brasília)\nNome completo: ${row.full_name}\nE-mail: ${row.email}\nCelular: ${phone}\nAgência: ${row.agency_name}\nCidade: ${row.city}\nEstado: ${row.state}`;
  return {
    from: "Agentes de Sonhos <fernando.nobre@agentesdesonhos.com.br>",
    to: [TRIAL_SIGNUP_RECIPIENT],
    subject: `Novo cadastro · 30 dias grátis · ${row.agency_name.replace(/[\r\n]/g, " ").slice(0, 100)}`,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;color:#111;line-height:1.6"><p>${escapeHtml(text).replace(/\n/g, "<br>")}</p></div>`,
  };
}

// Only the service-role queue worker calls this. Recipients cannot be supplied by callers.
export async function drainTrialSignupEmails(client: any, resendKey: string, limit = 10, send = fetch) {
  const { data: rows, error } = await client.rpc("claim_trial_signup_emails", { p_limit: limit });
  if (error) throw new Error("Falha ao consultar avisos de cadastro.");
  let sent = 0;
  let failed = 0;
  for (const row of (rows ?? []) as TrialSignupNotice[]) {
    let providerId: string | null = null;
    let safeError: string | null = null;
    try {
      if (!resendKey) throw new Error("Credencial ausente");
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json", Authorization: `Bearer ${resendKey}`,
          "Idempotency-Key": `trial-signup/${row.user_id}`,
        },
        body: JSON.stringify(buildTrialSignupEmail(row)),
        signal: AbortSignal.timeout(15_000),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok && typeof body?.id === "string" && body.id) providerId = body.id;
      else safeError = `Provedor de e-mail retornou ${response.status}.`;
    } catch {
      safeError = resendKey ? "Falha temporária no envio." : "Credencial de e-mail não configurada.";
    }
    const { error: completeError } = await client.rpc("complete_trial_signup_email", {
      p_user_id: row.user_id, p_provider_id: providerId, p_error: safeError,
    });
    if (completeError) throw new Error("Falha ao registrar envio do aviso de cadastro.");
    if (providerId) sent++; else failed++;
  }
  return { claimed: rows?.length ?? 0, sent, failed };
}