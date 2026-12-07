import { describe, expect, it } from "vitest";
import { trialCountdownLabel, trialDaysLeft } from "@/lib/trialCountdown";

const start = new Date("2026-12-07T14:00:00Z");
const end = new Date(start.getTime() + 30 * 86400000).toISOString();
const trial = { is_trial: true, trial_ends_at: end, trial_expired: false };
const after = (days: number, hours = 0) => new Date(start.getTime() + days * 86400000 + hours * 3600000);

describe("contagem regressiva do teste grátis", () => {
  it("conta de 30 até o último dia", () => {
    expect(trialDaysLeft(trial, start)).toBe(30);
    expect(trialDaysLeft(trial, after(3, 1))).toBe(27);
    expect(trialDaysLeft(trial, after(29, 1))).toBe(1);
  });
  it("some quando o teste acaba, expira ou a conta não está em teste", () => {
    expect(trialDaysLeft(trial, after(30))).toBeNull();
    expect(trialDaysLeft({ ...trial, trial_expired: true }, start)).toBeNull();
    expect(trialDaysLeft({ ...trial, is_trial: false }, start)).toBeNull();
    expect(trialDaysLeft(null, start)).toBeNull();
  });
  it("mostra o texto aprovado", () => {
    expect(trialCountdownLabel(27)).toBe("Você ainda tem 27 dias de teste");
    expect(trialCountdownLabel(1)).toBe("Último dia de teste grátis");
  });
});
