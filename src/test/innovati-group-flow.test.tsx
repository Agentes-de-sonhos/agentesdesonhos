// @vitest-environment-options {"url":"https://www.innovati.tur.br"}
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AgencyInspirationDialog } from "@/components/whitelabel/AgencyInspirationDialog";

const { invoke, rpc } = vi.hoisted(() => ({ invoke: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke }, rpc } }));
const receipt = "c6984223-ab40-4586-bf84-cff9978e5089";
const invite = "https://chat.whatsapp.com/KzyQhTCtZGy6iVfgRcOUbI?mode=r_c";
afterEach(() => { cleanup(); vi.resetAllMocks(); });

function enterDataAndSubmit() {
  fireEvent.change(screen.getByLabelText("Nome", { exact: true }), { target: { value: "Pessoa de Teste" } });
  fireEvent.change(screen.getByLabelText("WhatsApp", { exact: true }), { target: { value: "11999999999" } });
  fireEvent.change(screen.getByLabelText("E-mail", { exact: true }), { target: { value: "teste@example.invalid" } });
  fireEvent.click(screen.getByRole("button", { name: "Cadastrar e entrar no grupo" }));
}

describe("Grupo Innovati", () => {
  it("aguarda os registros no CRM, não revela o link na falha e preserva os dados no retry", async () => {
    invoke.mockResolvedValue({ data: { success: true, request_id: receipt }, error: null });
    rpc.mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: invite, error: null });
    render(<AgencyInspirationDialog open onOpenChange={vi.fn()} hostname="www.innovati.tur.br" agencyName="Innovati"
      requireInnovatiCrmGroupAccess submitLabel="Cadastrar e entrar no grupo" />);
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar e entrar no grupo" }));
    expect(invoke).not.toHaveBeenCalled();
    enterDataAndSubmit();
    await screen.findByText("Não foi possível confirmar o acesso ao grupo agora. Tente novamente em instantes.");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByLabelText("Nome", { exact: true })).toHaveValue("Pessoa de Teste");
    expect(screen.getByLabelText("WhatsApp", { exact: true })).toHaveValue("(11) 99999-9999");
    expect(screen.getByLabelText("E-mail", { exact: true })).toHaveValue("teste@example.invalid");
    expect(invoke).toHaveBeenCalledWith("submit-agency-site-request", { body: expect.objectContaining({
      hostname: "www.innovati.tur.br", service_key: "inspiracoes", consent: true,
      lead_name: "Pessoa de Teste", lead_phone: "11999999999", lead_email: "teste@example.invalid",
    }) });
    const body = invoke.mock.calls[0][1].body;
    expect(body).not.toHaveProperty("agency_user_id");
    expect(rpc).toHaveBeenCalledWith("confirm_innovati_opportunity_group", { p_request_id: receipt, p_session_id: body.session_id });
    expect(invoke.mock.invocationCallOrder[0]).toBeLessThan(rpc.mock.invocationCallOrder[0]);
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar e entrar no grupo" }));
    expect(await screen.findByRole("link", { name: "Abrir grupo no WhatsApp" })).toHaveAttribute("href", invite);
  });

  it("não confirma nem envia quando o host não coincide com o domínio oficial visitado", async () => {
    render(<AgencyInspirationDialog open onOpenChange={vi.fn()} hostname="innovati.tur.br" agencyName="Innovati"
      requireInnovatiCrmGroupAccess submitLabel="Cadastrar e entrar no grupo" />);
    enterDataAndSubmit();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Prévia para revisão"));
    expect(invoke).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
