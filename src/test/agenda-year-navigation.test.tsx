import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const years: number[] = [];
vi.mock("@/hooks/useAgenda", () => ({
  useAgenda: (year: number) => {
    years.push(year);
    return {
      allEvents: [], customEventTypes: [], allEventTypes: [], hiddenTypes: [], isLoading: false,
      highlightedEventIds: new Set(), getFollowupEvents: () => [], teamTripsEnabled: false, teamTripsError: false,
    };
  },
}));
vi.mock("@/components/layout/DashboardLayout", () => ({ DashboardLayout: ({ children }: any) => <div>{children}</div> }));
vi.mock("@/components/layout/PageHeader", () => ({ PageHeader: () => null }));
vi.mock("@/components/agenda/GoogleCalendarSyncButton", () => ({ GoogleCalendarSyncButton: () => null }));
vi.mock("@/components/agenda/EventModal", () => ({ EventModal: () => null }));
import Agenda from "@/pages/Agenda";

const open = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <Agenda />
      </QueryClientProvider>
    </MemoryRouter>,
  );

describe("Agenda: ano consultado acompanha a data exibida", () => {
  beforeEach(() => {
    years.length = 0;
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 21, 12));
  });
  afterEach(() => vi.useRealTimers());

  it("avançar de dezembro de 2026 para janeiro passa a consultar 2027 e Hoje volta para 2026", () => {
    open();
    expect(years.at(-1)).toBe(2026);
    fireEvent.click(screen.getByText("Hoje").nextElementSibling!);
    expect(screen.getByText(/janeiro 2027/i)).toBeTruthy();
    expect(years.at(-1)).toBe(2027);
    fireEvent.click(screen.getByText("Hoje"));
    expect(years.at(-1)).toBe(2026);
  });

  it("trocar o ano na visão anual leva o mês junto para o mesmo ano", () => {
    localStorage.setItem("agenda-view-mode", "year");
    open();
    fireEvent.click(screen.getByText("2026").nextElementSibling!);
    expect(years.at(-1)).toBe(2027);
    fireEvent.click(screen.getByText("Mês"));
    expect(screen.getByText(/dezembro 2027/i)).toBeTruthy();
  });
});
