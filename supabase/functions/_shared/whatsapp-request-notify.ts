// Aviso por WhatsApp para a agência quando chega uma solicitação pelo site.
//
// PREPARADO E DESATIVADO: sem Content SID de template aprovado e sem
// configuração válida, nada é enviado — a função apenas informa o motivo. Nunca
// mandamos mensagem livre fora da janela de atendimento e nunca inventamos SID.
//
// Variáveis de ambiente necessárias para ativar:
//   WHATSAPP_REQUEST_TEMPLATE_SID  Content SID do template aprovado (HX...)
//   WHATSAPP_FROM                  número remetente aprovado (whatsapp:+55...)
//   WHATSAPP_REQUEST_DETAILS_TEMPLATE_SID  (opcional) Content SID do template
//       "nova_solicitacao_site_detalhes": {{1}} agência, {{2}} dados da
//       solicitação em um único campo, {{3}} link do CRM. Só deve ser definido
//       DEPOIS da aprovação no WhatsApp; enquanto não existir, o template
//       anterior ({{1}} agência, {{2}} link) continua sendo usado sem mudança.
// Credenciais da Twilio: pelo conector Twilio (gateway), nunca em código.

export type WhatsappNotifyStatus = "sent" | "awaiting_template" | "skipped" | "failed";

export interface WhatsappNotifyResult {
  status: WhatsappNotifyStatus;
  reason: string;
}

export interface WhatsappNotifyConfig {
  contentSid?: string | null;
  from?: string | null;
  /** Content SID do template com detalhes ({{1}} agência, {{2}} dados, {{3}} link). */
  detailsContentSid?: string | null;
}

/** Só E.164 válido é aceito como destinatário. */
export function isE164(value: string | null | undefined): boolean {
  return typeof value === "string" && /^\+[1-9]\d{7,14}$/.test(value);
}

/** Variáveis do template: {{1}} nome do agente/agência, {{2}} link da oportunidade. */
export function templateVariables(agentName: string, opportunityUrl: string): Record<string, string> {
  return { "1": agentName, "2": opportunityUrl };
}

/**
 * Decide o que fazer com o aviso. Retorna `awaiting_template` enquanto a
 * configuração estiver incompleta: a solicitação segue válida e o envio pode
 * ser retomado depois, sem risco de notificar duas vezes (a fila no banco tem
 * uma linha única por solicitação e canal).
 */
export function planWhatsappNotify(
  recipient: string | null | undefined,
  config: WhatsappNotifyConfig,
): WhatsappNotifyResult {
  if (!isE164(recipient)) {
    return { status: "skipped", reason: "Agência sem WhatsApp válido no perfil." };
  }
  const sid = (config.contentSid ?? "").trim();
  const from = (config.from ?? "").trim();
  if (!sid || !from) {
    return { status: "awaiting_template", reason: "Template do WhatsApp ainda não aprovado/configurado." };
  }
  if (!sid.startsWith("HX")) {
    return { status: "awaiting_template", reason: "Content SID do template inválido." };
  }
  return { status: "sent", reason: "Configuração completa: envio liberado." };
}

/** Configuração lida do ambiente, sem nunca expor valores em log. */
export function whatsappConfigFromEnv(env: (key: string) => string | undefined): WhatsappNotifyConfig {
  return {
    contentSid: env("WHATSAPP_REQUEST_TEMPLATE_SID") ?? null,
    from: env("WHATSAPP_FROM") ?? null,
    detailsContentSid: env("WHATSAPP_REQUEST_DETAILS_TEMPLATE_SID") ?? null,
  };
}

const TWILIO_GATEWAY = "https://connector-gateway.lovable.dev/twilio";

/** Garante o prefixo `whatsapp:` exigido pela Twilio. */
export function toWhatsappAddress(value: string): string {
  const v = value.trim();
  return v.startsWith("whatsapp:") ? v : `whatsapp:${v}`;
}

export interface WhatsappSendOutcome {
  ok: boolean;
  status: WhatsappNotifyStatus;
  reason: string;
  providerMessageId?: string | null;
}

/**
 * Envia o template aprovado pela Twilio (via gateway do conector). Nunca manda
 * mensagem livre e nunca loga conteúdo/PII — apenas status HTTP.
 */
export async function sendWhatsappTemplate(
  recipient: string | null | undefined,
  variables: Record<string, string>,
  config: WhatsappNotifyConfig,
  env: (key: string) => string | undefined,
): Promise<WhatsappSendOutcome> {
  const plan = planWhatsappNotify(recipient, config);
  if (plan.status !== "sent") {
    return { ok: false, status: plan.status, reason: plan.reason };
  }
  const lovableKey = env("LOVABLE_API_KEY") ?? "";
  const twilioKey = env("TWILIO_API_KEY") ?? "";
  if (!lovableKey || !twilioKey) {
    return { ok: false, status: "awaiting_template", reason: "Credenciais da Twilio não configuradas." };
  }
  try {
    const res = await fetch(`${TWILIO_GATEWAY}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": twilioKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: toWhatsappAddress(recipient as string),
        From: toWhatsappAddress((config.from ?? "").trim()),
        ContentSid: (config.contentSid ?? "").trim(),
        ContentVariables: JSON.stringify(variables),
      }),
    });
    const payload = await res.json().catch(() => ({} as Record<string, unknown>));
    if (!res.ok) {
      console.error(`[whatsapp-notify] provider-error status=${res.status}`);
      return { ok: false, status: "failed", reason: `Twilio retornou ${res.status}.` };
    }
    return {
      ok: true,
      status: "sent",
      reason: "Aviso enviado pelo WhatsApp.",
      providerMessageId: (payload as { sid?: string })?.sid ?? null,
    };
  } catch {
    console.error("[whatsapp-notify] send-exception");
    return { ok: false, status: "failed", reason: "Falha temporária no envio do WhatsApp." };
  }
}

// ---------------------------------------------------------------------------
// Template com detalhes: todos os dados da solicitação em um único campo.
// ---------------------------------------------------------------------------

/** Dados da solicitação usados para montar o campo único {{2}}. */
export interface WhatsappRequestData {
  lead_name: string | null;
  lead_phone: string | null;
  lead_email: string | null;
  service_label: string | null;
  destination: string | null;
  summary: string | null;
  notes: string | null;
  details: Record<string, unknown> | null;
}

/**
 * Limite do campo {{2}}. O corpo inteiro de um template do WhatsApp aceita até
 * 1024 caracteres; a folga cobre o texto fixo, o nome da agência e o link.
 */
export const WHATSAPP_DETAILS_MAX = 700;
const TRUNCATED_SUFFIX = "… (completo no CRM)";

/**
 * O WhatsApp recusa variáveis com quebra de linha, tabulação ou mais de quatro
 * espaços seguidos: tudo vira uma linha só, com espaços simples.
 */
export function singleLine(value: unknown): string {
  return String(value ?? "")
    // deno-lint-ignore no-control-regex
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Datas ISO (2027-01-12) em formato brasileiro e "Brazil" como "Brasil". */
function humanize(value: unknown): string {
  return singleLine(value)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "$3/$2/$1")
    .replace(/, Brazil\b/g, ", Brasil");
}

/** Telefone em formato internacional, que o WhatsApp transforma em link. */
export function clickablePhone(raw: string | null | undefined): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length < 8) return singleLine(raw);
  return `+${digits.startsWith("55") && digits.length >= 12 ? digits : `55${digits}`}`;
}

function pick(details: Record<string, string>, keys: string[], used: Set<string>): string {
  for (const k of keys) {
    const v = details[k];
    if (v) {
      keys.forEach((x) => used.add(x));
      return v;
    }
  }
  return "";
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

const START_KEYS = ["ctx_data_inicio", "data_inicio", "data_ida", "check_in", "data_retirada", "data_embarque", "data"];
const END_KEYS = ["ctx_data_fim", "data_fim", "data_volta", "check_out", "data_devolucao", "data_desembarque"];
const ADULT_KEYS = ["ctx_adultos", "adultos"];
const CHILD_KEYS = ["ctx_criancas", "criancas"];
const AGE_KEYS = ["ctx_idades_criancas", "idades_criancas"];
const DEST_KEYS = ["ctx_destino", "destino"];
/** Chaves técnicas, sem valor para quem lê a mensagem. */
const HIDDEN_KEY = /(_keys|_slug|_id|_link|_url)$|^(origem_pagina|total_itens|servicos)$/;

function labelOf(key: string): string {
  const text = key.replace(/^ctx_/, "").replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const AUTO_PHRASE = /^(Observações: )?Todos participam de todas as experiências$/i;
const ITEM_MARK = " 🔹 ";
/** Espaço mínimo para um item da cesta continuar legível quando o aviso aperta. */
const ITEM_MIN = 70;

/**
 * Item da cesta "Minha Viagem" pronto para leitura: título em destaque e
 * detalhes separados por "; ", sem frases automáticas, contadores zerados nem
 * o nome da oferta repetido. Nada é reescrito além disso.
 */
export function compactTripItem(line: string): { head: string; body: string } {
  const text = humanize(line);
  const cut = text.indexOf(": ");
  const head = cut > 0 && cut <= 160 ? text.slice(0, cut) : "";
  const rest = head ? text.slice(cut + 2) : text;
  const segments = rest.split(" | ")
    .map((seg) => seg
      .split(" · ").filter((part) => !/: 0 \S+\(s\)$/.test(part.trim())).join(" · ")
      .replace(/\b(\d+) ([\p{L}]+)\(s\)/gu, (_m, n: string, word: string) => `${n} ${Number(n) === 1 ? word : `${word}s`}`)
      .trim())
    .filter((seg) => seg
      && !AUTO_PHRASE.test(seg)
      && !/^Período: Ainda não definido$/i.test(seg)
      && !(head && /^Oferta: /i.test(seg) && head.toLowerCase().includes(seg.slice(8).toLowerCase())));
  return { head, body: segments.join("; ") };
}

function renderTripItem(index: number, item: { head: string; body: string }, room: number): string {
  const title = `${index + 1}. ${item.head || "Item"}`;
  const full = item.body ? `*${title}:* ${item.body}` : `*${title}*`;
  if (full.length <= room) return full;
  // O corte nunca cai dentro do negrito: título inteiro ou título encurtado e fechado.
  if (room <= title.length + 8) return `*${title.slice(0, Math.max(4, room - 3)).trimEnd()}…*`;
  return `*${title}:* ${item.body.slice(0, room - title.length - 5).trimEnd()}…`;
}

/** Reparte o espaço entre os itens: os curtos cedem a sobra aos longos. */
function fitTripItems(items: { head: string; body: string }[], room: number): string {
  const shown = items.slice(0, Math.max(1, Math.min(items.length, Math.floor(room / ITEM_MIN))));
  const hidden = items.length - shown.length;
  const tail = hidden > 0 ? `${ITEM_MARK}e mais ${plural(hidden, "item", "itens")}` : "";
  let left = room - tail.length - shown.length * ITEM_MARK.length;
  const full = shown.map((item, i) => renderTripItem(i, item, Number.MAX_SAFE_INTEGER));
  const out: string[] = new Array(shown.length);
  // Do menor para o maior, cada item recebe a sua parte do que ainda sobra.
  const order = full.map((_, i) => i).sort((a, b) => full[a].length - full[b].length);
  order.forEach((i, pos) => {
    const share = Math.floor(left / (order.length - pos));
    out[i] = full[i].length <= share ? full[i] : renderTripItem(i, shown[i], Math.max(12, share));
    left -= out[i].length;
  });
  return out.map((text) => ITEM_MARK + text).join("") + tail;
}

/**
 * Monta o campo único do aviso: cliente, telefone, e-mail, serviço, destino,
 * período, viajantes, demais detalhes e observações — nessa ordem de
 * prioridade, em uma linha só e dentro do limite do template. Nunca inventa
 * dado: só entra o que veio na solicitação.
 */
export function buildRequestDetailsText(row: WhatsappRequestData, max = WHATSAPP_DETAILS_MAX): string {
  const details: Record<string, string> = {};
  for (const [k, v] of Object.entries(row.details ?? {})) {
    if (v === null || v === undefined || typeof v === "object") continue;
    const text = humanize(v);
    if (text) details[k] = text;
  }
  const used = new Set<string>();
  const parts: string[] = [];
  const add = (label: string, value: string) => {
    if (value) parts.push(`*${label}:* ${value}`);
  };

  add("Cliente", singleLine(row.lead_name));
  add("WhatsApp", clickablePhone(row.lead_phone));
  add("E-mail", singleLine(row.lead_email));
  add("Serviço", humanize(row.service_label));

  const destination = humanize(row.destination) || pick(details, DEST_KEYS, used);
  DEST_KEYS.forEach((k) => used.add(k));
  add("Destino", destination);

  const start = pick(details, START_KEYS, used);
  const end = pick(details, END_KEYS, used);
  [...START_KEYS, ...END_KEYS].forEach((k) => used.add(k));
  add("Período", start && end ? `${start} a ${end}` : start ? `a partir de ${start}` : end ? `até ${end}` : "");

  const adults = Number.parseInt(pick(details, ADULT_KEYS, used), 10);
  const children = Number.parseInt(pick(details, CHILD_KEYS, used), 10);
  const ages = pick(details, AGE_KEYS, used);
  [...ADULT_KEYS, ...CHILD_KEYS, ...AGE_KEYS].forEach((k) => used.add(k));
  const travellers: string[] = [];
  if (adults > 0) travellers.push(plural(adults, "adulto", "adultos"));
  if (children > 0) {
    travellers.push(plural(children, "criança", "crianças") + (ages ? ` (${/an/i.test(ages) ? ages : `${ages} anos`})` : ""));
  }
  add("Viajantes", travellers.join(", "));

  // Itens da cesta "Minha Viagem" (item_1, item_2…), na ordem em que vieram.
  const itemKeys = Object.keys(details)
    .filter((k) => /^item_\d+$/.test(k))
    .sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)));
  itemKeys.forEach((k) => used.add(k));
  const items = itemKeys.map((k) => compactTripItem(details[k]));
  const headCount = parts.length;

  const shown = new Set(parts.map((p) => p.replace(/^\*[^*]+\* /, "").toLowerCase()));
  for (const [k, v] of Object.entries(details)) {
    if (used.has(k) || HIDDEN_KEY.test(k)) continue;
    // Repetições do mesmo dado (ex.: destino de cada serviço) não entram de novo.
    if (shown.has(v.toLowerCase()) || /_(adultos|criancas)$/.test(k)) continue;
    add(labelOf(k), v);
  }

  // Sem detalhes estruturados, o resumo gravado na solicitação cobre o conteúdo.
  if (Object.keys(details).length === 0) add("Pedido", humanize(row.summary));
  add("Observações", humanize(row.notes));

  if (!items.length) {
    const text = parts.join(" • ");
    return text.length <= max ? text : closeBold(text.slice(0, Math.max(0, max - TRUNCATED_SUFFIX.length)).trimEnd()) + TRUNCATED_SUFFIX;
  }

  // Cesta: contato primeiro, um bloco por serviço e, por fim, as observações.
  const before = parts.slice(0, headCount).join(" • ");
  const after = parts.slice(headCount).join(" • ");
  const whole = before + fitTripItems(items, Number.MAX_SAFE_INTEGER) + (after ? ` • ${after}` : "");
  if (whole.length <= max) return whole;
  // Não coube: todos os serviços continuam visíveis, cada um resumido na sua parte.
  const tail = after ? ` • ${after.length > 160 ? `${closeBold(after.slice(0, 159).trimEnd())}…` : after}` : "";
  const room = max - before.length - tail.length - TRUNCATED_SUFFIX.length;
  const text = before + fitTripItems(items, Math.max(ITEM_MIN, room)) + tail;
  return (text.length + TRUNCATED_SUFFIX.length <= max
    ? text
    : closeBold(text.slice(0, Math.max(0, max - TRUNCATED_SUFFIX.length)).trimEnd())) + TRUNCATED_SUFFIX;
}

/** Um corte nunca deixa um asterisco de negrito aberto. */
function closeBold(text: string): string {
  if ((text.match(/\*/g)?.length ?? 0) % 2 === 0) return text;
  const at = text.lastIndexOf("*");
  return text.slice(0, at) + text.slice(at + 1);
}

/** Variáveis do template com detalhes: {{1}} agência, {{2}} dados, {{3}} link do CRM. */
export function detailsTemplateVariables(
  agencyName: string,
  row: WhatsappRequestData,
  opportunityUrl: string,
): Record<string, string> {
  return {
    "1": singleLine(agencyName) || "sua agência",
    "2": buildRequestDetailsText(row) || "Solicitação recebida pelo site.",
    "3": opportunityUrl,
  };
}

/**
 * Escolhe o template do aviso. Com o Content SID do template com detalhes
 * configurado (após a aprovação), manda os dados da solicitação; sem ele,
 * mantém exatamente o aviso anterior, só com o link.
 */
export function whatsappRequestMessage(
  agencyName: string,
  row: WhatsappRequestData,
  opportunityUrl: string,
  config: WhatsappNotifyConfig,
): { config: WhatsappNotifyConfig; variables: Record<string, string>; template: "details" | "link" } {
  const detailsSid = (config.detailsContentSid ?? "").trim();
  if (detailsSid.startsWith("HX")) {
    return {
      config: { ...config, contentSid: detailsSid },
      variables: detailsTemplateVariables(agencyName, row, opportunityUrl),
      template: "details",
    };
  }
  return { config, variables: templateVariables(agencyName, opportunityUrl), template: "link" };
}
