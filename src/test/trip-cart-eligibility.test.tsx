/**
 * Liberação da cesta "Minha Viagem" para todas as agências com site ativo,
 * com a 100 Limites fora por identidade estável, e isolamento entre agências.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { TripCartProvider, AddToTripButton, useTripCart } from "@/components/whitelabel/TripCart";
import { clientAreaSessionKey } from "@/lib/clientAreaAccess";
import {
  TRIP_CART_EXCLUDED_AGENCY_IDS, effectiveSelfSignup, readTripCart, tripCartAgencyExcluded, tripCartEnabled,
  tripCartStorageKey, tripItemFits, tripItemFromRequest, writeTripCart,
} from "@/lib/tripCart";
import { resolveProfileKey } from "@/lib/agencySiteProfile";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/hooks/useAgencySiteRequest", () => ({ useAgencySiteRequest: () => ({ state: "idle", error: null, reset: vi.fn(), submit: vi.fn() }) }));

const LIMITES = "9433421c-2252-4030-acab-135c03ab009e";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const agency = (hostname: string, user_id: string, over: Partial<AgencyDomainInfo> = {}) =>
  ({ hostname, user_id, agency_name: "Agência", agency_slug: null, public_slug: null, ...over }) as AgencyDomainInfo;
const cartItem = (n: number) => ({ id: `item-${String(n).padStart(4, "0")}`, service_key: "hospedagem", title: "Hospedagem", summary: `Hotel ${n}`, added_at: "2026-12-21T12:00:00.000Z" });

beforeEach(() => { localStorage.clear(); invoke.mockReset(); invoke.mockResolvedValue({ data: { items: [] } }); });
afterEach(cleanup);

describe("liberação da cesta por agência", () => {
  it.each([
    "kaributurismo.com.br", "www.immturismo.com.br", "arenatravelgroup.com.br", "shoppingviagens.com.br",
    "innovati.tur.br", "destinoscomaju.com.br", "brasil.paraisoviagens.com", "agencia-nova-ainda-sem-cadastro.com.br",
  ])("vale para qualquer agência com site ativo, sem lista de sites (%s)", (hostname) => {
    expect(tripCartEnabled(agency(hostname, id(1)))).toBe(true);
  });

  it("deixa a 100 Limites fora pelo id do titular, mesmo em outro endereço ou no endereço compartilhado", () => {
    expect(TRIP_CART_EXCLUDED_AGENCY_IDS).toEqual([LIMITES]);
    expect(tripCartEnabled(agency("100limites.tur.br", LIMITES))).toBe(false);
    expect(tripCartEnabled(agency("www.100limites.tur.br", LIMITES))).toBe(false);
    expect(tripCartEnabled(agency("novo-dominio-da-100.com.br", LIMITES.toUpperCase()))).toBe(false);
    // Reforços: o mesmo endereço ou slug continuam fora ainda que o id venha trocado.
    expect(tripCartEnabled(agency("WWW.100Limites.tur.br.", id(2)))).toBe(false);
    expect(tripCartEnabled(agency("outro.com.br", id(2), { agency_slug: "100-limites-viagens" }))).toBe(false);
    expect(tripCartEnabled(agency("outro.com.br", id(2), { public_slug: "100-Limites-Viagens" }))).toBe(false);
  });

  it("todo endereço que usa o perfil da 100 Limites está na exclusão", () => {
    for (const host of ["100limites.tur.br", "www.100limites.tur.br"]) {
      expect(resolveProfileKey(host)).toBe("editorialDmc");
      expect(tripCartEnabled(agency(host, id(3)))).toBe(false);
    }
  });

  it("não liga sem contexto confiável da agência nem em endereços de prévia", () => {
    expect(tripCartEnabled(null)).toBe(false);
    expect(tripCartEnabled(agency("kaributurismo.com.br", ""))).toBe(false);
    expect(tripCartEnabled(agency("kaributurismo.com.br", "karibu"))).toBe(false);
    expect(tripCartEnabled(agency("", id(1)))).toBe(false);
    expect(tripCartEnabled(agency("localhost", id(1)))).toBe(false);
    expect(tripCartEnabled(agency("briefing-21-v1.preview.local", id(21)))).toBe(false);
    expect(tripCartEnabled(agency("casanovatur.demo.local", id(4)))).toBe(false);
    expect(tripCartEnabled(agency("sitelab.local", id(5)))).toBe(false);
  });

  it("nenhuma lista de sites ou de agências liberadas sobrou no código da cesta", () => {
    for (const file of ["src/lib/tripCart.ts", "src/components/whitelabel/TripCart.tsx", "supabase/functions/_shared/tripCart.ts"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/karibu|TRIP_CART_HOSTS/i);
    }
  });
});

describe("criação de conta pelo site", () => {
  it("respeita a escolha gravada e usa o padrão quando o titular nunca escolheu", () => {
    expect(effectiveSelfSignup(id(1), null)).toBe(true);
    expect(effectiveSelfSignup(id(1), undefined)).toBe(true);
    expect(effectiveSelfSignup(id(1), false)).toBe(false);
    expect(effectiveSelfSignup(id(1), true)).toBe(true);
  });

  it("não muda nada na 100 Limites: segue desligada até o titular ligar", () => {
    expect(tripCartAgencyExcluded(LIMITES)).toBe(true);
    expect(effectiveSelfSignup(LIMITES, null)).toBe(false);
    expect(effectiveSelfSignup(LIMITES, false)).toBe(false);
    expect(effectiveSelfSignup(LIMITES, true)).toBe(true);
  });
});

describe("isolamento entre agências", () => {
  it("cada agência tem a própria cesta no aparelho, inclusive no endereço compartilhado", () => {
    writeTripCart("immturismo.com.br", [cartItem(1)]);
    writeTripCart("arenatravelgroup.com.br", [cartItem(2), cartItem(3)]);
    expect(tripCartStorageKey("immturismo.com.br")).not.toBe(tripCartStorageKey("arenatravelgroup.com.br"));
    expect(readTripCart("www.immturismo.com.br").map((i) => i.id)).toEqual(["item-0001"]);
    expect(readTripCart("arenatravelgroup.com.br")).toHaveLength(2);
    expect(readTripCart("shoppingviagens.com.br")).toEqual([]);
  });

  it("a sessão de uma agência não abre a conta nem a cesta de outra", async () => {
    localStorage.setItem(clientAreaSessionKey("immturismo.com.br"), "sessao-imm");
    writeTripCart("immturismo.com.br", [cartItem(1)]);
    window.history.replaceState(null, "", "/?__agency_host=arenatravelgroup.com.br");
    let logged: boolean | undefined;
    const Probe = () => { logged = useTripCart()?.signedIn(); return null; };
    render(<MemoryRouter><TripCartProvider info={agency("arenatravelgroup.com.br", id(7))}><Probe /></TripCartProvider></MemoryRouter>);
    expect(logged).toBe(false);
    expect(screen.queryByTestId("trip-cart-button")).toBeNull();
    // Sem sessão nesta agência, nenhuma leitura da cesta da conta é feita.
    expect(invoke.mock.calls.some(([, opts]) => /^cart_/.test(opts?.body?.action))).toBe(false);
  });

  it("a 100 Limites não recebe botão, cesta nem convite", () => {
    writeTripCart("100limites.tur.br", [cartItem(1)]);
    window.history.replaceState(null, "", "/?__agency_host=100limites.tur.br");
    render(<MemoryRouter><TripCartProvider info={agency("100limites.tur.br", LIMITES, { agency_slug: "100-limites-viagens" })}>
      <AddToTripButton build={() => ({ service_key: "hospedagem", service_label: "Hospedagem" })} />
    </TripCartProvider></MemoryRouter>);
    expect(screen.queryByTestId("add-to-trip")).toBeNull();
    expect(screen.queryByTestId("trip-cart-button")).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe("limite de 1.000 caracteres por item", () => {
  it("recusa o item que não cabe em vez de cortar detalhes", () => {
    expect(tripItemFits({ service_key: "aereo", title: "Passagem aérea", summary: "a".repeat(984) })).toBe(true);
    expect(tripItemFits({ service_key: "aereo", title: "Passagem aérea", summary: "a".repeat(985) })).toBe(false);
    expect(tripItemFromRequest({ service_key: "aereo", service_label: "Passagem aérea", summary: "a".repeat(985) })).toBeNull();
    expect(tripItemFromRequest({ service_key: "aereo", service_label: "Passagem aérea", summary: "a".repeat(984) })?.summary).toHaveLength(984);
  });
});
