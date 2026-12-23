import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const added = vi.fn();
vi.mock("@/components/whitelabel/TripCart", () => ({
  useTripCartFirst: () => true,
  AddToTripButton: ({ build }: { build: () => unknown }) => <button type="button" onClick={() => added(build())}>Adicionar à minha viagem</button>,
}));

import CruisesContent from "@/components/cruisesLanding/CruisesContent";

afterEach(cleanup);

it("nos sites com a cesta, o cruzeiro só é adicionado à Minha Viagem, sem pedir contato nem enviar", () => {
  const transport = vi.fn();
  render(<CruisesContent preview={false} submit={transport} />);
  fireEvent.change(screen.getByLabelText("Região do cruzeiro"), { target: { value: "Alasca" } });
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
  fireEvent.click(screen.getByLabelText("Norwegian Cruise Line"));
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
  expect(screen.getByRole("heading", { name: "Adicione o cruzeiro à sua viagem" })).toBeVisible();
  expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("WhatsApp com DDD")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Solicitar cotação" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar à minha viagem" }));
  expect(added).toHaveBeenCalledWith(expect.objectContaining({ service_key: "cruzeiros", destination: "Alasca", summary: expect.stringContaining("Companhias de interesse: Norwegian Cruise Line") }));
  expect(transport).not.toHaveBeenCalled();
});
