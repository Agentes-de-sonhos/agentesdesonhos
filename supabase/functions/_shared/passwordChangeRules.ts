// Regras puras da troca obrigatória de senha da conta de agente.
// Sem imports: também é usado pelo app e pelos testes (src/test/must-change-password.test.tsx).

/** Chave em app_metadata (só o servidor grava) marcada quando o administrador define a senha. */
export const MUST_CHANGE_PASSWORD_KEY = "must_change_password";

export function mustChangePassword(appMetadata: unknown): boolean {
  return !!appMetadata && (appMetadata as Record<string, unknown>)[MUST_CHANGE_PASSWORD_KEY] === true;
}

export function securePasswordError(value: unknown): string | null {
  const password = typeof value === "string" ? value : "";
  if (password.length < 8) return "A senha deve ter no mínimo 8 caracteres";
  if (password.length > 72) return "A senha deve ter no máximo 72 caracteres";
  if (!/[a-zA-Z]/.test(password)) return "A senha deve conter pelo menos 1 letra";
  if (!/[0-9]/.test(password)) return "A senha deve conter pelo menos 1 número";
  return null;
}
