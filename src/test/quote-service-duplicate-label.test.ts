import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

// Exercise the editor's actual handler without a logged-in account or live writes.
const editor = readFileSync("src/pages/GerarOrcamento.tsx", "utf8");
const start = editor.indexOf("  const handleDuplicateService =");
const end = editor.indexOf("  const handleDuplicate =", start);
if (start < 0 || end < 0) throw new Error("Handler de duplicação não encontrado");
const handlerCode = ts.transpile(editor.slice(start, end), { target: ts.ScriptTarget.ES2020 });

function setup() {
  const addService = vi.fn().mockResolvedValue({ id: "new-service" });
  const toast = vi.fn();
  const duplicate = new Function("addService", "toast", `${handlerCode}; return handleDuplicateService;`)(addService, toast);
  return { addService, duplicate };
}

describe("duplicar serviço sem etiqueta automática", () => {
  it.each([undefined, null, ""])("não inventa Cópia quando a etiqueta é %s", async (label) => {
    const { addService, duplicate } = setup();
    await duplicate({ service_type: "hotel", option_label: label, amount: 100 });
    expect(addService).toHaveBeenCalledOnce();
    expect(addService.mock.calls[0][0].option_label).toBe(label ?? null);
  });

  it("preserva a etiqueta comercial sem acrescentar (cópia)", async () => {
    const { addService, duplicate } = setup();
    const source = {
      service_type: "hotel", option_label: "Com café da manhã", amount: 150,
      service_data: { hotel_name: "Hotel de teste", room: { type: "Duplo" } },
      description: "Tarifa flexível", image_url: "https://example.com/hotel.jpg",
      image_urls: ["https://example.com/hotel.jpg"], section_id: "section-1",
    };
    await duplicate(source);
    const saved = addService.mock.calls[0][0];
    expect(saved).toEqual(source);
    expect(saved.service_data).not.toBe(source.service_data);
    expect(saved.service_data.room).not.toBe(source.service_data.room);
  });
});