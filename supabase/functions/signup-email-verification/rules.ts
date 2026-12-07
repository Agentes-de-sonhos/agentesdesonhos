// Regras puras do cadastro de agentes com e-mail verificado por código.
// Sem imports: também é exercitado pelos testes do app (src/test/signup-rules.test.ts).

export const CODE_LENGTH = 6;
export const CODE_TTL_MINUTES = 10;
export const MAX_CODE_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;
export const TOKEN_TTL_MINUTES = 60;

// Todo cadastro feito por este fluxo começa em teste grátis com acesso completo.
export const TRIAL_DAYS = 30;
export const TRIAL_PLAN = "ads_essencial_gestao_equipe";

export const onlyDigits = (value: unknown): string => String(value ?? "").replace(/\D/g, "");

export const normalizeEmail = (value: unknown): string => String(value ?? "").trim().toLowerCase();

export function isValidEmail(value: unknown): boolean {
  const email = normalizeEmail(value);
  return email.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidCPF(value: unknown): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (const size of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < size; i++) sum += Number(cpf[i]) * (size + 1 - i);
    let digit = (sum * 10) % 11;
    if (digit >= 10) digit = 0;
    if (digit !== Number(cpf[size])) return false;
  }
  return true;
}

export function isValidCNPJ(value: unknown): boolean {
  const cnpj = onlyDigits(value);
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
  const weights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (const size of [12, 13]) {
    const w = weights.slice(13 - size);
    let sum = 0;
    for (let i = 0; i < size; i++) sum += Number(cnpj[i]) * w[i];
    const rest = sum % 11;
    const digit = rest < 2 ? 0 : 11 - rest;
    if (digit !== Number(cnpj[size])) return false;
  }
  return true;
}

export function passwordError(value: unknown): string | null {
  const password = typeof value === "string" ? value : "";
  if (password.length < 8) return "Senha deve ter no mínimo 8 caracteres";
  if (password.length > 72) return "Senha deve ter no máximo 72 caracteres";
  if (!/[a-zA-Z]/.test(password)) return "Senha deve conter pelo menos 1 letra";
  if (!/[0-9]/.test(password)) return "Senha deve conter pelo menos 1 número";
  return null;
}

export type CodeRow = { attempts: number; expires_at: string; verified_at: string | null };

/** Estado de um código antes de comparar o valor digitado. */
export function codeState(row: CodeRow | null, now: Date): "missing" | "expired" | "locked" | "ok" {
  if (!row || row.verified_at) return "missing";
  if (new Date(row.expires_at).getTime() <= now.getTime()) return "expired";
  if (row.attempts >= MAX_CODE_ATTEMPTS) return "locked";
  return "ok";
}

export type SignupProfile = {
  name: string; phone: string; cpf: string;
  agency_name: string; cnpj: string; zip_code: string; street: string;
  address_number: string; neighborhood: string; city: string; state: string;
};

const text = (value: unknown) => String(value ?? "").trim();

/** Dados pessoais e da agência são todos obrigatórios. Devolve os valores já normalizados. */
export function validateSignupProfile(input: Record<string, unknown>):
  | { ok: true; data: SignupProfile }
  | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const data: SignupProfile = {
    name: text(input.name),
    phone: onlyDigits(input.phone),
    cpf: onlyDigits(input.cpf),
    agency_name: text(input.agency_name),
    cnpj: onlyDigits(input.cnpj),
    zip_code: onlyDigits(input.zip_code),
    street: text(input.street),
    address_number: text(input.address_number),
    neighborhood: text(input.neighborhood),
    city: text(input.city),
    state: text(input.state).toUpperCase(),
  };
  if (data.name.length < 2 || data.name.length > 100) errors.name = "Nome completo é obrigatório";
  if (data.phone.length < 10 || data.phone.length > 11) errors.phone = "Telefone inválido";
  if (!isValidCPF(data.cpf)) errors.cpf = "CPF inválido";
  if (data.agency_name.length < 2 || data.agency_name.length > 100) errors.agency_name = "Nome da agência é obrigatório";
  if (!isValidCNPJ(data.cnpj)) errors.cnpj = "CNPJ inválido";
  if (data.zip_code.length !== 8) errors.zip_code = "CEP inválido";
  if (data.street.length < 2 || data.street.length > 200) errors.street = "Rua é obrigatória";
  if (data.address_number.length < 1 || data.address_number.length > 20) errors.address_number = "Número é obrigatório";
  if (data.neighborhood.length < 2 || data.neighborhood.length > 100) errors.neighborhood = "Bairro é obrigatório";
  if (data.city.length < 2 || data.city.length > 100) errors.city = "Cidade é obrigatória";
  if (!/^[A-Z]{2}$/.test(data.state)) errors.state = "Estado deve ter 2 letras";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
