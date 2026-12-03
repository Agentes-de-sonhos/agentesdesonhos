import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Link, MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { useOfferCardScroll, useOfferDetailScroll } from "@/components/offers/useOfferScroll";

function Card() {
  const href = "/ofertas/santiago";
  const scroll = useOfferCardScroll(href);
  return <Link to={href} {...scroll}>Santiago</Link>;
}
function Detail({ loading = false }: { loading?: boolean }) {
  useOfferDetailScroll(loading);
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Voltar</button>;
}

afterEach(() => vi.restoreAllMocks());

describe("public offer navigation", () => {
  it.each(["/", "/ofertas"])("resets scroll on entry from %s and returns to the card on back", async path => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
    rect.mockReturnValue({ top: 250 } as DOMRect);
    render(<MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/" element={<Card />} /><Route path="/ofertas" element={<Card />} />
        <Route path="/ofertas/:slug" element={<Detail />} /></Routes>
    </MemoryRouter>);
    fireEvent.click(screen.getByRole("link", { name: "Santiago" }));
    expect(scroll).toHaveBeenLastCalledWith({ top: 0, behavior: "instant" });
    rect.mockReturnValue({ top: 3800 } as DOMRect);
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    await waitFor(() => expect(scroll).toHaveBeenLastCalledWith({ top: 3550, behavior: "instant" }));
  });
  it("resets a direct entry and reasserts after content loads, not on ordinary rerenders", () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const app = (loading: boolean) => <MemoryRouter initialEntries={["/ofertas/santiago"]}>
      <Detail loading={loading} />
    </MemoryRouter>;
    const { rerender } = render(app(true));
    expect(scroll).toHaveBeenCalledTimes(1);
    act(() => rerender(app(false)));
    expect(scroll).toHaveBeenCalledTimes(2);
    act(() => rerender(app(false)));
    expect(scroll).toHaveBeenCalledTimes(2);
  });
});
