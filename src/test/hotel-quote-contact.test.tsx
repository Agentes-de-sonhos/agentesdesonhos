import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HotelQuoteBox } from "@/components/hotel-page/HotelQuoteBox";

function openQuote() {
  const onSubmit = vi.fn(async () => {});
  render(<HotelQuoteBox hotelSlug="dockside" hotelName="Universal Endless Summer Resort – Dockside Inn and Suites" onSubmit={onSubmit} />);
  fireEvent.change(screen.getByLabelText("Entrada"), { target: { value: "2099-12-01" } });
  fireEvent.change(screen.getByLabelText("Saída"), { target: { value: "2099-12-08" } });
  fireEvent.click(screen.getByRole("button", { name: "Solicitar orçamento" }));
  expect(screen.getByRole("dialog", { name: "Quase lá!" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Cliente Teste" } });
  return { onSubmit, confirm: () => fireEvent.click(screen.getByRole("button", { name: "Confirmar solicitação" })), consent: () => fireEvent.click(screen.getByRole("checkbox")) };
}

describe("contato no orçamento público de hotéis", () => {
  it("aceita apenas e-mail válido e mantém o consentimento obrigatório", async () => {
    const { onSubmit, confirm, consent } = openQuote();
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "cliente@example.test" } });
    confirm();
    expect(screen.getByText("Autorize o contato para enviar.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    consent();
    confirm();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      contact: { name: "Cliente Teste", whatsapp: "", email: "cliente@example.test" },
    })));
  });

  it("aplica máscara ao celular colado com +55 e aceita sem e-mail", async () => {
    const { onSubmit, confirm, consent } = openQuote();
    const whatsapp = screen.getByLabelText("WhatsApp");
    fireEvent.change(whatsapp, { target: { value: "+55 11 90000-1234" } });
    expect(whatsapp).toHaveValue("(11) 90000-1234");
    consent();
    confirm();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      contact: { name: "Cliente Teste", whatsapp: "(11) 90000-1234", email: "" },
    })));
  });

  it("exige ao menos um contato e valida todos os contatos preenchidos", () => {
    const { onSubmit, confirm, consent } = openQuote();
    consent();
    confirm();
    expect(screen.getByRole("alert")).toHaveTextContent("Informe seu WhatsApp ou e-mail para contato.");
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "1199" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "cliente" } });
    confirm();
    expect(screen.getByText("Informe um WhatsApp válido com DDD.")).toBeInTheDocument();
    expect(screen.getByText("Informe um e-mail válido.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
