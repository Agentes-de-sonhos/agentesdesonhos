import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import TravelInsurancePage from "@/pages/whitelabel/TravelInsurancePage";

const { submit, useRequest } = vi.hoisted(() => {
  const submit = vi.fn();
  return { submit, useRequest: vi.fn(() => ({ state: "idle", error: null, submit })) };
});
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: useRequest }));
afterEach(cleanup);

it("mantém os campos ao voltar e não aciona o CRM na prévia", () => {
  render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname="example.test" preview/></MemoryRouter></HelmetProvider>);
  expect(screen.getByRole("img", { name: /Família observando os aviões/ })).toHaveAttribute("src", "/seguro-viagem/capa-seguro.webp");
  const field = (name: RegExp | string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const button = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  field("Países do roteiro", "França");
  field("Data de saída", "2099-03-01");
  field("Data de retorno", "2099-03-05");
  button("Continuar");
  expect(screen.queryByLabelText("Países do roteiro")).not.toBeInTheDocument();
  field(/idades dos viajantes/i, "34, 10");
  field("Motivo da viagem", "Esportes");
  expect(screen.getByLabelText("Atividade ou modalidade")).toBeInTheDocument();
  field("Atividade ou modalidade", "Esqui");
  button("Voltar");
  expect(screen.getByLabelText("Países do roteiro")).toHaveValue("França");
  button("Continuar");
  expect(screen.getByLabelText("Atividade ou modalidade")).toHaveValue("Esqui");
  button("Continuar");
  field("Nome", "Pessoa Teste");
  field("WhatsApp com DDD", "(11) 90000-0000");
  fireEvent.click(screen.getByRole("checkbox"));
  button("Simular envio");
  expect(screen.getByRole("heading", { name:"Simulação concluída" })).toBeInTheDocument();
  expect(useRequest).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
});

it("exibe apenas a GTA na Shopping, sem o aviso genérico ou degradê azul", () => {
  const { container } = render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname="www.shoppingviagens.com.br" preview/></MemoryRouter></HelmetProvider>);
  expect(screen.getByRole("heading", { name: "Seguro Viagem GTA" })).toBeVisible();
  expect(screen.getByRole("img", { name: /GTA.*Global Travel Assistance/ })).toHaveAttribute("src", expect.stringContaining("curti-gta-logo.png"));
  expect(screen.queryByRole("img", { name: /Allianz|Affinity/ })).not.toBeInTheDocument();
  expect(screen.queryByText(/As marcas não indicam parceria/)).not.toBeInTheDocument();
  expect(container.querySelector(".wl-alt-gradient")).toBeNull();
});

it.each(["immturismo.com.br", "www.immturismo.com.br"])("exibe somente a Coris no seguro viagem da IMM (%s)", (hostname) => {
  render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname={hostname} preview/></MemoryRouter></HelmetProvider>);
  expect(screen.getByRole("heading", { name: "Coris Seguro Viagem" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Coris Seguro Viagem" })).toHaveAttribute("src", "/seguro-viagem/coris-imm.png");
  expect(screen.queryByText(/\bGTA\b/)).not.toBeInTheDocument();
  expect(screen.getByText(/Com a Coris Seguro Viagem, a IMM ajuda/)).toBeVisible();
});

it.each(["bagagemnamao.com.br", "www.bagagemnamao.com.br"])("mostra a Coris na Bagagem sem misturar outras agências (%s)", (hostname) => {
  const { container } = render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname={hostname} preview/></MemoryRouter></HelmetProvider>);
  expect(screen.getByRole("heading", { name: "Coris Seguro Viagem" })).toBeVisible();
  expect(screen.getByRole("img", { name: "Coris Seguro Viagem" })).toHaveAttribute("src", "/seguro-viagem/coris-imm.png");
  expect(screen.getByText(/Com a Coris Seguro Viagem, a Bagagem na Mão ajuda/)).toBeVisible();
  expect(screen.queryByText(/\bGTA\b|Shopping Viagens|\bIMM\b|Allianz|Affinity/)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Solicitar uma cotação" })).toHaveAttribute("href", "#cotar-seguro");
  expect(container.querySelector(".wl-alt-gradient")).toBeNull();
});

it.each(["www.bagagemnamao.com.br", "www.immturismo.com.br", "www.shoppingviagens.com.br", "www.curtiviagens.com.br"])("usa o texto aprovado no Seguro Viagem de %s", (hostname) => {
  render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname={hostname} preview/></MemoryRouter></HelmetProvider>);
  expect(screen.getByText("Comparamos as coberturas e explicamos as diferenças antes de você contratar.")).toBeVisible();
  for (const name of ["O que olhar antes de escolher seu seguro viagem", "Seu roteiro", "O que o plano cobre", "Como pedir ajuda"]) {
    expect(screen.getByRole("heading", { name })).toBeVisible();
  }
  expect(screen.queryByText("Por que cotar com a agência?")).not.toBeInTheDocument();
  expect(screen.queryByText("Compare o que importa, não só o preço")).not.toBeInTheDocument();
});


it.each(["www.kaributurismo.com.br", "briefing-21-v1.preview.local"])("mostra os dois fornecedores da Karibu e permite comparar no formulário (%s)", (hostname) => {
  render(<HelmetProvider><MemoryRouter><TravelInsurancePage hostname={hostname} preview/></MemoryRouter></HelmetProvider>);
  expect(screen.getByRole("img", { name: "GTA — Global Travel Assistance" })).toBeVisible();
  expect(screen.getByRole("img", { name: "SafetyCard — Assistência Viagem" })).toBeVisible();
  expect(screen.getByRole("option", { name: "Comparar GTA e SafetyCard" })).toBeVisible();
  expect(screen.queryByRole("img", { name: "Allianz Travel" })).not.toBeInTheDocument();
});
