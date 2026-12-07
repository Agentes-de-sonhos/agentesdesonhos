import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MustChangePasswordDialog } from "@/components/auth/MustChangePasswordDialog";
import { mustChangePassword, securePasswordError } from "../../supabase/functions/_shared/passwordChangeRules";

const auth = vi.hoisted(() => ({ user: null as unknown, signOut: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

describe("troca obrigatória da senha provisória", () => {
  it("só vale quando o administrador marcou a conta", () => {
    expect(mustChangePassword({ must_change_password: true })).toBe(true);
    expect(mustChangePassword({ must_change_password: false })).toBe(false);
    expect(mustChangePassword({})).toBe(false);
    expect(mustChangePassword(undefined)).toBe(false);
  });

  it("exige senha segura: 8 caracteres com letra e número", () => {
    expect(securePasswordError("abc123")).not.toBeNull();
    expect(securePasswordError("abcdefgh")).not.toBeNull();
    expect(securePasswordError("12345678")).not.toBeNull();
    expect(securePasswordError("viagem2027")).toBeNull();
  });

  it("abre a janela para quem recebeu senha do administrador", () => {
    auth.user = { id: "u1", email: "a@b.com", app_metadata: { must_change_password: true } };
    render(<MustChangePasswordDialog />);
    expect(screen.getByRole("dialog", { name: "Crie a sua senha" })).toBeTruthy();
  });

  it("não abre para as demais contas", () => {
    auth.user = { id: "u2", email: "c@d.com", app_metadata: {} };
    render(<MustChangePasswordDialog />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("vale também no painel de gestão do domínio da agência", () => {
    const panel = readFileSync("src/components/whitelabel/admin/AgencyAdminArea.tsx", "utf8");
    expect(panel).toContain("<MustChangePasswordDialog />");
  });
});
