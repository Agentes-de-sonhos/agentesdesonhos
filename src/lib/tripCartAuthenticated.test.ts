import { describe, expect, it } from "vitest";
import { buildAuthenticatedTripCartPayload } from "../../supabase/functions/_shared/tripCart";

const item = { id: "hotel-123", service_key: "hospedagem", title: "Hospedagem", summary: "Dois adultos", added_at: "2026-12-21" };
const body = { items: [item], consent: true, idempotency_key: "verified-123:abcde1" };

describe("authenticated trip basket payload", () => {
  it("derives the request from the basket and ignores caller identity and forged contact", () => {
    const result = buildAuthenticatedTripCartPayload({
      ...body, client_id: "other", agency_id: "other", lead_email: "other@example.com",
      lead_phone: "11999999999", service_key: "blog", details: { altered: "yes" },
    });
    expect(result).toMatchObject({ ok: true, value: {
      service_key: "pacotes", service_label: "Minha viagem (1 item)",
      details: { item_1: "Hospedagem: Dois adultos" },
    } });
    if (!result.ok) throw Error("Expected valid cart payload");
    expect(result.value).not.toHaveProperty("client_id");
    expect(result.value).not.toHaveProperty("lead_email");
    expect(result.value).not.toHaveProperty("agency_id");
    expect(result.value).not.toHaveProperty("lead_phone");
    expect(result.value.details).not.toHaveProperty("altered");
  });

  it("fails closed on missing consent, invalid items and malformed retry keys", () => {
    for (const input of [
      { ...body, consent: false },
      { ...body, items: [] },
      { ...body, items: [{ ...item, summary: "x".repeat(1100) }] },
      { ...body, idempotency_key: "../not-a-retry-key" },
    ]) expect(buildAuthenticatedTripCartPayload(input).ok).toBe(false);
  });
});
