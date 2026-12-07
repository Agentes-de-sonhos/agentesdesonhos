import { Link } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { TRIAL_ENDING_SOON_DAYS, trialCountdownLabel, trialDaysLeft, type TrialState } from "@/lib/trialCountdown";
import { cn } from "@/lib/utils";

/** Etiqueta com os dias restantes do teste grátis; leva à tela de planos. */
export function TrialCountdownBadge() {
  const { subscription, planInherited } = useSubscription();
  const days = planInherited ? null : trialDaysLeft(subscription as TrialState | null);
  if (days === null) return null;
  const endingSoon = days <= TRIAL_ENDING_SOON_DAYS;

  return (
    <Link
      to="/planos"
      title="Ver planos e assinar"
      data-testid="trial-countdown-badge"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background transition-shadow",
        endingSoon
          ? "border-warning shadow-[0_0_14px_hsl(var(--warning)/0.7)] hover:shadow-[0_0_22px_hsl(var(--warning)/0.9)]"
          : "border-primary shadow-[0_0_14px_hsl(var(--primary)/0.55)] hover:shadow-[0_0_22px_hsl(var(--primary)/0.8)]",
      )}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-75", endingSoon ? "bg-warning" : "bg-primary")} />
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", endingSoon ? "bg-warning" : "bg-primary")} />
      </span>
      {trialCountdownLabel(days)}
    </Link>
  );
}
