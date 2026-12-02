import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildReturnUrl, isAllowedReturnOrigin, normalizeOrigin } from "../_shared/googleOAuthReturn.ts";
import { hashNonce, parseState } from "../_shared/googleOAuthState.ts";
import {
  buildVerifiedEncryptedColumns,
  getTokenEncKey,
  readTokenField,
} from "../_shared/googleTokenCrypto.ts";
import { hasRequiredScopes, parseScopeString, resolveScopeVersion } from "../_shared/googleCalendarScopes.ts";

Deno.serve(async (req) => {
  // Return origin is only known after the state row is read; failures before
  // that land on the default platform host.
  let returnOrigin: string | null = null;
  let denied = false;
  const finish = (success: boolean, message: string) => {
    if (!success) console.warn(`callback finished: ${message}`);
    const status = success ? "success" : denied ? "denied" : "error";
    return new Response(null, {
      status: 302,
      headers: { Location: buildReturnUrl(returnOrigin, status), "Cache-Control": "no-store" },
    });
  };
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const stateParam = url.searchParams.get("state");
    const error = url.searchParams.get("error");

    if (error) {
      denied = error === "access_denied";
      return finish(false, "Erro ao conectar com o Google Calendar.");
    }

    if (!code || !stateParam) {
      return finish(false, "Parâmetros inválidos.");
    }

    const clientId = Deno.env.get("GOOGLE_CLIENT_ID")!;
    const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET")!;
    const redirectUri = `${Deno.env.get("SUPABASE_URL")}/functions/v1/google-calendar-callback`;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Atomic single-use consumption of the cryptographic state.
    const parsed = parseState(stateParam);
    if (!parsed) {
      console.error("callback rejected: malformed state");
      return finish(false, "Requisição de conexão inválida ou expirada.");
    }

    const { data: consumedUserId, error: consumeError } = await supabase.rpc("consume_google_oauth_state", {
      p_id: parsed.stateId,
      p_nonce_hash: await hashNonce(parsed.nonce),
    });

    if (consumeError || !consumedUserId) {
      console.error("callback rejected: state not consumable", consumeError?.message);
      return finish(false, "Requisição de conexão inválida ou expirada.");
    }
    const userId = consumedUserId as string;
    {
      const { data: st } = await supabase
        .from("google_oauth_states").select("redirect_origin").eq("id", parsed.stateId).maybeSingle();
      const o = normalizeOrigin(st?.redirect_origin);
      if (o && (await isAllowedReturnOrigin(supabase, o))) returnOrigin = o;
    }

    // Exchange code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Token exchange failed:", tokenData);
      return finish(false, "Falha ao obter token do Google.");
    }

    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

    // Fail-closed on the scope Google actually granted: without the events
    // scope the sync cannot work, so the credential is not stored at all.
    const grantedScopes = parseScopeString(tokenData.scope);
    if (!hasRequiredScopes(grantedScopes)) {
      console.error(`callback rejected: insufficient scope count=${grantedScopes.length}`);
      return finish(false, "Precisamos da permissão de eventos da agenda para sincronizar. Tente conectar novamente e mantenha a permissão marcada.");
    }

    // Reuse the stored refresh token when Google omits it on re-consent, so a
    // reconnect never downgrades an existing connection. Dual-read: the
    // encrypted column is used first, so this keeps working once the legacy
    // plaintext columns are cleared.
    const encKey = getTokenEncKey();
    // Encryption at rest is mandatory now that every stored connection is
    // encrypted-only: without the key we refuse the connection instead of
    // writing a readable credential.
    if (!encKey) {
      console.error("callback rejected: encryption key unavailable");
      return finish(false, "Serviço temporariamente indisponível. Tente conectar novamente em alguns minutos.");
    }

    const { data: existing } = await supabase
      .from("google_calendar_tokens")
      .select("refresh_token, refresh_token_enc, access_token_enc, token_enc_version")
      .eq("user_id", userId)
      .maybeSingle();

    const storedRefreshToken = existing ? await readTokenField(existing, "refresh_token", encKey) : null;
    const refreshToken: string | undefined = tokenData.refresh_token || storedRefreshToken || undefined;
    if (!refreshToken) {
      console.error("callback rejected: no refresh token available");
      return finish(false, "O Google não retornou permissão de acesso contínuo. Tente novamente.");
    }

    // Verified round-trip (encrypt -> decrypt -> exact compare) before any write.
    const tokenColumns = await buildVerifiedEncryptedColumns(
      { access_token: tokenData.access_token, refresh_token: refreshToken },
      encKey,
    );
    if (!tokenColumns) {
      console.error("callback rejected: token encryption verification failed");
      return finish(false, "Serviço temporariamente indisponível. Tente conectar novamente em alguns minutos.");
    }

    const { error: upsertError } = await supabase
      .from("google_calendar_tokens")
      .upsert({
        user_id: userId,
        ...tokenColumns,
        token_expires_at: expiresAt,
        sync_enabled: true,
        connection_state: "connected",
        granted_scopes: grantedScopes.join(" "),
        scopes_checked_at: new Date().toISOString(),
        oauth_scope_version: resolveScopeVersion(grantedScopes),
        last_auth_error: null,
        last_auth_error_at: null,
        sync_in_progress: false,
        sync_lock_at: null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });

    if (upsertError) {
      console.error("Upsert error:", upsertError);
      return finish(false, "Erro ao salvar credenciais.");
    }

    return finish(true, "Google Calendar conectado com sucesso!");
  } catch (err) {
    console.error("Callback error:", err);
    return finish(false, "Erro inesperado.");
  }
});

