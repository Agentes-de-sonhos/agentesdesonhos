import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import {
  isPasswordExemptPath,
  isTenantPasswordProtected,
  PASSWORD_PROTECTED_TENANTS,
  readStoredUnlock,
  saveUnlock,
  unlockStorageKey,
  SITE_UNLOCK_TTL_MS,
} from "@/lib/agencySitePassword";

const unlockMock = vi.fn();
const verifyMock = vi.fn();
vi.mock("@/lib/agencySitePassword", async (orig) => {
  const actual = await orig<typeof import("@/lib/agencySitePassword")>();
  return {
    ...actual,
    unlockWithPassword: (...a: unknown[]) => unlockMock(...a),
    verifyUnlockToken: (...a: unknown[]) => verifyMock(...a),
  };
});

// A Essyatur (4d5a7157-…) saiu do ar protegido ao publicar o site oficial (02/11/2026);
// o teste usa um tenant sintético injetado em PASSWORD_PROTECTED_TENANTS.
const FAE_LIKE = "00000000-0000-0000-0000-000000000001";
const OWNERS = [FAE_LIKE, "a6b00d51-2df0-487e-b4af-b03f51b831cb"];
const IMM_OWNER = "2119703a-e00e-4b85-a6b0-e912479eb99a";
const SHOPPING_OWNER = "dd79ad45-c06b-4196-9ef6-53da902f1996";
const INNOVATI_OWNER = "f6a304ca-5f0f-4d3d-8c1b-0cf7e5f9ab77";
// 100 Limites, Paraíso Viagens e O Mundo em Cores estão livres de senha.
const RELEASED = ["9433421c-2252-4030-acab-135c03ab009e", "d14b95d2-7eeb-4717-bfca-b76482ddfb4f", "428500de-552a-411b-9663-71f8bb2e4f37"];

const info = (user_id: string): AgencyDomainInfo => ({
  user_id,
  agency_slug: "x",
  hostname: "destinoscomaju.com.br",
  is_primary: true,
  agency_name: "Agência Teste",
  owner_name: null,
  logo_url: null,
  cover_image_url: null,
  primary_color: null,
  phone: null,
  city: null,
  state: null,
  bio: null,
  public_slug: "x",
  cnpj: null,
});

async function renderGate(userId: string, path = "/") {
  const { AgencySitePasswordGate } = await import("@/components/whitelabel/AgencySitePasswordGate");
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AgencySitePasswordGate info={info(userId)}>
        <div data-testid="site">site</div>
      </AgencySitePasswordGate>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  PASSWORD_PROTECTED_TENANTS[FAE_LIKE] = "Tenant de teste";
  localStorage.clear();
  unlockMock.mockReset();
  verifyMock.mockReset();
});
afterEach(() => {
  delete PASSWORD_PROTECTED_TENANTS[FAE_LIKE];
  cleanup();
});

describe("configuração declarativa", () => {
  it("mantém a proteção dos tenants não liberados", () => {
    OWNERS.forEach((o) => expect(isTenantPasswordProtected(o)).toBe(true));
    RELEASED.forEach((o) => expect(isTenantPasswordProtected(o)).toBe(false));
    // Essyatur ficou pública quando o site oficial entrou no ar.
    expect(isTenantPasswordProtected("4d5a7157-59b6-4329-8768-7f8895e8ce92")).toBe(false);
    expect(isTenantPasswordProtected(null)).toBe(false);
  });
  it("rotas excluídas", () => {
    ["/area-do-cliente", "/area-do-cliente/viagens/1", "/gestao", "/gestao/login", "/orcamento/abc", "/roteiro/abc", "/carteira/abc", "/viagem/abc"].forEach(
      (p) => expect(isPasswordExemptPath(p)).toBe(true),
    );
    ["/", "/ofertas", "/politicasdeprivacidade", "/termosdeuso"].forEach((p) =>
      expect(isPasswordExemptPath(p)).toBe(false),
    );
  });
});

describe("gate", () => {
  it.each(["/", "/ofertas", "/ingressos-orlando"])("abre %s da IMM sem a senha de visitação", async (path) => {
    expect(isTenantPasswordProtected(IMM_OWNER)).toBe(false);
    await renderGate(IMM_OWNER, path);
    expect(screen.getByTestId("site")).toBeInTheDocument();
    expect(unlockMock).not.toHaveBeenCalled();
    expect(verifyMock).not.toHaveBeenCalled();
  });

  it.each(["/", "/ofertas", "/ingressos-orlando"])("abre %s da Shopping sem senha ou token", async (path) => {
    expect(isTenantPasswordProtected(SHOPPING_OWNER)).toBe(false);
    await renderGate(SHOPPING_OWNER, path);
    expect(screen.getByTestId("site")).toBeInTheDocument();
    expect(unlockMock).not.toHaveBeenCalled();
    expect(verifyMock).not.toHaveBeenCalled();
  });

  it.each(["/", "/sobre", "/ingressos-orlando"])("abre %s da Innovati sem senha ou token", async (path) => {
    expect(isTenantPasswordProtected(INNOVATI_OWNER)).toBe(false);
    await renderGate(INNOVATI_OWNER, path);
    expect(screen.getByTestId("site")).toBeInTheDocument();
    expect(unlockMock).not.toHaveBeenCalled();
    expect(verifyMock).not.toHaveBeenCalled();
  });

  it("O Mundo em Cores abre sem senha nem validação de token", async () => {
    const mundo = "428500de-552a-411b-9663-71f8bb2e4f37";
    expect(isTenantPasswordProtected(mundo)).toBe(false);
    for (const path of ["/", "/xcaret", "/ingressos"]) {
      await renderGate(mundo, path);
      expect(screen.getByTestId("site")).toBeInTheDocument();
      expect(unlockMock).not.toHaveBeenCalled();
      expect(verifyMock).not.toHaveBeenCalled();
      cleanup();
    }
  });
  it("outros tenants ficam livres", async () => {
    await renderGate("00000000-0000-0000-0000-000000000002");
    expect(screen.getByTestId("site")).toBeInTheDocument();
  });
  it("rota excluída não bloqueia tenant protegido", async () => {
    await renderGate(OWNERS[0], "/gestao/login");
    expect(screen.getByTestId("site")).toBeInTheDocument();
  });
  it("tenant protegido mostra a tela de senha", async () => {
    for (const o of OWNERS) {
      await renderGate(o, "/ofertas");
      expect(screen.getByText("Digite a senha para acessar este site")).toBeInTheDocument();
      expect(screen.queryByTestId("site")).toBeNull();
      cleanup();
    }
  });
  it("senha errada mostra mensagem discreta", async () => {
    unlockMock.mockResolvedValue({ status: "invalid" });
    await renderGate(OWNERS[0]);
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "errada" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Entrar" })));
    expect(screen.getByText(/Senha incorreta/)).toBeInTheDocument();
    expect(localStorage.getItem(unlockStorageKey(OWNERS[0]))).toBeNull();
  });
  it("indisponibilidade permite tentar novamente", async () => {
    unlockMock.mockResolvedValue({ status: "unavailable" });
    await renderGate(OWNERS[0]);
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "x" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Entrar" })));
    expect(screen.getByText(/Não foi possível validar/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
  });
  it("senha correta guarda somente o token e libera", async () => {
    const exp = Date.now() + SITE_UNLOCK_TTL_MS;
    unlockMock.mockResolvedValue({ status: "ok", token: "p.s", exp });
    await renderGate(OWNERS[0]);
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "segredo-digitado" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Entrar" })));
    expect(screen.getByTestId("site")).toBeInTheDocument();
    const raw = localStorage.getItem(unlockStorageKey(OWNERS[0]))!;
    expect(raw).toContain("p.s");
    expect(raw).not.toContain("segredo-digitado");
  });
  it("token armazenado é verificado no servidor", async () => {
    saveUnlock(OWNERS[0], "tok.sig", Date.now() + 1000 * 60);
    verifyMock.mockResolvedValue({ status: "ok", token: "tok.sig", exp: Date.now() + 60000 });
    await act(async () => {
      await renderGate(OWNERS[0]);
    });
    expect(verifyMock).toHaveBeenCalledWith(OWNERS[0], "tok.sig");
    expect(screen.getByTestId("site")).toBeInTheDocument();
  });
  it("token expirado é descartado", () => {
    localStorage.setItem(unlockStorageKey(OWNERS[0]), JSON.stringify({ token: "a.b", exp: Date.now() - 1 }));
    expect(readStoredUnlock(OWNERS[0])).toBeNull();
    expect(localStorage.getItem(unlockStorageKey(OWNERS[0]))).toBeNull();
    saveUnlock(OWNERS[0], "a.b", Date.now() + SITE_UNLOCK_TTL_MS * 2);
    expect(readStoredUnlock(OWNERS[0])).toBeNull();
  });
});

describe("senha fora do frontend", () => {
  const LITERAL = ["agentes", "2026"].join("");
  function scan(dir: string, out: string[] = []) {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) scan(p, out);
      else if (/\.(tsx?|jsx?|html|json|css)$/.test(f) && readFileSync(p, "utf8").includes(LITERAL)) out.push(p);
    }
    return out;
  }
  it("src e dist não contêm a senha literal", () => {
    expect(scan("src")).toEqual([]);
    if (existsSync("dist")) expect(scan("dist")).toEqual([]);
  });
});

describe("JE protected launch", () => {
  const tenant = "a6b00d51-2df0-487e-b4af-b03f51b831cb";
  it.each(["/", "/disney", "/universal"])("locks direct access to %s and unlocks only on success", async (path) => {
    const trial = "unit-test-credential";
    unlockMock.mockResolvedValueOnce({ status: "invalid" }).mockResolvedValueOnce({
      status: "ok", token: "je-unit-test-token", exp: Date.now() + 60_000,
    });
    await renderGate(tenant, path);
    expect(screen.queryByTestId("site")).not.toBeInTheDocument();
    const field = screen.getByLabelText("Senha", { exact: true });
    fireEvent.change(field, { target: { value: trial } });
    await act(async () => { fireEvent.submit(field.closest("form")!); });
    expect(unlockMock).toHaveBeenCalledWith(tenant, trial);
    expect(screen.queryByTestId("site")).not.toBeInTheDocument();
    await act(async () => { fireEvent.submit(field.closest("form")!); });
    expect(screen.getByTestId("site")).toBeInTheDocument();
  });
});
