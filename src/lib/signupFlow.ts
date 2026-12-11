// Regras de navegação do cadastro de agentes em cinco etapas (sem React).

export const SIGNUP_STEPS = [
  { id: 1, title: "Seus dados iniciais", short: "Dados iniciais" },
  { id: 2, title: "Confirme seu e-mail", short: "E-mail" },
  { id: 3, title: "Complete seus dados pessoais", short: "Dados pessoais" },
  { id: 4, title: "Dados da agência", short: "Agência" },
  { id: 5, title: "Crie sua senha", short: "Senha" },
] as const;

export type SignupVerification = { email: string; token: string };

export const normalizeSignupEmail = (value: string): string => value.trim().toLowerCase();

/** A confirmação só vale para o endereço exato que recebeu o código. */
export function isEmailVerified(verification: SignupVerification | null, email: string): boolean {
  return !!verification && verification.email === normalizeSignupEmail(email);
}

/** Trocar o endereço descarta a confirmação anterior. */
export function verificationAfterEmailChange(
  verification: SignupVerification | null,
  email: string,
): SignupVerification | null {
  return isEmailVerified(verification, email) ? verification : null;
}

const FIELD_STEP: Record<string, number> = {
  name: 1, email: 1, phone: 1,
  cpf: 3,
  agency_name: 4, cnpj: 4, zip_code: 4, street: 4, address_number: 4, neighborhood: 4, city: 4, state: 4,
  password: 5,
};

export const signupFieldStep = (field: string): number | null => FIELD_STEP[field] ?? null;

/** Primeira etapa que tem um campo recusado pelo servidor. */
export function firstStepWithErrors(fields: Record<string, string> | undefined): number | null {
  const steps = Object.keys(fields ?? {}).map(signupFieldStep).filter((step): step is number => step !== null);
  return steps.length ? Math.min(...steps) : null;
}

/** Só avança para os dados pessoais em diante com o e-mail confirmado. */
export function canEnterSignupStep(step: number, verification: SignupVerification | null, email: string): boolean {
  return step <= 2 || isEmailVerified(verification, email);
}
