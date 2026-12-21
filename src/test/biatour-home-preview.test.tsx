import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
const gate = vi.hoisted(() => ({ allowed: true }));
vi.mock("@/lib/adsBriefingPreview", () => ({ isCompletePresentationHost: () => gate.allowed }));
vi.mock("@/pages/NotFound", () => ({ default: () => <div>Prévia indisponível</div> }));
import BiatourHomePreview from "@/pages/adsPreview/BiatourHomePreview";
afterEach(() => { cleanup(); gate.allowed = true; });
describe("Biatour homepage-only presentation", () => {
  it("never displays the presentation on a non-approved host", () => {
    gate.allowed = false;
    render(<MemoryRouter><BiatourHomePreview /></MemoryRouter>);
    expect(screen.getByText("Prévia indisponível")).toBeInTheDocument();
    expect(screen.queryByTestId("biatour-home")).not.toBeInTheDocument();
  });
  it("keeps contact actions local without sending a request", () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    render(<MemoryRouter><BiatourHomePreview /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Falar com a Biatour" }));
    expect(screen.getByRole("status")).toHaveTextContent("os pedidos e cadastros ainda não estão ativados");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
