/**
 * Cadastro próprio e recuperação de senha por código (Área do Cliente).
 *
 * Chamado por `index.ts` DEPOIS das guardas de hostname, origem, domínio e
 * limite global. A agência (`agencyId`) vem sempre do domínio resolvido no
 * servidor. Ações: `config`, `signup_start`, `recovery_start`, `code_verify`,
 * `signup_complete`, `recovery_complete`.
 */
import bcrypt from 'npm:bcryptjs@2.4.3'
import {
  type DomainContext,
  SESSION_ABSOLUTE_MS,
  SESSION_TTL_MS,
  isValidEmail,
  normalizeEmail,
  validatePassword,
} from '../_shared/clientAreaGuards.ts'
import {
  CODE_LENGTH,
  CODE_REQUESTS_PER_ORIGIN,
  CODE_TTL_MS,
  GENERIC_RECOVERY_CODE_MESSAGE,
  GENERIC_SIGNUP_MESSAGE,
  INVALID_CODE_ERROR,
  SIGNUP_DISABLED_ERROR,
  TICKET_TTL_MS,
  buildAgencySignupNoticeEmail,
  buildCodeEmail,
  buildExistingAccountEmail,
  cleanSignupName,
  cleanSignupPhone,
  codeDelivery,
  codeState,
  isPurpose,
  isTicketUsable,
  isValidCode,
  resendWaitSeconds,
} from '../_shared/clientAreaCodes.ts'
import { checkRateLimit } from '../_shared/rate-limiter.ts'

export const SELF_SERVICE_ACTIONS = [
  'config', 'signup_start', 'recovery_start', 'code_verify', 'signup_complete', 'recovery_complete',
]

const TABLE = 'client_area_email_codes'
const FROM_ADDRESS = 'acesso@agentesdesonhos.com.br'

interface Ctx {
  action: string
  body: Record<string, unknown>
  admin: any
  agencyId: string
  hostname: string
  domain: DomainContext & { self_signup_enabled?: boolean }
  originHash: string
  userAgent: string | null
  json: (body: unknown, status?: number) => Response
  audit: (input: {
    agencyId: string; action: string; accountId?: string | null; clientId?: string | null
    details?: Record<string, unknown>
  }) => Promise<void>
}

async function sha256(input: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Dígitos sem viés (amostragem por rejeição). */
function randomCode(): string {
  let out = ''
  while (out.length < CODE_LENGTH) {
    const [b] = crypto.getRandomValues(new Uint8Array(1))
    if (b < 250) out += String(b % 10)
  }
  return out
}

async function sendEmail(agencyName: string, to: string, mail: { subject: string; text: string; html: string }) {
  const key = Deno.env.get('RESEND_API_KEY')
  if (!key) {
    console.error('client-area-auth: RESEND_API_KEY ausente')
    return false
  }
  const sender = (agencyName || 'Área do Cliente').replace(/[<>"\r\n]/g, '').slice(0, 80)
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `${sender} <${FROM_ADDRESS}>`, to: [to], ...mail }),
    })
    if (!res.ok) console.error('client-area-auth: envio de e-mail recusado', res.status)
    return res.ok
  } catch {
    console.error('client-area-auth: envio de e-mail falhou')
    return false
  }
}

export async function handleSelfService(ctx: Ctx): Promise<Response> {
  const { action, body, admin, agencyId, domain, json, audit } = ctx
  const selfSignup = domain.self_signup_enabled === true
  const agencyName = String(domain.agency_name ?? '')
  const pepper = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? 'client-area'
  const codeHash = (email: string, purpose: string, code: string) =>
    sha256(`${pepper}|code|${agencyId}|${email}|${purpose}|${code}`)

  if (action === 'config') return json({ self_signup: selfSignup })

  const email = normalizeEmail(body.email)
  if (!isValidEmail(email)) return json({ error: 'Informe um e-mail válido.' }, 400)

  const openSession = async (accountId: string, clientId: string, audits: string[]) => {
    const token = randomHex(32)
    const now = Date.now()
    const expires_at = new Date(now + SESSION_TTL_MS).toISOString()
    await admin.from('client_area_sessions').insert({
      account_id: accountId,
      agency_id: agencyId,
      token_hash: await sha256(token),
      expires_at,
      absolute_expires_at: new Date(now + SESSION_ABSOLUTE_MS).toISOString(),
      rotated_at: new Date(now).toISOString(),
      user_agent: ctx.userAgent,
    })
    const { data: account } = await admin.from('client_area_accounts')
      .select('first_login_at, login_count').eq('id', accountId).maybeSingle()
    await admin.from('client_area_accounts').update({
      last_login_at: new Date(now).toISOString(),
      first_login_at: account?.first_login_at ?? new Date(now).toISOString(),
      login_count: (account?.login_count ?? 0) + 1,
    }).eq('id', accountId)
    await admin.from('client_area_login_attempts')
      .delete().eq('agency_id', agencyId).eq('email_normalized', email)
    for (const a of audits) await audit({ agencyId, action: a, accountId, clientId })
    const { data: client } = await admin.from('clients').select('id, name').eq('id', clientId).maybeSingle()
    return json({ token, expires_at, client: { id: client?.id ?? null, name: client?.name ?? null, email } })
  }

  // ── Pedido de código (cadastro ou recuperação): resposta sempre genérica
  if (action === 'signup_start' || action === 'recovery_start') {
    const purpose = action === 'signup_start' ? 'signup' : 'recovery'
    const message = purpose === 'signup' ? GENERIC_SIGNUP_MESSAGE : GENERIC_RECOVERY_CODE_MESSAGE
    let payload: Record<string, unknown> = {}

    if (purpose === 'signup') {
      // A chave da agência é informação pública do site: pode ser dita.
      if (!selfSignup) return json({ error: SIGNUP_DISABLED_ERROR }, 403)
      const name = cleanSignupName(body.name)
      const phone = cleanSignupPhone(body.phone)
      if (!name) return json({ error: 'Informe seu nome completo.' }, 400)
      if (!phone) return json({ error: 'Informe um WhatsApp válido com DDD.' }, 400)
      if (body.consent !== true) {
        return json({ error: 'É necessário aceitar o uso dos seus dados para criar a conta.' }, 400)
      }
      payload = { name, phone, consent_at: new Date().toISOString() }
    }

    const limit = await checkRateLimit(ctx.originHash, 'client-area-code', CODE_REQUESTS_PER_ORIGIN, 600)
    if (!limit.allowed) {
      return json({ error: 'Muitos pedidos de código. Aguarde alguns minutos e tente novamente.' }, 429)
    }

    const { data: last } = await admin.from(TABLE).select('created_at')
      .eq('agency_id', agencyId).eq('email_normalized', email).eq('purpose', purpose)
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    const wait = resendWaitSeconds(last?.created_at)
    // Dentro do intervalo: mesma resposta genérica, sem novo envio.
    if (wait > 0) return json({ ok: true, message, retry_after_seconds: wait })

    const [{ data: account }, { data: clientIds }] = await Promise.all([
      admin.from('client_area_accounts').select('id, client_id, status')
        .eq('agency_id', agencyId).eq('email_normalized', email).maybeSingle(),
      purpose === 'recovery'
        ? admin.rpc('client_area_clients_by_email', { p_agency: agencyId, p_email: email })
        : Promise.resolve({ data: [] }),
    ])
    const delivery = codeDelivery({
      purpose,
      accountStatus: (account?.status as 'active' | 'blocked' | undefined) ?? null,
      hasClientRecord: Array.isArray(clientIds) && clientIds.length === 1,
      selfSignupEnabled: selfSignup,
    })

    // O registro é criado em todos os casos: o intervalo de reenvio e o tempo de
    // resposta não distinguem um e-mail cadastrado de um desconhecido.
    await admin.from(TABLE).delete()
      .eq('agency_id', agencyId).eq('email_normalized', email).eq('purpose', purpose).is('consumed_at', null)
    const code = randomCode()
    await admin.from(TABLE).insert({
      agency_id: agencyId,
      email_normalized: email,
      purpose,
      code_hash: delivery === 'code' ? await codeHash(email, purpose, code) : null,
      expires_at: new Date(Date.now() + CODE_TTL_MS).toISOString(),
      payload,
    })

    // Envio e auditoria seguem em segundo plano: todas as respostas voltam após o
    // mesmo trabalho, para o tempo não revelar se o e-mail tem cadastro.
    const afterResponse = (async () => {
      if (delivery === 'code') {
        await sendEmail(agencyName, email, buildCodeEmail({ agencyName, purpose, code }))
        if (account && purpose === 'recovery') {
          await audit({ agencyId, action: 'recovery_requested', accountId: account.id, clientId: account.client_id })
        }
      } else if (delivery === 'notice') {
        await sendEmail(agencyName, email, buildExistingAccountEmail({
          agencyName, url: `https://${ctx.hostname}/area-do-cliente`,
        }))
      }
    })().catch(() => console.error('client-area-auth: envio em segundo plano falhou'))
    const runtime = (globalThis as any).EdgeRuntime
    if (runtime?.waitUntil) runtime.waitUntil(afterResponse)
    return json({ ok: true, message, retry_after_seconds: 60 })
  }

  const purpose = body.purpose
  const latest = async (p: string) => {
    const { data } = await admin.from(TABLE)
      .select('id, code_hash, attempts, expires_at, verified_at, consumed_at, ticket_hash, ticket_expires_at, payload')
      .eq('agency_id', agencyId).eq('email_normalized', email).eq('purpose', p)
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    return data
  }

  // ── Conferência do código → comprovante de uso único
  if (action === 'code_verify') {
    if (!isPurpose(purpose) || !isValidCode(body.code)) return json({ error: INVALID_CODE_ERROR }, 400)
    const row = await latest(purpose)
    const state = codeState(row)
    if (state !== 'ok' || !row?.code_hash) {
      // Contabiliza a tentativa mesmo sem código real, para não diferenciar casos.
      if (row && state === 'ok') {
        await admin.from(TABLE).update({ attempts: row.attempts + 1 }).eq('id', row.id)
      }
      return json({
        error: state === 'locked'
          ? 'Muitas tentativas incorretas. Peça um novo código.'
          : INVALID_CODE_ERROR,
      }, 400)
    }
    const { data: counted } = await admin.from(TABLE)
      .update({ attempts: row.attempts + 1 })
      .eq('id', row.id).eq('attempts', row.attempts).select('id')
    if (!counted?.length) return json({ error: INVALID_CODE_ERROR }, 400)
    if (await codeHash(email, purpose, String(body.code)) !== row.code_hash) {
      return json({ error: INVALID_CODE_ERROR }, 400)
    }
    const ticket = randomHex(32)
    await admin.from(TABLE).update({
      verified_at: new Date().toISOString(),
      ticket_hash: await sha256(ticket),
      ticket_expires_at: new Date(Date.now() + TICKET_TTL_MS).toISOString(),
    }).eq('id', row.id)
    return json({ ok: true, ticket })
  }

  // ── Conclusão: cria a senha (cadastro) ou troca a senha (recuperação)
  const complete = action === 'signup_complete' ? 'signup' : 'recovery'
  const expired = () => json({ error: 'Sua verificação expirou. Peça um novo código.' }, 400)
  const ticket = typeof body.ticket === 'string' ? body.ticket : ''
  if (ticket.length < 32) return expired()
  const row = await latest(complete)
  if (!isTicketUsable(row) || row.ticket_hash !== await sha256(ticket)) return expired()

  const pwdGuard = validatePassword(body.password)
  if (pwdGuard) return json({ error: pwdGuard.error }, pwdGuard.status)

  // Uso único: só segue quem conseguir marcar o comprovante como consumido.
  const { data: claimed } = await admin.from(TABLE)
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', row.id).is('consumed_at', null).select('id')
  if (!claimed?.length) return expired()

  const password_hash = await bcrypt.hash(String(body.password), 10)
  const { data: existing } = await admin.from('client_area_accounts')
    .select('id, client_id, status')
    .eq('agency_id', agencyId).eq('email_normalized', email).maybeSingle()

  if (complete === 'recovery' && existing) {
    if (existing.status !== 'active') return expired()
    await admin.from('client_area_accounts').update({
      password_hash,
      password_updated_at: new Date().toISOString(),
      password_set_by: 'client_recovered',
      must_change_password: false,
    }).eq('id', existing.id)
    // A senha anterior e todas as sessões abertas deixam de valer.
    await admin.from('client_area_sessions').delete().eq('account_id', existing.id)
    return openSession(existing.id, existing.client_id, ['password_recovered_by_client', 'login_success'])
  }

  if (!selfSignup) return json({ error: SIGNUP_DISABLED_ERROR }, 403)
  const payload = (row.payload ?? {}) as Record<string, unknown>
  const { data: result, error } = await admin.rpc('client_area_self_signup', {
    p_agency: agencyId,
    p_email: email,
    p_name: typeof payload.name === 'string' ? payload.name : null,
    p_phone: typeof payload.phone === 'string' ? payload.phone : null,
    p_password_hash: password_hash,
    // Pela recuperação só se liga a um cliente que a agência já cadastrou.
    p_allow_create: complete === 'signup',
  })
  const status = (result as any)?.status as string | undefined
  if (error || !status) {
    console.error('client-area-auth: cadastro próprio falhou')
    return json({ error: 'Não foi possível concluir o cadastro agora. Tente novamente em instantes.' }, 500)
  }
  if (status === 'created' || status === 'linked') {
    const r = result as { account_id: string; client_id: string }
    // Aviso à agência depois da resposta: uma falha no envio nunca desfaz o cadastro.
    const notice = (async () => {
      const { data: owner } = await admin.auth.admin.getUserById(agencyId)
      const to = owner?.user?.email
      if (!to) return
      await sendEmail('Área do Cliente', to, buildAgencySignupNoticeEmail({
        agencyName,
        clientName: typeof payload.name === 'string' ? payload.name : '',
        clientEmail: email,
        clientPhone: typeof payload.phone === 'string' ? payload.phone : null,
        linked: status === 'linked',
        hostname: ctx.hostname,
      }))
    })().catch(() => console.error('client-area-auth: aviso de cadastro à agência falhou'))
    const runtime = (globalThis as any).EdgeRuntime
    if (runtime?.waitUntil) runtime.waitUntil(notice)
    return openSession(r.account_id, r.client_id, [
      status === 'created' ? 'account_self_created' : 'account_self_linked', 'first_login', 'login_success',
    ])
  }
  if (status === 'ambiguous' || status === 'conflict') {
    await audit({ agencyId, action: 'self_signup_needs_review', details: { reason: status } })
    return json({
      error: 'Encontramos mais de um cadastro com este e-mail na agência. Fale com o atendimento para liberar seu acesso.',
      needs_agency: true,
    }, 409)
  }
  return json({ error: 'Não foi possível concluir o cadastro. Se você já tem acesso, use "Esqueci minha senha".' }, 400)
}
