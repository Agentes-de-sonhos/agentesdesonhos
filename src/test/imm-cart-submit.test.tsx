import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { buildAuthenticatedTripCartPayload } from "../../supabase/functions/_shared/tripCart";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
const hostname = "immturismo.com.br";
const items = [
  { id: "package-001", service_key: "pacotes", title: "Dubai", summary: "Dois adultos | 07 a 13/05/2027", destination: "Dubai", added_at: "2026-12-23T12:00:00Z" },
  { id: "package-002", service_key: "pacotes", title: "Orlando", summary: "Dois adultos | 10 a 17/07/2027", destination: "Orlando", added_at: "2026-12-23T12:00:00Z" },
];
const options = { signedInCart: { hostname, token: "simulated-session", items } };
const payload = { consent: true, notes: "Quarto tranquilo" };
beforeEach(() => { invoke.mockReset(); localStorage.clear(); });
afterEach(cleanup);

describe("envio da cesta autenticada da IMM", () => {
  it("encaminha os dois produtos para a ação autenticada e mantém os detalhes", async () => {
    invoke.mockResolvedValue({ data: { success: true, request_id: "simulated-receipt" }, error: null });
    const { result } = renderHook(() => useAgencySiteRequest(hostname));
    await act(async () => { expect(await result.current.submit(payload, options)).toMatchObject({ success: true }); });
    const [name, { body }] = invoke.mock.calls[0];
    expect(name).toBe("client-area-auth");
    expect(body).toMatchObject({ action: "cart_submit", hostname, token: options.signedInCart.token, items, consent: true });
    expect(body).not.toHaveProperty("agency_id");
    expect(body).not.toHaveProperty("client_id");
    const validated = buildAuthenticatedTripCartPayload(body);
    expect(validated.ok).toBe(true);
    if (!validated.ok) throw new Error("Payload recusado");
    expect(validated.value.details.total_itens).toBe("2");
    expect(validated.value.details.item_1).toContain("Dubai");
    expect(validated.value.details.item_2).toContain("Orlando");
    expect(validated.value.notes).toBe("Quarto tranquilo");
  });

  it("não confirma falha e reutiliza a mesma chave na tentativa seguinte", async () => {
    invoke.mockResolvedValueOnce({ data: { error: "Seus itens foram mantidos." }, error: null });
    invoke.mockResolvedValueOnce({ data: { success: true, duplicate: true, request_id: "simulated-receipt" }, error: null });
    const { result } = renderHook(() => useAgencySiteRequest(hostname));
    await act(async () => { expect(await result.current.submit(payload, options)).toEqual({ error: true }); });
    expect(result.current.state).toBe("error");
    expect(result.current.error).toBe("Seus itens foram mantidos.");
    await act(async () => { expect(await result.current.submit(payload, options)).toMatchObject({ success: true, duplicate: true }); });
    expect(invoke.mock.calls[1][1].body.idempotency_key).toBe(invoke.mock.calls[0][1].body.idempotency_key);
    expect(invoke.mock.calls[1][1].body.items).toEqual(items);
  });

  it("recusa ausência de autorização e não aceita contato ou detalhes forjados", () => {
    const body = { ...payload, items, idempotency_key: "valid-key-123:abc123", lead_name: "Outro cliente", details: { item_1: "Forjado" } };
    expect(buildAuthenticatedTripCartPayload({ ...body, consent: false }).ok).toBe(false);
    const validated = buildAuthenticatedTripCartPayload(body);
    expect(validated.ok).toBe(true);
    if (!validated.ok) throw new Error("Payload recusado");
    expect(validated.value).not.toHaveProperty("lead_name");
    expect(validated.value.details.item_1).toContain("Dubai");
    expect(validated.value.details.item_1).not.toContain("Forjado");
  });
});