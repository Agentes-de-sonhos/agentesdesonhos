import { beforeEach, describe, expect, it, vi } from "vitest";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { AccountDisabledError, DEFAULT_DEACTIVATION_NOTICE, getInactiveAccountNotice } from "@/lib/accountAccessNotice";

describe("aviso de conta desativada", () => {
  beforeEach(() => rpc.mockReset());

  it("consulta só a própria sessão e devolve o texto sem interpretar como HTML", async () => {
    rpc.mockResolvedValue({ data: { active: false, notice: "<b>Aviso da sua conta</b>" } });
    const notice = await getInactiveAccountNotice("person");
    expect(rpc).toHaveBeenCalledWith("my_account_access_status");
    expect(new AccountDisabledError(notice!).message).toBe("<b>Aviso da sua conta</b>");
  });
  it("usa aviso padrão sem personalização e não mostra aviso para conta ativa", async () => {
    rpc.mockResolvedValueOnce({ data: { active: false, notice: null } })
      .mockResolvedValueOnce({ data: { active: true, notice: "texto antigo" } });
    expect(await getInactiveAccountNotice("person")).toBe(DEFAULT_DEACTIVATION_NOTICE);
    expect(await getInactiveAccountNotice("person")).toBeNull();
  });
  it("preserva o bloqueio ao usar a versão antiga do banco", async () => {
    rpc.mockResolvedValueOnce({ error: { code: "PGRST202" } }).mockResolvedValueOnce({ data: false });
    expect(await getInactiveAccountNotice("person")).toBe(DEFAULT_DEACTIVATION_NOTICE);
    expect(rpc).toHaveBeenLastCalledWith("is_user_active", { _user_id: "person" });
  });
});
