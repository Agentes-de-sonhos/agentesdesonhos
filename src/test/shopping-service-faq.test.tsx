import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ShoppingServiceFaq } from "@/components/agencyServiceLandings/ShoppingServiceFaq";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

afterEach(cleanup);
const hostname = "www.shoppingviagens.com.br";
const info = { hostname, phone: "11955551234" } as AgencyDomainInfo;
const q = [["Como funciona?", "A agência prepara a proposta."]] as const;

describe("Dúvidas frequentes de serviços da Shopping", () => {
  it.each(["locação de carro", "seguro viagem"] as const)("supports accordions and prefilled WhatsApp questions about %s", (topic) => {
    render(<ShoppingServiceFaq hostname={hostname} info={info} questions={q} topic={topic} preview={false}/>);
    expect(screen.getByRole("region", {name:"Dúvidas frequentes"})).toHaveClass("bg-white");
    fireEvent.click(screen.getByRole("button", {name:"Como funciona?"}));
    expect(screen.getByText("A agência prepara a proposta.")).toBeVisible();
    expect(screen.getByRole("button", {name:"Enviar"})).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", {name:"Sua dúvida"}), {target:{value:"Como funciona com crianças?"}});
    const link = new URL(screen.getByRole("link", {name:"Enviar"}).getAttribute("href")!);
    expect(link.hostname).toBe("wa.me");
    expect(link.searchParams.get("text")).toBe(`Olá! Tenho uma dúvida sobre ${topic}:\n\nComo funciona com crianças?`);
  });
});
