/** Contagem regressiva do teste grátis do cadastro (dias inteiros restantes). */
const DAY_MS = 24 * 60 * 60 * 1000;

/** A partir de quantos dias restantes a etiqueta passa para o tom de alerta. */
export const TRIAL_ENDING_SOON_DAYS = 5;

export interface TrialState {
  is_trial?: boolean | null;
  trial_ends_at?: string | null;
  trial_expired?: boolean | null;
}

/**
 * Dias restantes do teste: 30 no momento do cadastro, 1 no último dia.
 * `null` quando a conta não está em teste ou o teste já acabou.
 */
export function trialDaysLeft(state: TrialState | null | undefined, now: Date = new Date()): number | null {
  if (!state?.is_trial || state.trial_expired || !state.trial_ends_at) return null;
  const end = Date.parse(state.trial_ends_at);
  if (!Number.isFinite(end)) return null;
  const days = Math.ceil((end - now.getTime()) / DAY_MS);
  return days > 0 ? days : null;
}

export function trialCountdownLabel(days: number): string {
  if (days === 1) return "Último dia de teste grátis";
  return `Você ainda tem ${days} dias de teste`;
}
