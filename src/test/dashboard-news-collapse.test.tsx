import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CuratedNewsFeed } from "@/components/dashboard/CuratedNewsFeed";

vi.mock("@/hooks/useNewsHighlights", () => ({
  useNewsHighlights: () => ({ data: { featured: null, top5: [] }, isLoading: false, isError: false }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
afterEach(cleanup);

function mount() {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><CuratedNewsFeed /></MemoryRouter></QueryClientProvider>);
  const toggle = screen.getByRole("button", { name: "Expandir Notícias do Trade" });
  const regionId = toggle.getAttribute("aria-controls");
  if (!regionId) throw new Error("Missing controlled region");
  const region = document.getElementById(regionId);
  if (!region) throw new Error("Missing news region");
  return { toggle, region };
}

describe("Dashboard news expansion", () => {
  it("starts collapsed", () => {
    const { toggle, region } = mount();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(region).not.toBeVisible();
  });
  it("opens from the collapsed card and only closes with the arrow", () => {
    const { toggle, region } = mount();
    fireEvent.click(screen.getByRole("heading", { level: 2 }));
    expect(region).toBeVisible();
    fireEvent.click(screen.getByRole("heading", { level: 2 }));
    expect(region).toBeVisible();
    fireEvent.click(toggle);
    expect(region).not.toBeVisible();
  });
  it("opens from empty card space", () => {
    const { region } = mount();
    const card = region.parentElement?.parentElement;
    if (!card) throw new Error("Missing card");
    fireEvent.click(card);
    expect(region).toBeVisible();
  });
  it("keeps the all-news link independent of expansion", () => {
    const { toggle, region } = mount();
    fireEvent.click(screen.getByRole("link", { name: "Ver todas as notícias" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(region).not.toBeVisible();
  });
});