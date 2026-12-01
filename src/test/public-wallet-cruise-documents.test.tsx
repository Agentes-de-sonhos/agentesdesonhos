import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PublicServiceCard } from "@/pages/ViagemPublica";
import type { TripService } from "@/types/trip";

function renderCruise(documents: string) {
  const service = {
    id: "test-cruise",
    service_type: "cruise",
    service_data: {
      ship_name: "Navio de teste",
      boarding_terminal: "Terminal A",
      required_documents: documents,
      dress_code: "Trajes casuais",
    },
    attachments: [],
  } as unknown as TripService;
  return render(<PublicServiceCard service={service} />);
}

describe("Documentos do cruzeiro na carteira pública", () => {
  it("mostra lista e negrito do editor, sem mostrar a marcação como texto", () => {
    const { container } = renderCruise("<ol><li><p><strong>Passaporte</strong> original</p></li><li><p>Certificado de vacinação</p></li></ol>");
    expect(screen.getByText("Passaporte").tagName).toBe("STRONG");
    expect(container.querySelectorAll("ol > li")).toHaveLength(2);
    expect(container.textContent).not.toContain("<ol>");
    expect(screen.getByText("Certificado de vacinação")).toBeVisible();
    expect(screen.getByText("Trajes casuais")).toBeVisible();
  });

  it("preserva documentos antigos em texto simples e suas quebras de linha", () => {
    const { container } = renderCruise("Passaporte\nCertificado de vacinação");
    expect(container.textContent).toContain("Passaporte\nCertificado de vacinação");
    expect(screen.getByText("Terminal A")).toBeVisible();
  });
});
