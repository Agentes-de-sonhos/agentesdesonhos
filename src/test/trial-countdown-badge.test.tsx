import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TrialCountdownBadge } from "@/components/subscription/TrialCountdownBadge";

const state = vi.hoisted(() => ({ subscription: null as unknown, planInherited: false }));
vi.mock("@/hooks/useSubscription", () => ({ useSubscription: () => state }));

const inDays = (days: number) => new Date(Date.now() + days * 86400000 - 60000).toISOString();
const show = () => render(<MemoryRouter><TrialCountdownBadge /></MemoryRouter>);

describe("etiqueta do teste grátis", () => {
  it("mostra os dias restantes e leva aos planos", () => {
    state.subscription = { is_trial: true, trial_ends_at: inDays(27), trial_expired: false };
    show();
    const badge = screen.getByRole("link", { name: "Você ainda tem 27 dias de teste" });
    expect(badge.getAttribute("href")).toBe("/planos");
  });
  it("não aparece para quem não está em teste", () => {
    state.subscription = { is_trial: false, trial_ends_at: null, trial_expired: false };
    show();
    expect(screen.queryByTestId("trial-countdown-badge")).toBeNull();
  });
});
