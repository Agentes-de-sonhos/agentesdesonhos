import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Check, FileText, Pencil, Trash2, Loader2, Paperclip, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { prepareQuoteFile, type QuoteAiMaterial } from "@/lib/quoteAiFiles";
import { validateQuoteMaterials } from "../../supabase/functions/_shared/quoteAiAttachments";
import { useQuoteAiBeta } from "@/lib/quoteAiPilot";
import { savePending, type PendingService } from "@/lib/quoteAiPending";
import { persistAiServices } from "@/lib/quoteAiPersist";
import { attachHotelPhotos, destinationCover } from "@/lib/quoteAiMedia";
import { useQuotes } from "@/hooks/useQuotes";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { ClientSelector } from "@/components/shared/ClientSelector";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { mapBlockToService } from "@/components/quote/full-package-import/FullPackageImportModal";
import { computeChoiceTotals, describePayment, fileFingerprint, paymentToQuoteFields, orderItems, validateDraft, editDraftItem, removeDraftItem, type ProposalDraft, type ProposalItem } from "@/lib/quoteAiProposal";

type Msg = { role: "user" | "assistant"; content: string; files?: string[] };
type Material = QuoteAiMaterial;

const OPENING = "Envie as cotações desta viagem. Eu organizo os serviços e monto uma prévia para você conferir.";
const READY = "Confira a prévia. Se estiver tudo certo, clique em Criar orçamento.";
const ROLE_LABEL: Record<string, string> = { common: "Comum", sequential: "Trecho", alternative: "Alternativa", optional: "Opcional" };
const BASIS: Record<string, string> = { total: "", per_person: "por pessoa", per_room: "por quarto", unknown: "base a confirmar" };

const money = (v: number | null, cur: string | null) =>
  v == null ? "Sob consulta" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: cur || "BRL" }).format(v);

export default function CriarOrcamentoIA() {
  const navigate = useNavigate();
  const nav = useAdminNav();
  const { createQuote } = useQuotes();
  const [clientOpen, setClientOpen] = useState(false);
  const [client, setClient] = useState<{ id: string; name: string } | null>(null);
  const enabled = useQuoteAiBeta();
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: OPENING }]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [input, setInput] = useState("");
  const [draft, setDraft] = useState<ProposalDraft | null>(null);
  const [editing, setEditing] = useState<{ id: string; label: string; amount: string; role: ProposalItem["role"] } | null>(null);
  const saveEdit = () => {
    if (!draft || !editing) return;
    const t = editing.amount.trim(); const raw = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
    const amount = raw === "" ? null : Number(raw);
    if (amount != null && (!Number.isFinite(amount) || amount < 0)) { toast.error("Valor inválido."); return; }
    setDraft(editDraftItem(draft, editing.id, { label: editing.label, amount, role: editing.role }));
    setEditing(null);
  };
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<"chat" | "preview">("chat");
  const fileRef = useRef<HTMLInputElement>(null);
  const createdRef = useRef(false);

  const readFile = async (f: File): Promise<Material> => {
    const id = fileFingerprint(f);
    try {
      return { id, ...await prepareQuoteFile(f), status: "ok", sent: false };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível ler este arquivo.";
      toast.error(`${f.name}: ${message}`);
      return { id, name: f.name, text: "", status: "falhou", sent: false, error: message };
    }
  };

  const run = async (userMsg: Msg | null, mats: Material[]) => {
    const history = userMsg ? [...messages, userMsg] : messages;
    const toSend = mats.filter((m) => m.status === "ok" && !m.sent);
    setBusy(true); setFailed(false);
    try {
      const payload = validateQuoteMaterials(toSend.map((m) => ({ name: m.name, text: m.text, images: m.images })));
      const { data, error } = await supabase.functions.invoke("quote-ai-compose", {
        body: {
          mode: "proposal",
          draft,
          materials: payload,
          messages: history.filter((m) => m.content !== OPENING).map((m) => ({ role: m.role, content: m.content })),
        },
      });
      if (error || (data as any)?.error) {
        let msg = (data as any)?.error || "A IA não respondeu.";
        try { const ctx = await (error as any)?.context?.json?.(); if (ctx?.error) msg = ctx.error; } catch { /* */ }
        throw new Error(msg);
      }
      const next = validateDraft((data as any).draft, draft?.version ?? 0);
      setDraft(next);
      setMaterials((all) => all.map((m) => (toSend.some((s) => s.id === m.id) ? { ...m, sent: true, images: undefined } : m)));
      const reply = String((data as any).reply || "Prévia atualizada.");
      const tail = next.questions.length ? "" : `\n\n${READY}`;
      setMessages((h) => [...h, { role: "assistant", content: reply + tail }]);
    } catch (e: any) {
      setFailed(true);
      toast.error(e?.message || "Falha na análise. Suas mensagens e arquivos foram mantidos.");
    } finally { setBusy(false); }
  };

  const send = async (text: string, files: File[] = []) => {
    if (busy) return;
    const known = new Set(materials.map((m) => m.id));
    const fresh = files.filter((f) => !known.has(fileFingerprint(f)));
    if (files.length && !fresh.length && !text.trim()) { toast.info("Esses arquivos já foram enviados."); return; }
    setBusy(true);
    const placeholders = fresh.map((f) => ({ id: fileFingerprint(f), name: f.name, text: "", status: "lendo" as const, sent: false }));
    setMaterials((m) => [...m, ...placeholders]);
    const read = await Promise.all(fresh.map(readFile));
    const all = [...materials, ...read];
    setMaterials(all);
    const pasted = text.trim().length > 400 ? [{ id: `texto-${Date.now()}`, name: "Texto colado", text: text.trim(), status: "ok" as const, sent: false }] : [];
    const mats = [...all, ...pasted];
    if (pasted.length) setMaterials(mats);
    const userMsg: Msg = { role: "user", content: pasted.length ? "(texto colado)" : text.trim() || "Faça o orçamento", files: fresh.map((f) => f.name) };
    setMessages((h) => [...h, userMsg]);
    setInput("");
    if (!mats.some((m) => m.status === "ok" && !m.sent) && !text.trim()) { setBusy(false); return; }
    await run(userMsg, mats);
  };

  const ordered = useMemo(() => (draft ? orderItems(draft.items) : []), [draft]);
  const totals = useMemo(() => (draft ? computeChoiceTotals(draft) : []), [draft]);
  const groups = useMemo(() => {
    const m = new Map<string, { title: string; items: ProposalItem[] }>();
    ordered.filter((i) => i.role === "alternative").forEach((i) => {
      const k = i.group_key || "alternativas";
      const g = m.get(k) || { title: i.group_title || "Escolha uma opção", items: [] };
      g.items.push(i); m.set(k, g);
    });
    return [...m.values()];
  }, [ordered]);
  const unsent = materials.some((m) => m.status === "ok" && !m.sent);
  const unread = materials.some((m) => m.status === "falhou" || m.status === "lendo");
  const canCreate = !!draft && draft.items.length > 0 && draft.questions.length === 0 && !busy && !unsent && !unread;

  const buildServices = (): PendingService[] => ordered.map((it) => {
        const mapped = mapBlockToService({ id: it.id, type: it.type as any, confidence: 0.7, label: it.label, raw_excerpt: "", missing_fields: [], unexpected: false, data: it.data as any });
        const fixed = it.amount != null && it.price_basis === "total";
        const note = fixed ? "" : it.amount == null ? "Valor sob consulta." : `Valor informado ${money(it.amount, it.currency)} ${BASIS[it.price_basis]} — confirmar.`;
        return {
          service_type: mapped?.service_type || "other",
          service_data: (mapped?.service_data as Record<string, unknown>) || { title: it.label, description: it.summary },
          amount: fixed ? it.amount! : 0,
          option_label: it.label,
          description: [mapped?.description, it.summary, note].filter(Boolean).join("\n") || null,
          selection_mode: it.role === "alternative" ? "alternative" : it.role === "optional" ? "optional" : "required",
          group_key: it.group_key, group_title: it.group_title,
        };
      });

  /** Fluxo direto: escolhe cliente no pop-up, cria o orçamento, grava os serviços e abre o editor. */
  const createDirect = async () => {
    if (!draft || !client || createdRef.current || !canCreate) return;
    createdRef.current = true; setCreating(true);
    let quoteId: string | null = null;
    const [media, cover] = await Promise.all([
      attachHotelPhotos(buildServices(), draft.destination || ""),
      destinationCover(draft.destination),
    ]);
    const services = media.services;
    try {
      const q = await createQuote({
        client_id: client.id, client_name: client.name,
        destination: draft.destination || "", start_date: draft.start_date || "", end_date: draft.end_date || "",
        adults_count: draft.adults ?? 2, children_count: draft.children ?? 0,
      } as any);
      quoteId = q.id;
      const n = await persistAiServices(q.id, services);
      const extra: Record<string, unknown> = { ...(paymentToQuoteFields(draft.payment) || {}) };
      if (draft.title) extra.trip_title = draft.title;
      if (cover.length) extra.destination_intro_images = cover;
      if (Object.keys(extra).length) {
        const { error: upErr } = await supabase.from("quotes").update(extra as any).eq("id", q.id);
        if (upErr) toast.error("Serviços gravados, mas capa ou pagamento não foram aplicados. Ajuste no editor.");
      }
      const missing = media.hotels - media.matched;
      toast.success(`Orçamento criado com ${n} serviço(s).${missing > 0 ? ` ${missing} hotel(is) sem foto automática: escolha no editor.` : ""}`);
      navigate(nav.quote(q.id));
    } catch {
      if (quoteId) {
        // Orçamento já existe: guarda o restante para incluir pelo editor, sem perder nada.
        toast.error("O orçamento foi criado, mas alguns serviços não foram gravados. Revise no editor.");
        navigate(nav.quote(quoteId));
        return;
      }
      createdRef.current = false; setCreating(false);
      toast.error("Não foi possível criar o orçamento. A prévia foi mantida.");
    }
  };

  const create = () => {
    if (!draft || createdRef.current || !canCreate) return;
    createdRef.current = true; setCreating(true);
    try {
      const services: PendingService[] = ordered.map((it) => {
        const mapped = mapBlockToService({ id: it.id, type: it.type as any, confidence: 0.7, label: it.label, raw_excerpt: "", missing_fields: [], unexpected: false, data: it.data as any });
        const fixed = it.amount != null && it.price_basis === "total";
        const note = fixed ? "" : it.amount == null ? "Valor sob consulta." : `Valor informado ${money(it.amount, it.currency)} ${BASIS[it.price_basis]} — confirmar.`;
        return {
          service_type: mapped?.service_type || "other",
          service_data: (mapped?.service_data as Record<string, unknown>) || { title: it.label, description: it.summary },
          amount: fixed ? it.amount! : 0,
          option_label: it.label,
          description: [mapped?.description, it.summary, note].filter(Boolean).join("\n") || null,
          selection_mode: it.role === "alternative" ? "alternative" : it.role === "optional" ? "optional" : "required",
          group_key: it.group_key, group_title: it.group_title,
        };
      });
      savePending(services);
      window.sessionStorage.setItem("quote_ai_proposal_prefill_v1", JSON.stringify({
        destination: draft.destination || undefined, start_date: draft.start_date || undefined, end_date: draft.end_date || undefined,
        adults_count: draft.adults ?? undefined, children_count: draft.children ?? undefined, n: services.length,
      }));
      navigate("/ferramentas-ia/gerar-orcamento");
    } catch {
      createdRef.current = false; setCreating(false);
      toast.error("Não foi possível preparar o orçamento. A prévia foi mantida.");
    }
  };

  if (!enabled) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-xl p-8 text-center text-muted-foreground">Recurso em teste, ainda não liberado para esta conta.</div>
      </DashboardLayout>
    );
  }

  const chat = (
    <div className="flex h-full min-h-[60vh] flex-col rounded-xl border bg-card">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-primary-foreground" : "max-w-[85%] rounded-2xl bg-muted px-4 py-2"}>
            <p className="whitespace-pre-wrap text-sm">{m.content}</p>
            {!!m.files?.length && <p className="mt-1 text-xs opacity-80">{m.files.join(", ")}</p>}
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Analisando os materiais…</div>}
        {failed && !busy && (
          <Button size="sm" variant="outline" onClick={() => run(null, materials)}><RotateCcw className="h-4 w-4" /> Tentar a análise de novo</Button>
        )}
      </div>
      {materials.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t px-4 py-2">
          {materials.map((m) => (
            <Badge key={m.id} variant={m.status === "ok" ? "secondary" : "outline"} className="max-w-full gap-1 whitespace-normal break-all" title={m.error}>
              <FileText className="h-3 w-3" /> {m.name}
              {m.status === "lendo" && " · lendo"}
              {m.status === "falhou" && " · não lido"}
              <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" disabled={busy} aria-label={`Remover ${m.name}`} onClick={() => setMaterials((a) => a.filter((x) => x.id !== m.id))}><X className="h-3 w-3" /></Button>
            </Badge>
          ))}
        </div>
      )}
      <form className="flex items-end gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <input ref={fileRef} type="file" multiple accept=".pdf,.txt,.jpg,.jpeg,.png,.webp" className="hidden" aria-label="Anexar cotações"
          onChange={(e) => { const fs = Array.from(e.target.files || []); e.target.value = ""; if (fs.length) void send(input, fs); }} />
        <Button type="button" variant="outline" size="icon" onClick={() => fileRef.current?.click()} aria-label="Anexar arquivos" disabled={busy}><Paperclip className="h-4 w-4" /></Button>
        <Textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} placeholder="Cole uma cotação ou escreva uma correção…" className="min-h-[44px] flex-1 resize-none"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} />
        <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Enviar"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );

  const card = (it: ProposalItem) => editing?.id === it.id ? (
    <div key={it.id} className="space-y-2 rounded-lg border border-primary p-3">
      <input aria-label="Nome do serviço" className="w-full rounded-md border px-2 py-1 text-sm" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />
      <div className="flex flex-wrap gap-2">
        <input aria-label="Valor" inputMode="decimal" placeholder="Sob consulta" className="w-32 rounded-md border px-2 py-1 text-sm" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} />
        <select aria-label="Tipo na proposta" className="rounded-md border px-2 py-1 text-sm" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as ProposalItem["role"] })}>
          <option value="common">Incluído</option><option value="alternative">Alternativa</option><option value="optional">Opcional</option>
          {it.role === "sequential" && <option value="sequential">Trecho</option>}
        </select>
        <Button size="sm" onClick={saveEdit}><Check className="mr-1 h-4 w-4" />Salvar</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
      </div>
    </div>
  ) : (
    <div key={it.id} className="group rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{it.label}</p>
          {it.summary && <p className="text-sm text-muted-foreground">{it.summary}</p>}
          {it.source && <p className="mt-1 text-xs text-muted-foreground">Fonte: {it.source}</p>}
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">{money(it.amount, it.currency)}</p>
          {BASIS[it.price_basis] && <p className="text-xs text-amber-600">{BASIS[it.price_basis]}</p>}
          <div className="mt-1 flex justify-end gap-1">
            <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Editar ${it.label}`} disabled={busy}
              onClick={() => setEditing({ id: it.id, label: it.label, amount: it.amount == null ? "" : String(it.amount).replace(".", ","), role: it.role })}><Pencil className="h-3.5 w-3.5" /></Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Remover ${it.label}`} disabled={busy}
              onClick={() => draft && setDraft(removeDraftItem(draft, it.id))}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        </div>
      </div>
    </div>
  );

  const preview = (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      {!draft ? (
        <p className="text-sm text-muted-foreground">A prévia aparece aqui depois da primeira análise.</p>
      ) : (
        <>
          <div>
            <h2 className="text-lg font-semibold">{draft.title || draft.destination || "Proposta"}</h2>
            <p className="text-sm text-muted-foreground">
              {[draft.destination, draft.start_date && draft.end_date ? `${draft.start_date} a ${draft.end_date}` : null,
                draft.adults != null ? `${draft.adults} adulto(s)${draft.children ? ` e ${draft.children} criança(s)` : ""}` : null].filter(Boolean).join(" · ")}
            </p>
          </div>
          {ordered.some((i) => i.role === "common" || i.role === "sequential") && (
            <section className="space-y-2"><h3 className="text-sm font-semibold">Incluído em todas as opções</h3>
              {ordered.filter((i) => i.role === "common" || i.role === "sequential").map(card)}</section>
          )}
          {groups.map((g) => (
            <section key={g.title} className="space-y-2"><h3 className="text-sm font-semibold">{g.title} <span className="font-normal text-muted-foreground">· o cliente escolhe uma</span></h3>
              {g.items.map(card)}</section>
          ))}
          {ordered.some((i) => i.role === "optional") && (
            <section className="space-y-2"><h3 className="text-sm font-semibold">Opcionais <span className="font-normal text-muted-foreground">· fora do total</span></h3>
              {ordered.filter((i) => i.role === "optional").map(card)}</section>
          )}
          <section className="space-y-1 rounded-lg bg-muted/50 p-3">
            <h3 className="text-sm font-semibold">Totais</h3>
            {totals.map((t) => (
              <div key={t.key} className="text-sm">
                <div className="flex justify-between gap-2"><span>{t.label}</span><strong>{t.total == null ? "Total pendente" : money(t.total, t.currency)}</strong></div>
                {t.pending.map((p, i) => <p key={i} className="text-xs text-amber-700">{p}</p>)}
              </div>
            ))}
          </section>
          {draft.questions.length > 0 && (
            <section className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:bg-amber-950/30">
              <p className="flex items-center gap-1 text-sm font-semibold"><AlertTriangle className="h-4 w-4" /> Antes de criar</p>
              {draft.questions.map((q, i) => (
                <button key={i} className="block text-left text-sm underline-offset-2 hover:underline" onClick={() => { setInput(`${q}\nResposta: `); setTab("chat"); }}>{q}</button>
              ))}
            </section>
          )}
          {describePayment(draft.payment) && (
            <section className="rounded-lg border p-3 text-sm"><span className="font-semibold">Pagamento: </span>{describePayment(draft.payment)}</section>
          )}
          {!!draft.not_included.length && <p className="text-xs text-muted-foreground">Não incluído: {draft.not_included.join("; ")}</p>}
          <Button className="w-full" disabled={!canCreate || creating} onClick={() => setClientOpen(true)}>
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Criar orçamento
          </Button>
          {!canCreate && !busy && <p className="text-xs text-muted-foreground">{unread ? "Há arquivos não lidos. Remova-os ou envie uma versão legível antes de criar." : unsent ? "Há arquivos novos: aguarde nova análise." : draft.questions.length ? "Responda as perguntas acima para liberar." : ""}</p>}
        </>
      )}
    </div>
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Dialog open={clientOpen} onOpenChange={(o) => { if (!creating) setClientOpen(o); }}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Para qual cliente é este orçamento?</DialogTitle>
                  <DialogDescription>Busque um cliente ou cadastre um novo. Em seguida o orçamento abre com todos os serviços da prévia, as condições de pagamento, a foto de capa e as fotos dos hotéis.</DialogDescription>
                </DialogHeader>
                <ClientSelector value={client} onChange={setClient} required />
                <DialogFooter>
                  <Button variant="outline" disabled={creating} onClick={() => setClientOpen(false)}>Voltar</Button>
                  <Button disabled={!client || creating} onClick={createDirect}>
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Criar orçamento
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <h1 className="text-2xl font-semibold">Criar orçamento com IA <Badge variant="outline" className="ml-2 align-middle">Em teste</Badge></h1>
            <p className="text-sm text-muted-foreground">Recurso em teste: revise os serviços e valores antes de confirmar. Nada é gravado até você clicar em Criar orçamento.</p>
          </div>
          <Button variant="ghost" onClick={() => navigate("/ferramentas-ia/gerar-orcamento")}>Cancelar</Button>
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="md:hidden">
          <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="chat">Conversa</TabsTrigger><TabsTrigger value="preview">Prévia</TabsTrigger></TabsList>
        </Tabs>
        <div className="grid gap-4 md:grid-cols-2">
          <div className={tab === "chat" ? "" : "hidden md:block"}>{chat}</div>
          <div className={tab === "preview" ? "" : "hidden md:block"}>{preview}</div>
        </div>
      </div>
    </DashboardLayout>
  );
}
