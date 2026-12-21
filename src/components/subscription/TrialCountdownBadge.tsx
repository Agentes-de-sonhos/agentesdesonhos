import { Link } from "react-router-dom";
import { Clock } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { TRIAL_ENDING_SOON_DAYS, trialCountdownLabel, trialDaysLeft, type TrialState } from "@/lib/trialCountdown";
import { cn } from "@/lib/utils";

/** Etiqueta com os dias restantes do teste grátis; leva à tela de planos. */
export function TrialCountdownBadge({ variant = "toolbar" }: { variant?: "toolbar" | "greeting" }) {
  const { subscription, planInherited } = useSubscription();
  const days = planInherited ? null : trialDaysLeft(subscription as TrialState | null);
  if (days === null) return null;
  const endingSoon = days <= TRIAL_ENDING_SOON_DAYS;

  if (variant === "greeting") {
    return (
      <Link
        to="/planos"
        title="Ver planos e assinar"
        data-testid="trial-countdown-badge"
        className={cn(
          "mt-1.5 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium leading-tight text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          endingSoon
            ? "border-warning/30 bg-warning/10 hover:bg-warning/20"
            : "border-primary/20 bg-primary/5 hover:bg-primary/10",
        )}
      >
        <Clock className={cn("h-3.5 w-3.5 shrink-0", endingSoon ? "text-warning" : "text-primary")} aria-hidden="true" />
        <span className="min-w-0">{trialCountdownLabel(days)}</span>
      </Link>
    );
  }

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
