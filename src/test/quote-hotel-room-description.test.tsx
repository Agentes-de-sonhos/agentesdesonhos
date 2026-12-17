import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Editor } from "@tiptap/core";
import { ServiceForm } from "@/components/quote/ServiceForms";
import { TooltipProvider } from "@/components/ui/tooltip";
import { hotelRoomDescriptionToPdfHtml, isRichHotelRoomDescription } from "@/lib/quoteHotelRoomDescription";

const invoke = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "fictional-user" } }) }));
vi.mock("@/lib/pdfText", () => ({ extractPdfText: vi.fn() }));

const oldNotes = "Vista mar & espaço reservado\nUma nova linha com <em>texto literal</em>.";
const room = { room_type: "Duplo", quantity: 1, adults: 2, children: 0, unit_price: 400 };
const initial = { amount: 400, description: "Descrição do hotel existente", service_data: {
  hotel_name: "Hotel de teste", city: "São Paulo", meal_plan: "breakfast", check_in: "2027-01-10", check_out: "2027-01-12",
} };

function renderHotel(rooms: object[]) {
  const save = vi.fn();
  render(<TooltipProvider><QueryClientProvider client={new QueryClient()}><ServiceForm
    serviceType="hotel" onSubmit={save} onCancel={() => {}} isLoading={false}
    initialData={{ ...initial, service_data: { ...initial.service_data, rooms } }}
  /></QueryClientProvider></TooltipProvider>);
  return save;
}

beforeEach(() => invoke.mockResolvedValue({ data: null, error: null }));

describe("descrição do quarto em orçamentos de hospedagem", () => {
  it("carrega o texto antigo sem interpretá-lo como HTML nem converter no salvamento", async () => {
    const save = renderHotel([{ ...room, notes: oldNotes }]);
    const field = await screen.findByRole("textbox", { name: "Descrição do quarto" });
    expect(field.textContent).toContain("<em>texto literal</em>");
    expect(field.querySelector("em")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Salvar/ }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].rooms[0].notes).toBe(oldNotes);
    expect(save.mock.calls[0][0].rooms[0]).not.toHaveProperty("notes_format");
    expect(save.mock.calls[0][3]).toBe(initial.description);
  });

  it("salva formatação no mesmo campo de cada quarto, sem alterar os demais", async () => {
    const save = renderHotel([{ ...room, notes: oldNotes }, { ...room, room_type: "Suíte" }]);
    const editors = await screen.findAllByRole("textbox", { name: "Descrição do quarto" });
    const field = editors[1] as HTMLElement & { editor: Editor };
    const content = "<p>Quarto com <strong>vista mar</strong></p><ul><li><p>Varanda</p></li></ul>";
    act(() => { field.editor.commands.setContent(content); });
    expect(field.querySelector("strong")?.textContent).toBe("vista mar");
    fireEvent.click(screen.getByRole("button", { name: /Salvar/ }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].rooms).toEqual([
      expect.objectContaining({ notes: oldNotes }),
      expect.objectContaining({ notes: expect.stringContaining(content), notes_format: "rich" }),
    ]);
    expect(save.mock.calls[0][0].rooms[0]).not.toHaveProperty("notes_format");
  });

  it("reabre uma descrição rica e a gera no PDF sem tags inseguras", async () => {
    const notes = "<p><strong>Varanda</strong> com vista</p>";
    renderHotel([{ ...room, notes, notes_format: "rich" }]);
    const field = await screen.findByRole("textbox", { name: "Descrição do quarto" });
    expect(field.querySelector("strong")?.textContent).toBe("Varanda");

    expect(isRichHotelRoomDescription({ notes })).toBe(false);
    expect(hotelRoomDescriptionToPdfHtml({ notes })).toBe("&lt;p&gt;&lt;strong&gt;Varanda&lt;/strong&gt; com vista&lt;/p&gt;");
    expect(hotelRoomDescriptionToPdfHtml({ notes, notes_format: "rich" })).toBe(notes);
    const result = hotelRoomDescriptionToPdfHtml({ notes: '<p><strong>Varanda</strong><img src="/quarto.jpg" onerror="alert(1)"></p>', notes_format: "rich" });
    expect(result).toContain("<strong>Varanda</strong>");
    expect(result).not.toContain("onerror");
  });
});
