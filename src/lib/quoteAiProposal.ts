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
  /** Condições de pagamento lidas do material (nunca calculadas pela IA). */
  payment: ProposalPayment | null;
  questions: string[];
  not_included: string[];
  notes: string[];
}

export interface ProposalPayment {
  installments_count: number | null;
  has_entry: boolean;
  entry_percent: number | null;
  interest_free: boolean;
  full_payment_discount_percent: number | null;
  method_label: string | null;
  terms_text: string | null;
}

const pct = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 100 ? Math.round(v * 100) / 100 : null);

export function validatePayment(raw: unknown): ProposalPayment | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const p = raw as Record<string, unknown>;
  const n = Number.isInteger(p.installments_count) && (p.installments_count as number) >= 1 && (p.installments_count as number) <= 48 ? (p.installments_count as number) : null;
  const txt = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const out: ProposalPayment = {
    installments_count: n,
    has_entry: p.has_entry === true,
    entry_percent: pct(p.entry_percent),
    interest_free: p.interest_free === true,
    full_payment_discount_percent: pct(p.full_payment_discount_percent),
    method_label: txt(p.method_label, 60),
    terms_text: txt(p.terms_text, 300),
  };
  const empty = !out.installments_count && !out.full_payment_discount_percent && !out.method_label && !out.terms_text;
  return empty ? null : out;
}

/** Campos de pagamento do orçamento a partir das condições lidas. null = manter o padrão do orçamento. */
export function paymentToQuoteFields(p: ProposalPayment | null): Record<string, unknown> | null {
  if (!p) return null;
  const fields: Record<string, unknown> = {};
  if (p.installments_count && (p.installments_count > 1 || p.has_entry)) {
    fields.payment_display_mode = p.has_entry ? "installments_with_entry" : "installments";
    fields.installments_count = p.installments_count;
    if (p.has_entry && p.entry_percent) fields.entry_percentage = p.entry_percent;
  } else if (p.full_payment_discount_percent) {
    fields.payment_display_mode = "full_payment";
  }
  if (p.full_payment_discount_percent) fields.full_payment_discount_percent = p.full_payment_discount_percent;
  if (p.method_label) fields.payment_method_label = p.method_label;
  const terms = [p.terms_text, p.interest_free && !/sem juros/i.test(p.terms_text || "") ? "Sem juros." : null].filter(Boolean).join(" ");
  if (terms) fields.payment_terms = terms;
  return Object.keys(fields).length ? fields : null;
}

/** Frase curta para a prévia. */
export function describePayment(p: ProposalPayment | null): string | null {
  if (!p) return null;
  const parts: string[] = [];
  if (p.installments_count && (p.installments_count > 1 || p.has_entry)) {
    parts.push(p.has_entry ? `Entrada${p.entry_percent ? ` de ${p.entry_percent}%` : ""} + ${p.installments_count}x` : `${p.installments_count}x`);
    if (p.interest_free) parts.push("sem juros");
  }
  if (p.full_payment_discount_percent) parts.push(`${p.full_payment_discount_percent}% de desconto à vista`);
  if (p.method_label) parts.push(p.method_label);
  return parts.length ? parts.join(" · ") : p.terms_text;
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
    items, payment: validatePayment(d.payment), questions: arr(d.questions, 5), not_included: arr(d.not_included, 20), notes: arr(d.notes, 20),
  };
}

/** Edição rápida na prévia: altera nome/valor/papel de um item, sem tocar nos demais. */
export function editDraftItem(draft: ProposalDraft, id: string, patch: Partial<Pick<ProposalItem, "label" | "amount" | "role">>): ProposalDraft {
  return {
    ...draft,
    items: draft.items.map((it) => {
      if (it.id !== id) return it;
      const next = { ...it, ...patch };
      if (patch.label !== undefined) next.label = patch.label.trim() || it.label;
      if (patch.amount !== undefined) next.amount = patch.amount != null && Number.isFinite(patch.amount) && patch.amount >= 0 ? Math.round(patch.amount * 100) / 100 : null;
      if (patch.role && patch.role !== "alternative") { next.group_key = null; next.group_title = null; }
      if (patch.role === "alternative" && !next.group_key) { next.group_key = "alternativas"; next.group_title = it.group_title || "Escolha uma opção"; }
      return next;
    }),
  };
}

export function removeDraftItem(draft: ProposalDraft, id: string): ProposalDraft {
  return { ...draft, items: draft.items.filter((it) => it.id !== id) };
}
