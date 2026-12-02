/**
 * "Criar com IA" — prévia estruturada da proposta (fora do histórico do chat).
 * A IA só classifica e extrai; os totais são calculados aqui, de forma determinística.
 */
export type ProposalRole = "common" | "sequential" | "alternative" | "optional";
export type PriceBasis = "total" | "per_person" | "per_room" | "unknown";

export interface ProposalItem {
  id: string;
  type: string;
  role: ProposalRole;
  /** Grupo de alternativas (obrigatório quando role = alternative). */
  group_key: string | null;
  group_title: string | null;
  label: string;
  summary: string;
  amount: number | null;
  currency: string | null;
  price_basis: PriceBasis;
  /** Data ISO usada para ordenar trechos sequenciais. */
  sort_date: string | null;
  source: string | null;
  data: Record<string, unknown>;
}

export interface ProposalDraft {
  version: number;
  title: string | null;
  client_name: string | null;
  destination: string | null;
  start_date: string | null;
  end_date: string | null;
  adults: number | null;
  children: number | null;
  items: ProposalItem[];
  questions: string[];
  not_included: string[];
  notes: string[];
}

export interface ChoiceTotal {
  key: string;
  label: string;
  /** null = sem total confiável. */
  total: number | null;
  currency: string | null;
  pending: string[];
}

const cents = (v: number) => Math.round(v * 100);

/** Soma comuns + sequenciais (+ uma opção de cada grupo). Opcionais nunca entram. */
function sumItems(items: ProposalItem[]): { total: number | null; currency: string | null; pending: string[] } {
  const pending: string[] = [];
  let acc = 0;
  let currency: string | null = null;
  for (const it of items) {
    if (it.amount == null || !Number.isFinite(it.amount)) { pending.push(`${it.label}: valor não informado`); continue; }
    if (it.price_basis !== "total") { pending.push(`${it.label}: confirmar se o valor é total, por pessoa ou por quarto`); continue; }
    const cur = (it.currency || "BRL").toUpperCase();
    if (currency && cur !== currency) { pending.push("Moedas diferentes sem câmbio confirmado"); continue; }
    currency = cur;
    acc += cents(it.amount);
  }
  return { total: pending.length ? null : acc / 100, currency, pending };
}

export function alternativeGroups(items: ProposalItem[]): Map<string, ProposalItem[]> {
  const m = new Map<string, ProposalItem[]>();
  for (const it of items) {
    if (it.role !== "alternative") continue;
    const k = it.group_key || "alternativas";
    m.set(k, [...(m.get(k) || []), it]);
  }
  return m;
}

/**
 * Um total por combinação de alternativas (primeiro grupo varia; grupos adicionais
 * usam produto cartesiano, limitado a 12 combinações).
 */
export function computeChoiceTotals(draft: Pick<ProposalDraft, "items">): ChoiceTotal[] {
  const base = draft.items.filter((i) => i.role === "common" || i.role === "sequential");
  const groups = [...alternativeGroups(draft.items).values()];
  let combos: ProposalItem[][] = [[]];
  for (const g of groups) {
    const next: ProposalItem[][] = [];
    for (const c of combos) for (const opt of g) next.push([...c, opt]);
    combos = next.slice(0, 12);
  }
  return combos.map((combo) => {
    const r = sumItems([...base, ...combo]);
    return {
      key: combo.map((c) => c.id).join("+") || "base",
      label: combo.length ? combo.map((c) => c.label).join(" + ") : "Total da proposta",
      ...r,
    };
  });
}

/** Ordena sequenciais por data; demais mantêm a ordem recebida. */
export function orderItems(items: ProposalItem[]): ProposalItem[] {
  return items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => {
      const da = a.it.sort_date || "", db = b.it.sort_date || "";
      if (da && db && da !== db) return da < db ? -1 : 1;
      return a.i - b.i;
    })
    .map((x) => x.it);
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Remove a etiqueta quando apenas repete o nome do serviço. */
export function cleanBadge(badge: string | null | undefined, name: string | null | undefined): string | null {
  if (!badge) return null;
  const b = norm(badge), n = norm(name || "");
  if (!b) return null;
  if (n && (b === n || n.includes(b) || b.includes(n))) return null;
  return badge.trim();
}

/** Chave para reconhecer o mesmo arquivo reenviado. */
export function fileFingerprint(f: { name: string; size: number; lastModified?: number }) {
  return `${f.name}::${f.size}`;
}

export function validateDraft(raw: unknown, prevVersion = 0): ProposalDraft {
  const d = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 300) : null);
  const iso = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const int = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 100 ? (v as number) : null);
  const roles: ProposalRole[] = ["common", "sequential", "alternative", "optional"];
  const bases: PriceBasis[] = ["total", "per_person", "per_room", "unknown"];
  const items: ProposalItem[] = (Array.isArray(d.items) ? d.items : []).slice(0, 40).map((it: any, i: number) => {
    const role: ProposalRole = roles.includes(it?.role) ? it.role : "common";
    const amount = typeof it?.amount === "number" && Number.isFinite(it.amount) && it.amount >= 0 ? it.amount : null;
    return {
      id: str(it?.id) || `item-${i + 1}`,
      type: str(it?.type) || "other",
      role,
      group_key: role === "alternative" ? str(it?.group_key) || "alternativas" : null,
      group_title: role === "alternative" ? str(it?.group_title) || "Escolha uma opção" : null,
      label: str(it?.label) || "Serviço",
      summary: str(it?.summary) || "",
      amount,
      currency: str(it?.currency)?.toUpperCase().slice(0, 3) || null,
      price_basis: bases.includes(it?.price_basis) ? it.price_basis : amount == null ? "unknown" : "total",
      sort_date: iso(it?.sort_date),
      source: str(it?.source),
      data: it?.data && typeof it.data === "object" && !Array.isArray(it.data) ? it.data : {},
    };
  });
  const arr = (v: unknown, n: number) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, n).map((x: string) => x.slice(0, 300)) : []);
  return {
    version: prevVersion + 1,
    title: str(d.title), client_name: str(d.client_name), destination: str(d.destination),
    start_date: iso(d.start_date), end_date: iso(d.end_date), adults: int(d.adults), children: int(d.children),
    items, questions: arr(d.questions, 5), not_included: arr(d.not_included, 20), notes: arr(d.notes, 20),
  };
}
