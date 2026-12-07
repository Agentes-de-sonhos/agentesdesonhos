import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import {
  MUST_CHANGE_PASSWORD_KEY, mustChangePassword, securePasswordError,
} from '../_shared/passwordChangeRules.ts'

// Troca obrigatória da senha provisória definida pelo administrador.
// Só o próprio usuário, e só enquanto a marcação estiver ativa.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const Body = z.object({ new_password: z.string().min(1).max(200) })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Não autorizado.' }, 401)

    const url = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const noSession = { auth: { persistSession: false, autoRefreshToken: false } }

    const caller = createClient(url, anonKey, { ...noSession, global: { headers: { Authorization: authHeader } } })
    const { data: { user } } = await caller.auth.getUser()
    if (!user) return json({ error: 'Não autorizado.' }, 401)

    const parsed = Body.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: 'Informe a nova senha.' }, 400)
    const password = parsed.data.new_password

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, noSession)
    // Estado atual no servidor: o token pode estar desatualizado.
    const { data: fresh } = await admin.auth.admin.getUserById(user.id)
    const current = fresh?.user
    if (!current?.email) return json({ error: 'Usuário não encontrado.' }, 404)
    if (!mustChangePassword(current.app_metadata)) {
      return json({ error: 'Esta conta não tem troca de senha pendente.' }, 409)
    }

    const invalid = securePasswordError(password)
    if (invalid) return json({ error: invalid }, 400)

    // A nova senha não pode ser a provisória: se ela ainda abre a conta, é a mesma.
    const probe = createClient(url, anonKey, noSession)
    const { data: same } = await probe.auth.signInWithPassword({ email: current.email, password })
    if (same?.session) {
      await probe.auth.signOut().catch(() => {})
      return json({ error: 'A nova senha precisa ser diferente da senha provisória.' }, 400)
    }

    const { error } = await admin.auth.admin.updateUserById(user.id, {
      password,
      app_metadata: { ...(current.app_metadata ?? {}), [MUST_CHANGE_PASSWORD_KEY]: false },
    })
    if (error) {
      console.error('account-password-change update error', error.message)
      return json({ error: 'Não foi possível salvar a nova senha. Tente outra senha.' }, 400)
    }
    return json({ success: true })
  } catch (err) {
    console.error('account-password-change error', err)
    return json({ error: 'Erro ao processar solicitação.' }, 500)
  }
})
