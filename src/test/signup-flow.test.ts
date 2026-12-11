import { describe, expect, it } from "vitest";
import {
  SIGNUP_STEPS, canEnterSignupStep, firstStepWithErrors, isEmailVerified, verificationAfterEmailChange,
} from "@/lib/signupFlow";

const verified = { email: "maria@agencia.com.br", token: "t".repeat(64) };

describe("cadastro em cinco etapas", () => {
  it("tem as cinco etapas na ordem aprovada, com a senha por último", () => {
    expect(SIGNUP_STEPS.map((step) => step.title)).toEqual([
      "Seus dados iniciais", "Confirme seu e-mail", "Complete seus dados pessoais", "Dados da agência", "Crie sua senha",
    ]);
  });

  it("só avança além da confirmação com o e-mail confirmado", () => {
    expect(canEnterSignupStep(2, null, verified.email)).toBe(true);
    expect(canEnterSignupStep(3, null, verified.email)).toBe(false);
    expect(canEnterSignupStep(3, verified, " Maria@Agencia.com.br ")).toBe(true);
    expect(canEnterSignupStep(5, verified, "outra@agencia.com.br")).toBe(false);
  });

  it("invalida a confirmação quando o endereço é alterado", () => {
    expect(verificationAfterEmailChange(verified, "outra@agencia.com.br")).toBeNull();
    expect(verificationAfterEmailChange(verified, verified.email)).toBe(verified);
    expect(isEmailVerified(null, verified.email)).toBe(false);
  });

  it("leva a pessoa à primeira etapa com campo recusado", () => {
    expect(firstStepWithErrors({ cnpj: "CNPJ inválido", cpf: "CPF inválido" })).toBe(3);
    expect(firstStepWithErrors({ phone: "Telefone inválido", city: "Cidade é obrigatória" })).toBe(1);
    expect(firstStepWithErrors({})).toBeNull();
  });
});
