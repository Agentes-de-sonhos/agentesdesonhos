/**
 * Regras puras do cadastro próprio e da recuperação de senha por código na
 * Área do Cliente. Sem imports e sem banco: as mesmas regras são exercitadas
 * pelos testes do app (src/test/client-area-self-service.test.tsx).
 *
 * Invioláveis:
 * - As respostas de início (envio de código) são SEMPRE genéricas: nunca
 *   revelam se um e-mail já tem conta ou cadastro na agência.
 * - O código só existe em texto aberto no e-mail; no banco fica o hash.
 */

export const CODE_LENGTH = 6
export const CODE_TTL_MS = 15 * 60 * 1000
export const MAX_CODE_ATTEMPTS = 5
export const RESEND_COOLDOWN_MS = 60 * 1000
/** Depois do código conferido, prazo para criar a senha. */
export const TICKET_TTL_MS = 30 * 60 * 1000
/** Pedidos de código por origem (hash) a cada 10 minutos. */
export const CODE_REQUESTS_PER_ORIGIN = 6

export type CodePurpose = 'signup' | 'recovery'

export const GENERIC_SIGNUP_MESSAGE =
  'Enviamos um código de verificação para o e-mail informado. Ele vale por 15 minutos.'
export const GENERIC_RECOVERY_CODE_MESSAGE =
  'Se este e-mail tiver cadastro na agência, enviamos um código para criar uma nova senha. Ele vale por 15 minutos.'
export const INVALID_CODE_ERROR = 'Código inválido ou expirado. Confira o e-mail ou peça um novo código.'
export const SIGNUP_DISABLED_ERROR = 'O cadastro pelo site não está disponível. Fale com a agência para receber seu acesso.'

export function isPurpose(value: unknown): value is CodePurpose {
  return value === 'signup' || value === 'recovery'
}

export function isValidCode(value: unknown): boolean {
  return typeof value === 'string' && /^\d{6}$/.test(value)
}

export interface CodeRow {
  attempts: number
  expires_at: string
  verified_at: string | null
  consumed_at: string | null
  created_at?: string | null
}

/** Estado do código ANTES de comparar o valor digitado. */
export function codeState(row: CodeRow | null, now = Date.now()): 'missing' | 'expired' | 'locked' | 'ok' {
  if (!row || row.verified_at || row.consumed_at) return 'missing'
  if (new Date(row.expires_at).getTime() <= now) return 'expired'
  if (row.attempts >= MAX_CODE_ATTEMPTS) return 'locked'
  return 'ok'
}

/** Segundos que faltam para permitir novo envio (0 = pode enviar). */
export function resendWaitSeconds(lastCreatedAt: string | null | undefined, now = Date.now()): number {
  if (!lastCreatedAt) return 0
  const elapsed = now - new Date(lastCreatedAt).getTime()
  return elapsed >= RESEND_COOLDOWN_MS ? 0 : Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000)
}

export interface TicketRow {
  verified_at: string | null
  consumed_at: string | null
  ticket_expires_at: string | null
}

/** O comprovante do código conferido vale uma única vez e por tempo curto. */
export function isTicketUsable(row: TicketRow | null, now = Date.now()): boolean {
  if (!row?.verified_at || row.consumed_at || !row.ticket_expires_at) return false
  return new Date(row.ticket_expires_at).getTime() > now
}

/** Nome informado no cadastro: texto simples, 2 a 120 caracteres. */
export function cleanSignupName(raw: unknown): string | null {
  const name = String(raw ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()
  return name.length >= 2 && name.length <= 120 ? name : null
}

/** WhatsApp com DDD (10 a 15 dígitos); devolve só os dígitos ou `null`. */
export function cleanSignupPhone(raw: unknown): string | null {
  const digits = String(raw ?? '').replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15 ? digits : null
}

/**
 * O que fazer quando alguém pede um código, sem revelar nada ao navegador:
 * - `code`: envia o código;
 * - `notice`: envia apenas um aviso (ex.: já existe conta → use a recuperação);
 * - `none`: não envia nada (conta bloqueada ou e-mail sem cadastro).
 */
export function codeDelivery(input: {
  purpose: CodePurpose
  accountStatus: 'active' | 'blocked' | null
  hasClientRecord: boolean
  selfSignupEnabled: boolean
}): 'code' | 'notice' | 'none' {
  if (input.accountStatus === 'blocked') return 'none'
  if (input.purpose === 'signup') {
    if (!input.selfSignupEnabled) return 'none'
    return input.accountStatus === 'active' ? 'notice' : 'code'
  }
  if (input.accountStatus === 'active') return 'code'
  // Primeiro acesso de quem a agência já cadastrou: só com o cadastro próprio ligado.
  return input.selfSignupEnabled && input.hasClientRecord ? 'code' : 'none'
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** E-mail neutro, com o nome da agência e sem citar a plataforma. */
export function buildCodeEmail(input: { agencyName: string; purpose: CodePurpose; code: string }) {
  const agency = input.agencyName.trim() || 'sua agência de viagens'
  const intro = input.purpose === 'signup'
    ? `Use o código abaixo para concluir seu cadastro na Área do Cliente da ${agency}.`
    : `Use o código abaixo para criar uma nova senha na Área do Cliente da ${agency}.`
  return {
    subject: `${input.code} é o seu código de verificação — ${agency}`,
    text: `${intro}\n\nCódigo: ${input.code}\n\nEle vale por 15 minutos. Se você não fez este pedido, ignore esta mensagem.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#111">
<h2 style="font-size:20px;margin:0 0 12px">Seu código de verificação</h2>
<p style="font-size:14px;line-height:1.6">${esc(intro)}</p>
<p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:24px 0">${esc(input.code)}</p>
<p style="font-size:12px;color:#666">O código vale por 15 minutos. Se você não fez este pedido, ignore esta mensagem.</p>
</div>`,
  }
}

export function buildExistingAccountEmail(input: { agencyName: string; url: string }) {
  const agency = input.agencyName.trim() || 'sua agência de viagens'
  const text = `Recebemos um pedido de cadastro na Área do Cliente da ${agency} com este e-mail, mas você já possui acesso.\n\nPara entrar, use seu e-mail e sua senha em ${input.url}. Se não lembra a senha, escolha "Esqueci minha senha".\n\nSe você não fez este pedido, ignore esta mensagem.`
  return {
    subject: `Você já tem acesso à Área do Cliente — ${agency}`,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#111;font-size:14px;line-height:1.6">${esc(text).replace(/\n/g, '<br>')}</div>`,
  }
}

/**
 * Aviso à agência quando um cliente cria a própria conta pelo site. Leva só o
 * que o cliente informou no cadastro; nunca senha, código ou dados do CRM.
 */
export function buildAgencySignupNoticeEmail(input: {
  agencyName: string; clientName: string; clientEmail: string; clientPhone?: string | null; linked: boolean; hostname: string
}) {
  const name = input.clientName.trim() || 'Cliente sem nome informado'
  const lines = [
    `${name} criou uma conta na Área do Cliente do site ${input.hostname}.`,
    '',
    `E-mail: ${input.clientEmail}`,
    ...(input.clientPhone ? [`WhatsApp: ${input.clientPhone}`] : []),
    '',
    input.linked
      ? 'O e-mail já pertencia a um cliente da sua agência: a conta foi ligada a esse cadastro, sem duplicar.'
      : 'Um novo cliente foi criado em Gestão de Clientes com a etiqueta "Cadastro pelo site".',
  ]
  const text = lines.join('\n')
  return {
    subject: `Novo cadastro pelo site — ${name}`.slice(0, 150),
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#111;font-size:14px;line-height:1.6">${esc(text).replace(/\n/g, '<br>')}</div>`,
  }
}
