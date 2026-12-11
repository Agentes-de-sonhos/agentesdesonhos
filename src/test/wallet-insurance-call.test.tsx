import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PublicServiceCard } from "@/pages/ViagemPublica";
import type { TripService } from "@/types/trip";

afterEach(cleanup);
it.each(["pt-BR", "en-US", "it-IT"] as const)("limita a largura do botão e preserva o telefone (%s)", (locale) => {
  const phone = "+5511999990101";
  render(<PublicServiceCard locale={locale} service={{
    id: "fixture-insurance", service_type: "insurance", service_data: { provider: "Seguradora teste", emergency_phone: phone },
  } as TripService} />);
  const link = screen.getByRole("link", { name: new RegExp(phone.slice(1)) });
  expect(link).toHaveAttribute("href", `tel:${phone}`);
  expect(link).toHaveClass("max-w-full", "min-w-0", "whitespace-normal", "h-auto", "min-h-11");
  expect(link).not.toHaveClass("whitespace-nowrap");
  expect(link.querySelector("button")).toBeNull();
  expect(link.querySelector("span")).toHaveClass("[overflow-wrap:anywhere]");
});
