import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CadasturSeal, cadasturCertificateFor } from "@/components/whitelabel/CadasturSeal";

afterEach(cleanup);
describe("certificado Cadastur da Shopping Viagens", () => {
  it.each(["shoppingviagens.com.br", "www.shoppingviagens.com.br"])("abre o certificado correto em %s", (hostname) => {
    render(<CadasturSeal hostname={hostname} className="h-7" />);
    fireEvent.click(screen.getByRole("button", { name: "Ver certificado Cadastur" }));
    expect(screen.getByRole("img", { name: "Certificado Cadastur da Shopping Viagens" })).toHaveAttribute("src", "/shopping-viagens/certificado-cadastur.webp");
    expect(cadasturCertificateFor(hostname)?.validityLabel).toBe("07/12/2025 a 07/12/2027");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("não associa o certificado a outras agências ou a hosts parecidos", () => {
    expect(cadasturCertificateFor("www.shoppingviagens.com.br.example.com")).toBeNull();
    expect(cadasturCertificateFor("www.innovati.tur.br")?.agency).toBe("Innovati Travel");
  });
});
