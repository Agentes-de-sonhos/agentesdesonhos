import { render, screen, fireEvent, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DreamTripTestimonials } from "@/components/whitelabel/DreamTripTestimonials";

describe("Depoimentos da Dream Trip", () => {
  it("mostra quatro mensagens e o link para a página, sem avaliação Google", () => {
    render(<DreamTripTestimonials />);
    expect(screen.getAllByRole("button", { name: /Ampliar depoimento/ })).toHaveLength(4);
    expect(screen.getByRole("link", { name: "Ver todos os depoimentos" })).toHaveAttribute("href", "/depoimentos");
    expect(screen.queryByText(/Google|5 estrelas|nota média/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ampliar depoimento: O primeiro voo em família" }));
    const dialog = screen.getByRole("dialog", { name: "O primeiro voo em família" });
    expect(within(dialog).getByRole("img")).toHaveAttribute("src", "/dream-trip/depoimentos/primeiro-voo.webp");
    fireEvent.click(within(dialog).getByRole("button", { name: "Próximo" }));
    expect(within(dialog).getByRole("heading", { name: "Uma viagem a Vitória" })).toBeVisible();
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(within(dialog).getByRole("heading", { name: "O primeiro voo em família" })).toBeVisible();
    expect(within(dialog).getByText("Ler como texto")).toBeVisible();
  });
  it("mostra título principal e retorno na página de depoimentos", () => {
    render(<DreamTripTestimonials full />);
    expect(screen.getByRole("heading", { level: 1, name: "Histórias de quem viajou com a Dream Trip" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/#depoimentos");
  });
});
