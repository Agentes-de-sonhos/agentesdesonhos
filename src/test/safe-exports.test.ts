import { describe, expect, it } from "vitest";
import { csvCellText } from "@/lib/csvSafe";
import { escapeHtml, sanitizePrintDocument, sanitizePrintFragment } from "@/lib/printHtml";
import { winnersToCsv } from "@/lib/raffle/export";
import { buildTripPdfHtml } from "@/components/trip/TripPDF";

describe("planilhas exportadas não executam fórmulas", () => {
  it("neutraliza textos que o Excel calcularia", () => {
    expect(csvCellText("=HYPERLINK(\"http://x\")")).toBe("'=HYPERLINK(\"http://x\")");
    expect(csvCellText("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCellText("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(csvCellText("-2+3+cmd")).toBe("'-2+3+cmd");
  });
  it("mantém nomes, telefones e números como estão", () => {
    expect(csvCellText("Maria Souza")).toBe("Maria Souza");
    expect(csvCellText("+55 (48) 99946-6467")).toBe("+55 (48) 99946-6467");
    expect(csvCellText("-12,50")).toBe("-12,50");
    expect(csvCellText(null)).toBe("");
    expect(csvCellText(7)).toBe("7");
  });
  it("aplica a regra na planilha de vencedores do sorteio", () => {
    const csv = winnersToCsv([{ position: 1, participant: { name: "=1+1" } as any }]);
    expect(csv).toContain("\"'=1+1\"");
  });
});

describe("PDFs não executam código digitado em campos", () => {
  const attack = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
  it("escapa texto simples", () => {
    expect(escapeHtml(attack)).not.toContain("<");
  });
  it("remove scripts e eventos do documento mantendo layout e estilos", () => {
    const out = sanitizePrintDocument(
      `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Orçamento</title><style>@page{size:A4}</style></head><body><p style="color:red" class="a">Cliente ${attack}</p><a href="javascript:alert(3)">x</a><a href="https://wa.me/5548" target="_blank">w</a></body></html>`,
    );
    expect(out).not.toMatch(/onerror|<script|javascript:/i);
    expect(out).toContain("@page{size:A4}");
    expect(out).toContain('style="color:red"');
    expect(out).toContain('href="https://wa.me/5548" target="_blank"');
    expect(out).toContain("<title>Orçamento</title>");
  });
  it("remove eventos do cartão de visitas mantendo os links de contato", () => {
    const out = sanitizePrintFragment(`<div id="pdf-card-root"><a href="tel:+5548" data-link="phone">t</a>${attack}</div>`);
    expect(out).not.toMatch(/onerror|<script/i);
    expect(out).toContain('href="tel:+5548" data-link="phone"');
  });
  it("trata os textos do roteiro na carteira digital", () => {
    const html = buildTripPdfHtml({
      trip: { destination: "Lisboa", client_name: "Ana", start_date: "2027-01-10", end_date: "2027-01-12", services: [] } as any,
      itineraryActivities: [{ id: "1", day_date: "2027-01-10", period: "morning", title: attack, description: attack, start_time: attack, location: attack, notes: attack, order_index: 0, maps_url: 'javascript:alert(4)"><script>alert(5)</script>' }],
      resolveImg: () => null,
      documentUrl: () => null,
    });
    expect(html).not.toMatch(/<script|<img src=x|href="javascript:/i);
    expect(html).toContain("&lt;script&gt;");
  });
});
