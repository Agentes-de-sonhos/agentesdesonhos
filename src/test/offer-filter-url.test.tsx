import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { expect, it, vi } from "vitest";
import AgencyOffersPage from "@/pages/whitelabel/AgencyOffersPage";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

vi.mock("@/pages/VitrinePublica", () => ({ default: () => null }));

function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  return <><output>{location.search}</output><button onClick={() => navigate(-1)}>Voltar</button></>;
}

it("abre uma seleção compartilhada, atualiza o endereço e restaura a seleção ao voltar", async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
  const client = new QueryClient();
  const hostname = "immturismo.com.br";
  const category = "Pacotes para o Carnaval";
  const search = new URLSearchParams({ categoria: category, destino: "Foz do Iguaçu", mes: "2027-02", utm_source: "blog" });
  client.setQueryData(["public-offers", hostname], [
    { slug: "foz", title: "Quatro noites em Foz", category, destination: "Foz do Iguaçu", travel_start: "2027-02-06" },
    { slug: "bonito", title: "Cinco noites em Bonito", category, destination: "Bonito", travel_start: "2027-02-05" },
  ]);
  render(<MemoryRouter initialEntries={["/ofertas?" + search]}>
    <QueryClientProvider client={client}>
      <Navigation />
      <AgencyOffersPage info={{ hostname } as AgencyDomainInfo} basePath="/teste" />
    </QueryClientProvider>
  </MemoryRouter>);
  expect(screen.getByText("Quatro noites em Foz")).toBeTruthy();
  expect(screen.queryByText("Cinco noites em Bonito")).toBeNull();
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Destino" }), { key: "Enter" });
  const all = await screen.findByRole("option", { name: "Todos" });
  fireEvent.keyDown(all, { key: "Enter" });
  expect(await screen.findByText("Cinco noites em Bonito")).toBeTruthy();
  search.delete("destino");
  expect(screen.getByRole("status").textContent).toBe("?" + search);
  fireEvent.click(screen.getByText("Voltar"));
  expect(screen.queryByText("Cinco noites em Bonito")).toBeNull();
});
