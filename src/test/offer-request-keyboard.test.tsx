import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { OfferRequestDialog } from "@/pages/whitelabel/AgencyOfferDetail";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import type { PublicOffer } from "@/lib/offers";

const info = { hostname: "www.immturismo.com.br" } as AgencyDomainInfo;
const offer = { status: "published", slug: "teste", title: "Férias em Itacaré" } as PublicOffer;

function Fixture() {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>Pedir cotação</button><OfferRequestDialog open={open} onOpenChange={setOpen} info={info} offer={offer} /></>;
}

describe("formulário de ofertas no celular", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("abre sem focar um teclado, mantém a sequência e devolve o foco ao fechar", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<Fixture />);
    const opener = screen.getByRole("button", { name: "Pedir cotação" });
    opener.focus();
    fireEvent.click(opener);
    const title = screen.getByRole("heading", { name: "Solicitar esta oferta" });
    await waitFor(() => expect(title).toHaveFocus());

    const name = screen.getByLabelText("Nome completo");
    name.focus();
    fireEvent.change(name, { target: { value: "Pessoa Teste" } });
    fireEvent.keyDown(name, { key: "Enter" });
    expect(screen.getByLabelText("WhatsApp com DDD")).toHaveFocus();
    expect(name).toHaveValue("Pessoa Teste");
    expect(screen.getByRole("button", { name: "Enviar solicitação" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar solicitação" }));
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("mantém o foco inicial no nome no desktop", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    render(<Fixture />);
    fireEvent.click(screen.getByRole("button", { name: "Pedir cotação" }));
    await waitFor(() => expect(screen.getByLabelText("Nome completo")).toHaveFocus());
  });
});
