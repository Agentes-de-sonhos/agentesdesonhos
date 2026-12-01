// Worker da fila de notificações das solicitações do site white label.
// Compartilha a mesma passada de cron do worker de landings: um e-mail por
// destinatário, sem CC/BCC, e idempotência garantida pela fila no banco
// (UNIQUE (request_id, channel) + status por linha). Uma falha aqui nunca cria
// uma segunda oportunidade: a solicitação e o CRM já estão gravados.
import { escapeHtml, formatInTz, toE164Br } from "./template.ts";
import {
  sendWhatsappTemplate,
  templateVariables,
  whatsappConfigFromEnv,
} from "../_shared/whatsapp-request-notify.ts";

const APP_BASE = "https://app.agentesdesonhos.com.br";
const TZ = "America/Sao_Paulo";

export interface AgencyRequestRow {
  notification_id: string;
  channel: "email_client" | "email_agency" | "whatsapp_agency";
  recipient: string | null;
  request_id: string;
  protocol: string;
  agency_name: string;
  opportunity_id: string | null;
  lead_name: string;
  lead_phone: string | null;
  lead_email: string | null;
  service_label: string | null;
  destination: string | null;
  summary: string | null;
  notes: string | null;
  details: Record<string, string> | null;
  created_at: string;
}

/**
 * Link direto para a oportunidade no CRM (a autorização é validada na tela).
 * Com `agencyHost` (domínio real da agência, ativo e com portal de gestão),
 * aponta para o CRM do próprio site; caso contrário, usa o app principal.
 */
export function opportunityDeepLink(opportunityId: string | null, agencyHost?: string | null): string {
  const host = normalizeAgencyHost(agencyHost);
  if (host) {
    const base = `https://${host}/gestao/crm/funil`;
    return opportunityId ? `${base}?opportunity=${encodeURIComponent(opportunityId)}` : base;
  }
  const base = `${APP_BASE}/gestao-clientes/funil`;
  return opportunityId ? `${base}?opportunity=${encodeURIComponent(opportunityId)}` : base;
}

/** Só domínios públicos reais; prévias/testes técnicos caem no app principal. */
export function normalizeAgencyHost(raw?: string | null): string | null {
  const host = (raw || "").trim().toLowerCase().replace(/:\d+$/, "");
  if (!host || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return null;
  if (/(\.local|\.lovable\.app|\.lovableproject\.com|localhost)$/.test(host)) return null;
  if (/(^|\.)agentesdesonhos\.com\.br$/.test(host)) return null;
  if (/^(www\.)?(vitrine|seuorcamento|seuroteiro|carteiradigital)\.tur\.br$/.test(host)) return null;
  return host;
}

/**
 * Resolve, por solicitação, o domínio da agência para o link do CRM. Só vale
 * O domínio de origem é preferido quando validado para a mesma agência.
 * Sem origem válida, usa um domínio próprio inequívoco do mesmo titular.
 * Somente domínios ativos com portal habilitado; erro ou ambiguidade → fallback.
 */
// deno-lint-ignore no-explicit-any
export async function resolveAgencyHosts(supabase: any, requestIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (requestIds.length === 0) return out;
  try {
    const { data: reqs, error: requestError } = await supabase
      .from("agency_site_requests")
      .select("id, hostname, agency_user_id")
      .in("id", requestIds);
    if (requestError) return out;
    const requests = ((reqs ?? []) as Array<{ id: string; hostname: string | null; agency_user_id: string | null }>)
      .filter((r) => r.agency_user_id);
    const owners = [...new Set(requests.map((r) => r.agency_user_id))];
    if (!owners.length) return out;
    const { data: domains, error: domainError } = await supabase
      .from("agency_public_domains")
      .select("hostname, user_id, is_active, admin_portal_enabled")
      .in("user_id", owners)
      .eq("is_active", true)
      .eq("admin_portal_enabled", true);
    if (domainError) return out;
    const known = new Map<string, Set<string>>();
    for (const domain of ((domains ?? []) as Array<{ hostname: string; user_id: string; is_active: boolean; admin_portal_enabled: boolean }>)) {
      const host = normalizeAgencyHost(domain.hostname);
      if (!host || !domain.is_active || !domain.admin_portal_enabled) continue;
      if (!known.has(domain.user_id)) known.set(domain.user_id, new Set());
      known.get(domain.user_id)?.add(host);
    }
    for (const request of requests) {
      const hosts = known.get(request.agency_user_id!);
      if (!hosts?.size) continue;
      const origin = normalizeAgencyHost(request.hostname);
      const root = (host: string) => host.replace(/^www\./, "");
      const candidates = origin && [...hosts].some((host) => root(host) === root(origin))
        ? [...hosts].filter((host) => root(host) === root(origin))
        : new Set([...hosts].map(root)).size === 1 ? [...hosts] : [];
      const chosen = (origin && candidates.includes(origin) ? origin : undefined)
        ?? candidates.find((host) => host.startsWith("www.")) ?? candidates[0];
      if (chosen) out.set(request.id, chosen);
    }
  } catch {
    console.error("[agency-request-emails] host-resolve-error");
  }
  return out;
}

// WhatsApp template variables must be single-line. Explicit fields only;
// never forward arbitrary notes, documents or contact details from the payload.
function safeWhatsAppValue(raw: string | null | undefined, size: number): string {
  return (typeof raw === "string" ? raw : "").replace(/[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, " ")
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "")
    .replace(/\S+@\S+/g, "")
    .replace(/\b(?:\d{7,}|\d{3}\.\d{3}\.\d{3}-\d{2}|(?:\d{2}\s+)?\d{4,5}-\d{4})\b/g, "")
    .replace(/[*_~`]/g, "").replace(/ +/g, " ").trim().slice(0, size).trim();
}

function customerWhatsapp(raw: string | null): string {
  const digits = (raw || "").replace(/\D/g, "");
  const normalized = /^\s*\+/.test(raw || "") || digits.length > 11 ? digits : `55${digits}`;
  return digits && /^[1-9]\d{9,14}$/.test(normalized)
    ? `+${normalized} (https://wa.me/${normalized})` : "Não informado; consulte o contato no CRM";
}

export function detailedAgencyWhatsapp(row: AgencyRequestRow, host?: string): Record<string, string> {
  const details = row.details ?? {};
  const pick = (...keys: string[]) => keys.map((k) => safeWhatsAppValue(details[k], 75)).find(Boolean);
  const date = (value?: string) => value?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
  const ends = [
    date(pick("check_in", "data_inicio", "data_ida", "ida", "inicio", "retirada_data", "data_retirada", "data_embarque", "data", "data_prevista")),
    date(pick("check_out", "data_fim", "data_volta", "volta", "fim", "devolucao_data", "data_devolucao", "data_desembarque")),
  ].filter(Boolean);
  const adults = pick("adultos");
  const kids = pick("criancas");
  const travelers = adults || kids ? [adults && `${adults} adulto(s)`, kids && `${kids} criança(s)`].filter(Boolean).join(", ")
    : pick("viajantes", "passageiros", "total_viajantes", "quantidade_pessoas", "pessoas");
  const destination = safeWhatsAppValue(row.destination, 120) || pick("destino", "destinos", "hotel", "atracao", "retirada_local");
  const subject = pick("hotel", "navio", "roteiro", "atracao", "categoria_veiculo");
  const delivery = pick("devolucao_cidade", "devolucao_local");
  const origin = pick("origem");
  const services = safeWhatsAppValue(row.service_label, 100);
  const extraServices = pick("servicos_desejados", "servicos", "servico");
  const summary = [
    origin && origin !== destination && `Origem: ${origin}`,
    destination && `Destino: ${destination}`,
    ends.length && `Datas: ${[...new Set(ends)].join(" a ")}`,
    travelers && `Viajantes: ${travelers}`,
    subject && subject !== destination && `Opção: ${subject}`,
    delivery && `Devolução: ${delivery}`,
  ].filter(Boolean).join(" · ").slice(0, 300);
  return {
    "1": safeWhatsAppValue(row.agency_name, 75) || "Sua agência",
    "2": safeWhatsAppValue(row.lead_name, 75) || "Cliente do site",
    "3": customerWhatsapp(row.lead_phone),
    "4": [...new Set([services, extraServices].filter(Boolean))].join(" · ").slice(0, 140) || "Solicitação do site",
    "5": summary || "Veja os detalhes no CRM",
    "6": opportunityDeepLink(row.opportunity_id, host),
  };
}

function detailRows(details: Record<string, string> | null): Array<[string, string]> {
  if (!details) return [];
  return Object.entries(details)
    .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
    .slice(0, 40)
    .map(([k, v]) => [k.replace(/_/g, " "), v]);
}

function table(rows: Array<[string, string | null]>): string {
  return rows
    .filter(([, v]) => !!v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#64748b;font-size:13px;">${escapeHtml(k)}</td>` +
        `<td style="padding:6px 0;color:#0f172a;font-size:14px;font-weight:600;">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
}

function shell(title: string, agencyName: string, when: string, inner: string): string {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:24px;">
  <p style="margin:0 0 4px;color:#4b2a6e;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;">${escapeHtml(agencyName)}</p>
  <h1 style="margin:0 0 8px;font-size:20px;color:#0f172a;">${escapeHtml(title)}</h1>
  <p style="margin:0 0 20px;color:#64748b;font-size:13px;">${escapeHtml(when)}</p>
  ${inner}
</div></body></html>`;
}

/** E-mail de confirmação para o cliente: protocolo, agência, data e resumo fiel. */
export function renderClientEmail(row: AgencyRequestRow): { subject: string; html: string; text: string } {
  const when = formatInTz(row.created_at, TZ);
  const subject = `Recebemos sua solicitação — protocolo ${row.protocol}`;
  const rows: Array<[string, string | null]> = [
    ["Protocolo", row.protocol],
    ["Agência", row.agency_name],
    ["Data e hora", when],
    ["Serviço", row.service_label],
    ["Destino", row.destination],
    ...detailRows(row.details),
    ["Observações", row.notes],
  ];
  const html = shell(
    "Recebemos a sua solicitação",
    row.agency_name,
    `Protocolo ${row.protocol} • ${when}`,
    `<p style="margin:0 0 20px;color:#0f172a;font-size:14px;line-height:1.6;">Olá, ${escapeHtml(row.lead_name)}. Um consultor da ${escapeHtml(row.agency_name)} vai retornar para alinhar todos os detalhes. Este é o resumo do que recebemos:</p>
  ${row.summary ? `<p style="margin:0 0 20px;padding:12px 14px;background:#f3eff7;border-radius:10px;color:#4b2a6e;font-size:14px;line-height:1.5;">${escapeHtml(row.summary)}</p>` : ""}
  <table style="width:100%;border-collapse:collapse;">${table(rows)}</table>`,
  );
  const text = [
    "Recebemos a sua solicitação",
    ...rows.filter(([, v]) => !!v).map(([k, v]) => `${k}: ${v}`),
    row.summary ?? "",
  ]
    .filter(Boolean)
    .join("\n");
  return { subject, html, text };
}

/** E-mail para a agência: contato, serviços, datas, preferências e link do CRM. */
export function renderAgencyEmail(row: AgencyRequestRow): { subject: string; html: string; text: string } {
  const when = formatInTz(row.created_at, TZ);
  const link = opportunityDeepLink(row.opportunity_id);
  const wa = toE164Br(row.lead_phone);
  const subject = `Nova solicitação pelo site: ${row.lead_name}${row.destination ? ` — ${row.destination}` : ""}`;
  const rows: Array<[string, string | null]> = [
    ["Protocolo", row.protocol],
    ["Nome", row.lead_name],
    ["WhatsApp", row.lead_phone],
    ["E-mail", row.lead_email],
    ["Serviço", row.service_label],
    ["Destino", row.destination],
    ...detailRows(row.details),
    ["Observações", row.notes],
    ["Recebido em", when],
  ];
  const html = shell(
    "Nova solicitação recebida pelo site",
    row.agency_name,
    `Protocolo ${row.protocol} • ${when}`,
    `${row.summary ? `<p style="margin:0 0 20px;padding:12px 14px;background:#f3eff7;border-radius:10px;color:#4b2a6e;font-size:14px;line-height:1.5;">${escapeHtml(row.summary)}</p>` : ""}
  <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">${table(rows)}</table>
  <p style="margin:0 0 12px;">
    <a href="${link}" style="display:inline-block;padding:11px 18px;background:#4b2a6e;color:#ffffff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">Abrir a oportunidade no CRM</a>
  </p>
  ${wa ? `<p style="margin:0;"><a href="https://wa.me/${wa}" style="color:#4b2a6e;font-size:13px;">Responder no WhatsApp</a></p>` : ""}`,
  );
  const text = [
    "NOVA SOLICITAÇÃO PELO SITE",
    ...rows.filter(([, v]) => !!v).map(([k, v]) => `${k}: ${v}`),
    link,
  ].join("\n");
  return { subject, html, text };
}

export function renderRequestEmail(row: AgencyRequestRow) {
  return row.channel === "email_client" ? renderClientEmail(row) : renderAgencyEmail(row);
}

export async function drainAgencyRequestQueue(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  resendKey: string,
  from: string,
  limit: number,
): Promise<{ claimed: number; sent: number; failed: number }> {
  const { data, error } = await supabase.rpc("claim_agency_request_notifications", { p_limit: limit });
  if (error) {
    console.error(`[agency-request-emails] claim-error err=${error.message}`);
    return { claimed: 0, sent: 0, failed: 0 };
  }

  const rows = (data ?? []) as AgencyRequestRow[];
  const agencyHosts = await resolveAgencyHosts(supabase, rows.filter((row) => row.channel === "whatsapp_agency").map((row) => row.request_id));
  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    // WhatsApp: envia o template aprovado (Utility) pela Twilio. Quando a
    // configuração estiver incompleta, a linha volta para pending/skipped.
    if (row.channel === "whatsapp_agency") {
      const config = whatsappConfigFromEnv((k) => Deno.env.get(k));
      const detailedSid = (Deno.env.get("WHATSAPP_REQUEST_DETAILS_TEMPLATE_SID") ?? "").trim();
      const host = agencyHosts.get(row.request_id);
      const detailed = /^HX[0-9a-f]{32}$/i.test(detailedSid);
      const outcome = await sendWhatsappTemplate(
        row.recipient,
        detailed ? detailedAgencyWhatsapp(row, host) : templateVariables(row.agency_name, opportunityDeepLink(row.opportunity_id, host)),
        detailed ? { ...config, contentSid: detailedSid } : config,
        (k) => Deno.env.get(k),
      );
      if (outcome.ok) {
        await supabase.rpc("complete_agency_request_notification", {
          p_notification_id: row.notification_id,
          p_status: "sent",
          p_provider_message_id: outcome.providerMessageId ?? null,
        });
        sent++;
      } else {
        await supabase.rpc("complete_agency_request_notification", {
          p_notification_id: row.notification_id,
          p_status: outcome.status === "failed" ? "pending" : "skipped",
          p_error: outcome.reason,
        });
        if (outcome.status === "failed") failed++;
      }
      continue;
    }
    if (!row.recipient) {
      await supabase.rpc("complete_agency_request_notification", {
        p_notification_id: row.notification_id,
        p_status: "skipped",
        p_error: "Canal sem destinatário.",
      });
      continue;
    }
    if (!resendKey) {
      await supabase.rpc("complete_agency_request_notification", {
        p_notification_id: row.notification_id,
        p_status: "failed",
        p_error: "Credencial de e-mail não configurada.",
      });
      failed++;
      continue;
    }
    try {
      const mail = renderRequestEmail(row);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
        body: JSON.stringify({ from, to: [row.recipient], subject: mail.subject, html: mail.html, text: mail.text }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Só status: o corpo da solicitação nunca entra em log.
        console.error(`[agency-request-emails] provider-error status=${res.status}`);
        await supabase.rpc("complete_agency_request_notification", {
          p_notification_id: row.notification_id,
          p_status: "pending",
          p_error: `Provedor de e-mail retornou ${res.status}.`,
        });
        failed++;
        continue;
      }
      await supabase.rpc("complete_agency_request_notification", {
        p_notification_id: row.notification_id,
        p_status: "sent",
        p_provider_message_id: payload?.id ?? null,
      });
      sent++;
    } catch {
      console.error(`[agency-request-emails] send-exception channel=${row.channel}`);
      await supabase.rpc("complete_agency_request_notification", {
        p_notification_id: row.notification_id,
        p_status: "pending",
        p_error: "Falha temporária no envio do e-mail.",
      });
      failed++;
    }
  }

  console.log(`[agency-request-emails] done claimed=${rows.length} sent=${sent} failed=${failed}`);
  return { claimed: rows.length, sent, failed };
}
