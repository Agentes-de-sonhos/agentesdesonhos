// Cadastro de agentes: verifica o e-mail com código de 6 dígitos e só então cria a conta.
// Ações: send (envia código) → verify (confere e devolve token) → complete (cria conta já confirmada).
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { checkRateLimit, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";
import {
  CODE_LENGTH, CODE_TTL_MINUTES, RESEND_COOLDOWN_SECONDS, TOKEN_TTL_MINUTES, TRIAL_DAYS, TRIAL_PLAN,
  codeState, isValidEmail, normalizeEmail, passwordError, validateSignupProfile,
} from "./rules.ts";

const FROM = "Agentes de Sonhos <fernando.nobre@agentesdesonhos.com.br>";
const TABLE = "signup_email_verifications";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const emailField = z.string().max(255).refine(isValidEmail, "E-mail inválido").transform(normalizeEmail);

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send"), email: emailField }),
  z.object({ action: z.literal("verify"), email: emailField, code: z.string().regex(/^\d{6}$/, "Código inválido") }),
  z.object({
    action: z.literal("complete"),
    email: emailField,
    token: z.string().min(32).max(128),
    password: z.string().max(72),
    profile: z.record(z.unknown()),
    accepted_terms: z.literal(true),
  }),
]);

async function hmac(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomCode(): string {
  const values = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(values, (v) => String(v % 10)).join("");
}

function randomToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendCodeEmail(to: string, code: string): Promise<boolean> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) {
    console.error("signup-email-verification: RESEND_API_KEY ausente");
    return false;
  }
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;color:#111">
      <h2 style="font-size:20px;margin:0 0 12px">Seu código de verificação</h2>
      <p style="font-size:14px;line-height:1.6">Use o código abaixo para continuar o seu cadastro no Agentes de Sonhos.</p>
      <p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:24px 0;color:#0b3a6f">${code}</p>
      <p style="font-size:12px;color:#666">O código vale por ${CODE_TTL_MINUTES} minutos. Se você não pediu este cadastro, ignore esta mensagem.</p>
    </div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM, to: [to],
        subject: `${code} é o seu código de verificação — Agentes de Sonhos`,
        html,
        text: `Seu código de verificação do Agentes de Sonhos: ${code}. Ele vale por ${CODE_TTL_MINUTES} minutos.`,
      }),
    });
    if (!res.ok) console.error("signup-email-verification: resend", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("signup-email-verification: envio falhou", e);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return json({ error: "Dados inválidos", fields: parsed.error.flatten().fieldErrors }, 400);
    }
    const body = parsed.data;
    const ip = getClientIP(req);
    const limit = await checkRateLimit(ip, `signup-email-${body.action}`, body.action === "verify" ? 30 : 10, 600);
    if (!limit.allowed) return rateLimitResponse(corsHeaders, limit.retryAfterMs);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const now = new Date();

    if (body.action === "send") {
      const { data: last } = await admin.from(TABLE).select("created_at")
        .eq("email", body.email).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (last) {
        const waited = (now.getTime() - new Date(last.created_at).getTime()) / 1000;
        if (waited < RESEND_COOLDOWN_SECONDS) {
          return json({
            error: "Aguarde um instante antes de pedir um novo código.",
            code: "cooldown", retry_after_seconds: Math.ceil(RESEND_COOLDOWN_SECONDS - waited),
          }, 429);
        }
      }
      const code = randomCode();
      await admin.from(TABLE).delete().eq("email", body.email).is("consumed_at", null);
      const { error } = await admin.from(TABLE).insert({
        email: body.email,
        code_hash: await hmac(`code:${body.email}:${code}`),
        expires_at: new Date(now.getTime() + CODE_TTL_MINUTES * 60_000).toISOString(),
      });
      if (error) throw error;
      if (!(await sendCodeEmail(body.email, code))) {
        await admin.from(TABLE).delete().eq("email", body.email).is("consumed_at", null);
        return json({ error: "Não foi possível enviar o código. Confira o e-mail e tente novamente.", code: "send_failed" }, 502);
      }
      return json({ success: true, expires_in_minutes: CODE_TTL_MINUTES, resend_in_seconds: RESEND_COOLDOWN_SECONDS });
    }

    if (body.action === "verify") {
      const { data: row } = await admin.from(TABLE).select("id, code_hash, attempts, expires_at, verified_at")
        .eq("email", body.email).is("verified_at", null).is("consumed_at", null)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      const state = codeState(row, now);
      if (state === "missing") return json({ error: "Peça um novo código para continuar.", code: "missing" }, 400);
      if (state === "expired") return json({ error: "Este código expirou. Peça um novo.", code: "expired" }, 400);
      if (state === "locked") return json({ error: "Muitas tentativas. Peça um novo código.", code: "locked" }, 400);

      if (row!.code_hash !== await hmac(`code:${body.email}:${body.code}`)) {
        await admin.from(TABLE).update({ attempts: row!.attempts + 1 }).eq("id", row!.id);
        return json({ error: "Código incorreto. Confira e tente de novo.", code: "wrong_code" }, 400);
      }

      // Só depois de provar que o e-mail é dela informamos se já existe conta.
      const { data: exists } = await admin.rpc("email_account_exists", { _email: body.email });
      if (exists === true) {
        await admin.from(TABLE).delete().eq("id", row!.id);
        return json({ error: "Este e-mail já tem cadastro. Faça login ou recupere a senha.", code: "already_registered" }, 409);
      }

      const token = randomToken();
      const { error } = await admin.from(TABLE).update({
        verified_at: now.toISOString(),
        token_hash: await hmac(`token:${body.email}:${token}`),
        token_expires_at: new Date(now.getTime() + TOKEN_TTL_MINUTES * 60_000).toISOString(),
      }).eq("id", row!.id);
      if (error) throw error;
      return json({ success: true, token });
    }

    // complete
    const pwdError = passwordError(body.password);
    if (pwdError) return json({ error: pwdError, code: "invalid_password", fields: { password: pwdError } }, 400);
    const profile = validateSignupProfile(body.profile);
    if (!profile.ok) return json({ error: "Revise os dados do cadastro.", code: "invalid_profile", fields: profile.errors }, 400);

    const { data: row } = await admin.from(TABLE).select("id, token_expires_at")
      .eq("email", body.email).eq("token_hash", await hmac(`token:${body.email}:${body.token}`))
      .not("verified_at", "is", null).is("consumed_at", null).maybeSingle();
    if (!row || !row.token_expires_at || new Date(row.token_expires_at) <= now) {
      return json({ error: "A verificação do e-mail expirou. Confirme o e-mail novamente.", code: "verification_expired" }, 400);
    }

    // Reserva a verificação antes de criar a conta: dois cliques não criam duas contas.
    const { data: claimed } = await admin.from(TABLE).update({ consumed_at: now.toISOString() })
      .eq("id", row.id).is("consumed_at", null).select("id");
    if (!claimed?.length) {
      return json({ error: "Este cadastro já foi concluído. Faça login.", code: "already_completed" }, 409);
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { name: profile.data.name },
    });
    if (createError || !created?.user) {
      await admin.from(TABLE).update({ consumed_at: null }).eq("id", row.id);
      console.error("signup-email-verification: createUser", createError?.message);
      if (/already\s+been\s+registered|already\s+registered/i.test(createError?.message ?? "")) {
        return json({ error: "Este e-mail já tem cadastro. Faça login ou recupere a senha.", code: "already_registered" }, 409);
      }
      if (/password/i.test(createError?.message ?? "")) {
        return json({
          error: "Esta senha é fraca ou muito comum. Escolha outra.", code: "invalid_password",
          fields: { password: "Escolha uma senha mais forte" },
        }, 400);
      }
      return json({ error: "Não foi possível criar a conta. Tente novamente.", code: "create_failed" }, 500);
    }

    const { error: profileError } = await admin.from("profiles").upsert(
      { user_id: created.user.id, ...profile.data, has_password: true },
      { onConflict: "user_id" },
    );
    if (profileError) {
      // Sem os dados obrigatórios a conta não deve existir.
      console.error("signup-email-verification: profile", profileError.message);
      await admin.auth.admin.deleteUser(created.user.id);
      await admin.from(TABLE).update({ consumed_at: null }).eq("id", row.id);
      return json({ error: "Não foi possível salvar os dados. Tente novamente.", code: "create_failed" }, 500);
    }

    // Teste grátis: sem o acesso completo liberado a conta não deve existir.
    const { data: trialEndsAt, error: trialError } = await admin.rpc("start_signup_trial", {
      _user_id: created.user.id, _plan: TRIAL_PLAN, _days: TRIAL_DAYS,
    });
    if (trialError || !trialEndsAt) {
      console.error("signup-email-verification: trial", trialError?.message ?? "not granted");
      await admin.auth.admin.deleteUser(created.user.id);
      await admin.from(TABLE).update({ consumed_at: null }).eq("id", row.id);
      return json({ error: "Não foi possível liberar seu teste grátis. Tente novamente.", code: "create_failed" }, 500);
    }

    return json({ success: true, trial_days: TRIAL_DAYS, trial_ends_at: trialEndsAt });
  } catch (e) {
    console.error("signup-email-verification error:", e);
    return json({ error: "Erro ao processar o cadastro. Tente novamente." }, 500);
  }
});
