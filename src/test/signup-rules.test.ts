import { describe, expect, it } from "vitest";
import {
  MAX_CODE_ATTEMPTS, TRIAL_DAYS, TRIAL_PLAN, codeState, isValidCNPJ, isValidCPF, passwordError, validateSignupProfile,
} from "../../supabase/functions/signup-email-verification/rules";
import { AI_LIMITS, PLAN_FEATURES, type SubscriptionPlan } from "@/types/subscription";

const complete = {
  name: "Maria Souza", phone: "(11) 98285-3937", cpf: "529.982.247-25",
  agency_name: "Agência Teste", cnpj: "11.222.333/0001-81", zip_code: "01310-100",
  street: "Av. Paulista", address_number: "1000", neighborhood: "Bela Vista", city: "São Paulo", state: "sp",
};

describe("cadastro de agente", () => {
  it("aceita o cadastro com todos os dados pessoais e da agência", () => {
    const result = validateSignupProfile(complete);
    expect(result).toMatchObject({ ok: true, data: { cpf: "52998224725", cnpj: "11222333000181", state: "SP" } });
  });

  it.each(Object.keys(complete))("recusa o cadastro sem %s", (field) => {
    const result = validateSignupProfile({ ...complete, [field]: "" });
    expect(result.ok).toBe(false);
    expect(Object.keys("errors" in result ? result.errors : {})).toEqual([field]);
  });

  it("recusa CPF e CNPJ com dígitos falsos", () => {
    expect(isValidCPF("529.982.247-26")).toBe(false);
    expect(isValidCPF("111.111.111-11")).toBe(false);
    expect(isValidCNPJ("11.222.333/0001-82")).toBe(false);
  });

  it("código vale só dentro do prazo e até o limite de tentativas", () => {
    const now = new Date("2026-12-07T12:00:00Z");
    const valid = { attempts: 0, expires_at: "2026-12-07T12:05:00Z", verified_at: null };
    expect(codeState(valid, now)).toBe("ok");
    expect(codeState({ ...valid, expires_at: "2026-12-07T11:59:59Z" }, now)).toBe("expired");
    expect(codeState({ ...valid, attempts: MAX_CODE_ATTEMPTS }, now)).toBe("locked");
    expect(codeState({ ...valid, verified_at: "2026-12-07T11:58:00Z" }, now)).toBe("missing");
    expect(codeState(null, now)).toBe("missing");
  });

  it("cadastro dá 30 dias de teste grátis com acesso completo", () => {
    expect(TRIAL_DAYS).toBe(30);
    const trial = PLAN_FEATURES[TRIAL_PLAN as SubscriptionPlan];
    for (const features of Object.values(PLAN_FEATURES)) {
      for (const feature of features) expect(trial).toContain(feature);
    }
    expect(AI_LIMITS[TRIAL_PLAN as SubscriptionPlan]).toBeGreaterThan(0);
  });

  it("senha exige 8 caracteres com letra e número", () => {
    expect(passwordError("abc12345")).toBeNull();
    expect(passwordError("abc1234")).not.toBeNull();
    expect(passwordError("abcdefgh")).not.toBeNull();
    expect(passwordError("12345678")).not.toBeNull();
  });
});
