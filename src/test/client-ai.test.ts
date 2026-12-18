import { beforeEach, describe, expect, it, vi } from "vitest";
const { insert, upsert } = vi.hoisted(() => ({ insert: vi.fn(), upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (table: string) => ({ insert: (row: unknown) => insert(table, row), upsert: (rows: unknown) => upsert(table, rows) }) } }));
import { birthdayEventDate, clientAiIssues, isValidCpf, newClientSavePlan, saveClientAiDraft, validateClientAiDraft } from "@/lib/clientAi";

const person = { birth_date: "", cpf: "", passport: "", passport_expiry: "", nationality: "", notes: "" };
const make = (over: Record<string, unknown> = {}) => validateClientAiDraft({
  questions: [],
  clients: [{ ...person, id: "c1", name: "Renato Gonçalves", email: "Renato@Exemplo.com", phone: "11 98765-4321", city: "Campinas", travelers: [], ...over }],
});

describe("Cadastro de clientes por conversa", () => {
  beforeEach(() => { insert.mockReset(); upsert.mockReset(); insert.mockResolvedValue({ error: null }); upsert.mockResolvedValue({ error: null }); });

  it("só o nome é obrigatório; telefone, e-mail e documentos podem ficar em branco", () => {
    expect(clientAiIssues(make({ email: "", phone: "", city: "" }))).toEqual([]);
    expect(clientAiIssues(make({ name: "" }))).toEqual(["Informe o nome do cliente 1."]);
    expect(clientAiIssues({ clients: [], questions: [] })).toEqual(["Informe pelo menos um cliente."]);
  });

  it("recusa e-mail ou CPF digitados incorretamente em vez de salvar errado", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("529.982.247-26")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(clientAiIssues(make({ cpf: "52998224726" }))).toEqual(["O CPF de Renato Gonçalves parece incorreto. Corrija ou apague."]);
    expect(clientAiIssues(make({ email: "renato@" }))).toEqual(["O e-mail de Renato Gonçalves parece incorreto. Corrija ou apague."]);
  });

  it("não inventa datas: valor ilegível fica em branco e a data brasileira é convertida", () => {
    expect(make({ birth_date: "2027-02-30" }).clients[0].birth_date).toBe("");
    expect(make({ birth_date: "sem ano" }).clients[0].birth_date).toBe("");
    expect(make({ passport_expiry: "07/05/2031" }).clients[0].passport_expiry).toBe("2031-05-07");
  });

  it("normaliza e-mail e CPF e limita a 10 clientes por conversa", () => {
    const c = make({ cpf: "52998224725" }).clients[0];
    expect(c.email).toBe("renato@exemplo.com");
    expect(c.cpf).toBe("529.982.247-25");
    const many = Array.from({ length: 11 }, (_, i) => ({ ...person, id: `c${i}`, name: `Cliente ${i}`, email: "", phone: "", city: "", travelers: [] }));
    expect(() => validateClientAiDraft({ clients: many, questions: [] })).toThrow("até 10 clientes");
  });

  it("não aceita o mesmo e-mail em dois clientes da prévia", () => {
    const d = make();
    const twice = { ...d, clients: [d.clients[0], { ...d.clients[0], id: "c2", name: "Outro" }] };
    expect(clientAiIssues(twice)).toEqual(["Dois clientes da prévia usam o e-mail renato@exemplo.com."]);
  });

  it("salva o titular com seus documentos, os acompanhantes e o aniversário na agenda", async () => {
    const d = make({ birth_date: "1985-03-12", cpf: "52998224725", travelers: [{ ...person, id: "t1", name: "Mariana Gonçalves", notes: "esposa", passport: "fx123456" }] });
    const plan = newClientSavePlan();
    expect(await saveClientAiDraft(plan, d, "agencia", "usuario")).toBe(1);
    expect(insert).toHaveBeenCalledOnce();
    expect(insert.mock.calls[0][1]).toMatchObject({ user_id: "agencia", name: "Renato Gonçalves", email: "renato@exemplo.com", status: "lead", birthday_day: 12, birthday_month: 3, birthday_year: 1985 });
    const travelers = upsert.mock.calls.find(c => c[0] === "travelers")![1] as Record<string, unknown>[];
    expect(travelers).toHaveLength(2);
    expect(travelers[0]).toMatchObject({ nome_completo: "Renato Gonçalves", is_responsavel: true, cpf: "529.982.247-25", data_nascimento: "1985-03-12", client_id: plan.ids.c1 });
    expect(travelers[1]).toMatchObject({ nome_completo: "Mariana Gonçalves", is_responsavel: false, passaporte: "FX123456", observacoes: "esposa" });
    expect(upsert.mock.calls.find(c => c[0] === "agency_events")![1]).toMatchObject({ event_type: "aniversario", client_id: plan.ids.c1 });
  });

  it("cliente sem documentos nem acompanhantes não cria viajante vazio", async () => {
    await saveClientAiDraft(newClientSavePlan(), make(), "agencia", "usuario");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("ao repetir depois de uma falha, não cadastra o mesmo cliente de novo", async () => {
    const d = make({ cpf: "52998224725" }), plan = newClientSavePlan();
    upsert.mockResolvedValueOnce({ error: { message: "rede" } });
    await expect(saveClientAiDraft(plan, d, "agencia", "usuario")).rejects.toBeTruthy();
    await saveClientAiDraft(plan, d, "agencia", "usuario");
    expect(insert).toHaveBeenCalledOnce();
    expect((upsert.mock.calls[0][1] as { id: string }[])[0].id).toBe((upsert.mock.calls[1][1] as { id: string }[])[0].id);
  });

  it("avisa quando o e-mail já pertence a outro cliente da agência", async () => {
    insert.mockResolvedValueOnce({ error: { code: "23505", message: 'duplicate key value violates unique constraint "clients_user_email_unique_idx"' } });
    await expect(saveClientAiDraft(newClientSavePlan(), make(), "agencia", "usuario")).rejects.toThrow("Já existe um cliente com o e-mail renato@exemplo.com");
  });

  it("agenda o próximo aniversário, no ano seguinte quando a data já passou", () => {
    const now = new Date(2026, 11, 18);
    expect(birthdayEventDate(12, 3, now)).toBe("2027-03-12");
    expect(birthdayEventDate(25, 12, now)).toBe("2026-12-25");
  });
});
