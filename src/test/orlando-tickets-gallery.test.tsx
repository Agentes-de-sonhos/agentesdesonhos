import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OrlandoTicketsSection } from "@/components/orlando/OrlandoTicketsSection";
import { OrlandoEditorialGallery } from "@/components/orlando/OrlandoEditorialGallery";

const { submit } = vi.hoisted(() => ({ submit: vi.fn().mockResolvedValue({ success: true }) }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({
  useAgencySiteRequest: () => ({ submit, state: "idle", error: null }),
}));
beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Galeria editorial da página de ingressos", () => {
  it("mostra nove fotos na ordem aprovada no formato do banner principal", () => {
    render(<OrlandoEditorialGallery hostname="destinoscomaju.com.br" />);
    const gallery = screen.getByRole("region", { name: "Parques e experiências em Orlando" });
    const names = [
      "Walt Disney World Resort", "Universal Orlando Resort", "United Parks & Resorts",
      "LEGOLAND Florida Resort", "Kennedy Space Center", "ICON Park",
      "Cirque du Soleil — Drawn to Life", "Blue Man Group Orlando", "Orlando Magic",
    ];
    const dots = within(gallery).getAllByRole("button", { name: /^Ver / });
    expect(dots.map((d) => d.getAttribute("aria-label"))).toEqual(names.map((n) => `Ver ${n}`));
    const photos = within(gallery).getAllByRole("img", { hidden: true });
    expect(photos).toHaveLength(9);
    for (const photo of photos) {
      expect(photo.getAttribute("src")).toMatch(/^\/__l5e\/assets-v1\//);
      expect(photo.getAttribute("alt")?.length).toBeGreaterThan(20);
    }
    expect(within(gallery).getByRole("heading", { level: 2 }).textContent).toBe(names[0]);
    fireEvent.click(within(gallery).getByRole("button", { name: "Próxima experiência" }));
    expect(within(gallery).getByRole("heading", { level: 2 }).textContent).toBe(names[1]);
    expect(within(gallery).queryByRole("link")).toBeNull();
  });

  it.each(["innovati.tur.br", "www.innovati.tur.br"])("exibe as nove imagens na Innovati em %s", (hostname) => {
    render(<OrlandoEditorialGallery hostname={hostname} />);
    expect(screen.getAllByRole("img", { hidden: true })).toHaveLength(9);
    const gallery = screen.getByRole("region", { name: "Parques e experiências em Orlando" });
    expect(gallery.querySelector('[data-gallery-scrim="localized-desktop"]')).toBeInTheDocument();
  });

  it.each(["bagagemnamao.com.br", "www.bagagemnamao.com.br"])("habilita a galeria clara na Bagagem em %s", (hostname) => {
    render(<OrlandoEditorialGallery hostname={hostname} />);
    const gallery = screen.getByRole("region", { name: "Parques e experiências em Orlando" });
    expect(within(gallery).getAllByRole("img", { hidden: true })).toHaveLength(9);
    expect(gallery.querySelector('[data-gallery-scrim="localized-desktop"]')).toBeInTheDocument();
    expect(gallery.querySelector(".bg-gradient-to-r")).not.toBeInTheDocument();
    const second = within(gallery).getByRole("button", { name: "Próxima experiência" });
    fireEvent.click(second);
    expect(within(gallery).getByRole("heading", { name: "Universal Orlando Resort" })).toBeInTheDocument();
  });

  it("exibe a galeria e os três destinos do fluxo de ingressos da Shopping Viagens", () => {
    render(<><OrlandoEditorialGallery hostname="www.shoppingviagens.com.br" /><OrlandoTicketsSection hostname="www.shoppingviagens.com.br" /></>);
    const gallery = screen.getByRole("region", { name: "Parques e experiências em Orlando" });
    expect(within(gallery).getAllByRole("img", { hidden: true })).toHaveLength(9);
    for (const path of ["/disney", "/universal", "/ingressos-orlando"]) {
      expect(document.querySelector(`#ingressos-orlando a[href="${path}"]`)).not.toBeNull();
    }
  });

  it("aceita www mas não outros tenants", () => {
    const { rerender } = render(<OrlandoEditorialGallery hostname="www.destinoscomaju.com.br" />);
    expect(screen.getAllByRole("img", { hidden: true })).toHaveLength(9);
    for (const hostname of ["paraisoviagens.com", "casanovatur.demo.local", "localhost"]) {
      rerender(<OrlandoEditorialGallery hostname={hostname} />);
      expect(screen.queryByRole("region")).toBeNull();
    }
  });

  it("preserva validação, seleção, navegação e payload das quatro etapas", async () => {
    render(<OrlandoTicketsSection hostname="destinoscomaju.com.br" mode="page" />);
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Informe as datas de chegada e saída.");
    fireEvent.click(screen.getByRole("button", { name: "Ainda não sei" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByText("Etapa 2 de 4")).toBeInTheDocument();
    const magicCard = screen.getByText("Magic Kingdom Park").closest("article");
    if (!magicCard) throw new Error("Magic Kingdom card missing");
    fireEvent.click(within(magicCard).getByRole("button", { name: /^Selecionar$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByText("Etapa 3 de 4")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByText("Etapa 4 de 4")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Solicitar meu orçamento de ingressos" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Informe seu nome.");
    fireEvent.change(screen.getByLabelText("Seu nome"), { target: { value: "Teste Galeria" } });
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "11999999999" } });
    fireEvent.click(screen.getByRole("button", { name: "Solicitar meu orçamento de ingressos" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Autorize o contato para enviar.");
    fireEvent.click(screen.getByRole("checkbox", { name: /Autorizo a agência/ }));
    fireEvent.click(screen.getByRole("button", { name: "Solicitar meu orçamento de ingressos" }));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({
      service_key: "ingressos", consent: true,
      details: expect.objectContaining({ experiencias_ids: "magic-kingdom", adultos: "2" }),
    }));
  });
});