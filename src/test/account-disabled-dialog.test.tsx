import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { AccountDisabledDialog } from "@/components/auth/AccountDisabledDialog";

afterEach(cleanup);
function Fixture() {
  const [notice, setNotice] = useState<string | null>("<b>Seu aviso</b>\nSegunda linha.");
  return <><p>Tela de login</p><AccountDisabledDialog notice={notice} onClose={() => setNotice(null)} /></>;
}

describe("modal de acesso desativado", () => {
  it("mostra somente o texto e oferece o X acessível no topo", () => {
    render(<Fixture />);
    const dialog = screen.getByRole("dialog", { name: "Acesso desativado" });
    expect(dialog.textContent).toContain("<b>Seu aviso</b>");
    expect(dialog.querySelector("b")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Tela de login")).toBeVisible();
  });
  it("permite fechar pelo teclado sem sair da tela de login", () => {
    render(<Fixture />);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Tela de login")).toBeVisible();
  });
});
