/**
 * Cadastro próprio e nova senha por código na Área do Cliente: regras do
 * servidor (puras) e o fluxo de três passos na tela.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { AgencyDomainInfo } from '@/lib/agencyDomains'
import {
  CODE_TTL_MS, GENERIC_RECOVERY_CODE_MESSAGE, GENERIC_SIGNUP_MESSAGE, MAX_CODE_ATTEMPTS,
  buildAgencySignupNoticeEmail, buildCodeEmail, cleanSignupPhone, codeDelivery, codeState, isTicketUsable, resendWaitSeconds,
} from '../../supabase/functions/_shared/clientAreaCodes'

const invoke = vi.fn()
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import AgencyClientArea from '@/pages/whitelabel/AgencyClientArea'

const INFO = {
  user_id: '11111111-1111-4111-8111-111111111111', agency_slug: 'agencia-teste', hostname: 'localhost',
  is_primary: true, agency_name: 'Agência Teste', owner_name: null, logo_url: null, cover_image_url: null,
  primary_color: null, phone: '11988887777', city: null, state: null, bio: null, public_slug: null, cnpj: null,
} as AgencyDomainInfo

const NOW = Date.parse('2026-12-18T12:00:00Z')
const iso = (ms: number) => new Date(ms).toISOString()

describe('regras do código por e-mail', () => {
  it('vale 15 minutos e bloqueia após 5 tentativas', () => {
    expect(CODE_TTL_MS).toBe(15 * 60 * 1000)
    const base = { attempts: 0, verified_at: null, consumed_at: null }
    expect(codeState({ ...base, expires_at: iso(NOW + 1000) }, NOW)).toBe('ok')
    expect(codeState({ ...base, expires_at: iso(NOW - 1) }, NOW)).toBe('expired')
    expect(codeState({ ...base, attempts: MAX_CODE_ATTEMPTS, expires_at: iso(NOW + 1000) }, NOW)).toBe('locked')
    expect(codeState({ ...base, verified_at: iso(NOW), expires_at: iso(NOW + 1000) }, NOW)).toBe('missing')
    expect(codeState(null, NOW)).toBe('missing')
  })

  it('limita o reenvio a um por minuto', () => {
    expect(resendWaitSeconds(null, NOW)).toBe(0)
    expect(resendWaitSeconds(iso(NOW - 20_000), NOW)).toBe(40)
    expect(resendWaitSeconds(iso(NOW - 60_000), NOW)).toBe(0)
  })

  it('o comprovante do código conferido é de uso único e expira', () => {
    const ok = { verified_at: iso(NOW), consumed_at: null, ticket_expires_at: iso(NOW + 1000) }
    expect(isTicketUsable(ok, NOW)).toBe(true)
    expect(isTicketUsable({ ...ok, consumed_at: iso(NOW) }, NOW)).toBe(false)
    expect(isTicketUsable({ ...ok, ticket_expires_at: iso(NOW - 1) }, NOW)).toBe(false)
    expect(isTicketUsable({ ...ok, verified_at: null }, NOW)).toBe(false)
  })

  it('as mensagens de envio não revelam se o e-mail tem conta', () => {
    expect(GENERIC_SIGNUP_MESSAGE).not.toMatch(/já (possui|tem|existe)|não encontr/i)
    expect(GENERIC_RECOVERY_CODE_MESSAGE).toMatch(/^Se este e-mail tiver cadastro/)
  })

  it('decide o envio sem criar conta duplicada nem atender conta bloqueada', () => {
    const d = (purpose: 'signup' | 'recovery', accountStatus: 'active' | 'blocked' | null, hasClientRecord = false, selfSignupEnabled = true) =>
      codeDelivery({ purpose, accountStatus, hasClientRecord, selfSignupEnabled })
    expect(d('signup', null)).toBe('code')
    expect(d('signup', 'active')).toBe('notice')
    expect(d('signup', 'blocked')).toBe('none')
    expect(d('signup', null, false, false)).toBe('none')
    expect(d('recovery', 'active', false, false)).toBe('code')
    expect(d('recovery', 'blocked')).toBe('none')
    // Primeiro acesso de quem a agência já cadastrou: só com a chave ligada.
    expect(d('recovery', null, true, true)).toBe('code')
    expect(d('recovery', null, true, false)).toBe('none')
    expect(d('recovery', null, false, true)).toBe('none')
  })

  it('avisa a agência do novo cadastro só com os dados informados pelo cliente', () => {
    const created = buildAgencySignupNoticeEmail({
      agencyName: 'Karibu Viagens', clientName: 'Renato Gonçalves', clientEmail: 'renato@example.com',
      clientPhone: '(11) 90000-0000', linked: false, hostname: 'kaributurismo.com.br',
    })
    expect(created.subject).toBe('Novo cadastro pelo site — Renato Gonçalves')
    expect(created.text).toContain('renato@example.com')
    expect(created.text).toContain('(11) 90000-0000')
    expect(created.text).toContain('Cadastro pelo site')
    expect(created.text).not.toMatch(/senha|código/i)
    const linked = buildAgencySignupNoticeEmail({
      agencyName: 'Karibu Viagens', clientName: '<b>Ana</b>', clientEmail: 'ana@example.com', linked: true, hostname: 'kaributurismo.com.br',
    })
    expect(linked.text).toContain('sem duplicar')
    expect(linked.text).not.toContain('WhatsApp')
    expect(linked.html).not.toContain('<b>')
  })

  it('o e-mail leva o nome da agência e não cita a plataforma', () => {
    const mail = buildCodeEmail({ agencyName: 'Karibu Viagens', purpose: 'signup', code: '123456' })
    expect(mail.subject).toContain('Karibu Viagens')
    expect(mail.text).toContain('123456')
    expect(`${mail.subject}${mail.text}${mail.html}`).not.toMatch(/agentes de sonhos/i)
  })

  it('aceita só WhatsApp com DDD', () => {
    expect(cleanSignupPhone('(11) 98888-7777')).toBe('11988887777')
    expect(cleanSignupPhone('98888-7777')).toBeNull()
  })
})

describe('criar minha conta na tela', () => {
  beforeEach(() => {
    invoke.mockReset()
    window.localStorage.clear()
  })

  const renderPage = () => render(<MemoryRouter><AgencyClientArea info={INFO} /></MemoryRouter>)

  it('não oferece o cadastro quando a agência não liberou', async () => {
    invoke.mockResolvedValue({ data: { self_signup: false } })
    renderPage()
    await waitFor(() => expect(invoke).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: 'Criar minha conta' })).toBeNull()
  })

  it('percorre dados → código → senha e abre a sessão', async () => {
    invoke.mockImplementation(async (_fn: string, opts: any) => {
      switch (opts.body.action) {
        case 'config': return { data: { self_signup: true } }
        case 'signup_start': return { data: { ok: true, message: GENERIC_SIGNUP_MESSAGE } }
        case 'code_verify': return { data: { ok: true, ticket: 't'.repeat(64) } }
        case 'signup_complete':
          return { data: { token: 'z'.repeat(64), client: { id: 'c9', name: 'Renato Gonçalves', email: 'renato@ex.com' } } }
        default: return { data: {} }
      }
    })
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Criar minha conta' }))

    // Sem aceite de privacidade nada é enviado.
    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Renato Gonçalves' } })
    fireEvent.change(screen.getByLabelText('Seu e-mail'), { target: { value: 'Renato@Ex.com' } })
    fireEvent.change(screen.getByLabelText('WhatsApp com DDD'), { target: { value: '(11) 98888-7777' } })
    fireEvent.click(screen.getByRole('button', { name: /Enviar código/i }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(invoke.mock.calls.some((c) => c[1].body.action === 'signup_start')).toBe(false)

    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: /Enviar código/i }))
    fireEvent.change(await screen.findByLabelText('Código de verificação'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: /Confirmar código/i }))

    fireEvent.change(await screen.findByLabelText('Nova senha'), { target: { value: 'Trilha-Coral-9182' } })
    fireEvent.change(screen.getByLabelText('Confirmar senha'), { target: { value: 'Trilha-Coral-9182' } })
    fireEvent.click(screen.getByRole('button', { name: /Criar conta e entrar/i }))

    await waitFor(() =>
      expect(window.localStorage.getItem('ads_client_area_session:localhost')).toBe('z'.repeat(64)))
    const start = invoke.mock.calls.find((c) => c[1].body.action === 'signup_start')![1].body
    expect(start).toMatchObject({ hostname: 'localhost', email: 'renato@ex.com', consent: true })
    const done = invoke.mock.calls.find((c) => c[1].body.action === 'signup_complete')![1].body
    expect(done.ticket).toBe('t'.repeat(64))
    expect(done).not.toHaveProperty('agency_id')
  })
})
