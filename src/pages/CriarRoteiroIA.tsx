import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClientSelector } from "@/components/shared/ClientSelector";
import { AIGeneratingOverlay } from "@/components/itinerary/AIGeneratingOverlay";
import { ArrowLeft, Check, Lightbulb, Loader2, Map as MapIcon, Paperclip, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useItineraries } from "@/hooks/useItineraries";
import { useDailyLimit } from "@/hooks/useDailyLimit";
import { useItineraryAiStatus } from "@/hooks/useItineraryAiStatus";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { prepareQuoteFile } from "@/lib/quoteAiFiles";
import { validateQuoteMaterials, type QuoteMaterialPayload } from "../../supabase/functions/_shared/quoteAiAttachments";
import { briefingToFormData, INTEREST_OPTIONS, INVESTMENT_OPTIONS, PACE_OPTIONS } from "@/lib/itineraryBriefing";
import { draftNights, draftToBriefing, itineraryAiMissing, validateItineraryDraft, type ItineraryAiDraft } from "@/lib/itineraryAi";
import { TRANSPORT_MODE_LABELS } from "@/types/itinerary";

type Message = { role: "assistant" | "user"; content: string; files?: string[] };
const OPENING = "Me conte sobre a viagem do seu jeito: quem vai, para onde, quando, o que eles sonham fazer e o que precisa de cuidado. Pode colar as anotações do cliente, mandar um print ou um rascunho. Eu organizo, sugiro o melhor caminho e você ajusta comigo até ficar como quer.";
const MAX_FILES = 5;
const day = (s: string) => (s ? s.split("-").reverse().join("/") : "");
const label = <T extends string>(options: { value: T; label: string }[], value: T) => options.find(o => o.value === value)?.label ?? value;
const PERIOD = { manha: "manhã", tarde: "tarde", noite: "noite" } as const;
const journeyText = (j: ItineraryAiDraft["arrival"]) =>
  [j.mode === "horario" ? `às ${j.time}` : j.mode === "periodo" && j.period ? `pela ${PERIOD[j.period]}` : "em aberto", j.place].filter(Boolean).join(" · ");

export default function CriarRoteiroIA() {
  const nav = useAdminNav(), navigate = useNavigate(), status = useItineraryAiStatus();
  const { createItineraryWithAI } = useItineraries();
  const { canUse, incrementUsage } = useDailyLimit("itinerary");
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: OPENING }]);
  const [input, setInput] = useState(""), [draft, setDraft] = useState<ItineraryAiDraft | null>(null);
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), [tab, setTab] = useState("chat");
  const [client, setClient] = useState<{ id: string; name: string } | null>(null);
  const [confirm, setConfirm] = useState(false), [generating, setGenerating] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null), lock = useRef(false), endRef = useRef<HTMLDivElement>(null);
  // Materials stay in memory for the whole conversation, so later questions and retries can read them again.
  const kept = useRef<QuoteMaterialPayload[]>([]);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "nearest" }); }, [messages, busy]);

  const send = async (text: string, files: File[] = []) => {
    if (lock.current || generating || (!text.trim() && !files.length)) return;
    if (text.length > 8000) { toast.error("Divida o texto em mensagens de até 8.000 caracteres."); return; }
    if (kept.current.length + files.length > MAX_FILES) { toast.error(`Use até ${MAX_FILES} arquivos por roteiro, de até 5 MB cada.`); return; }
    lock.current = true; setBusy(true); setFailed(false);
    try {
      let materials = kept.current;
      if (files.length) {
        // The shared bounds apply to everything kept so far plus the new files.
        try { materials = validateQuoteMaterials([...kept.current, ...await Promise.all(files.map(prepareQuoteFile))]); }
        catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível ler um dos arquivos."); return; }
        kept.current = materials;
      }
      const message: Message = { role: "user", content: text.trim() || "Veja este material da viagem.", files: files.map(f => f.name) };
      const history = [...messages, message];
      setMessages(history); setInput("");
      const { data, error } = await supabase.functions.invoke("itinerary-ai-compose", { body: {
        mode: "chat", draft, today: format(new Date(), "yyyy-MM-dd"), materials,
        messages: history.filter(m => m.content !== OPENING).map(({ role, content }) => ({ role, content })),
      } });
      if (error || data?.error) {
        let reason = data?.error || "A resposta não foi concluída. Sua conversa foi mantida.";
        if (error && "context" in error && error.context instanceof Response) { try { reason = (await error.context.json()).error || reason; } catch { /* keep the safe fallback */ } }
        setFailed(true); toast.error(reason); return;
      }
      setDraft(validateItineraryDraft(data.draft));
      setMessages(h => [...h, { role: "assistant", content: String(data.reply || "Atualizei a prévia. Confira ao lado.") }]);
    } catch { setFailed(true); toast.error("A resposta não foi concluída. Sua conversa foi mantida."); }
    finally { lock.current = false; setBusy(false); }
  };

  const missing = draft ? itineraryAiMissing(draft, client?.id) : [];
  const canGenerate = !!draft && !!client && !missing.length && !busy && !generating;
  // Nothing is created before this explicit confirmation.
  const generate = async () => {
    if (lock.current || !draft || !client || missing.length) return;
    if (!canUse) { toast.error("Limite diário de roteiros atingido. Tente novamente amanhã ou mude de plano."); setConfirm(false); return; }
    lock.current = true; setGenerating(true); setConfirm(false);
    try {
      const itinerary = await createItineraryWithAI(briefingToFormData(draftToBriefing(draft, client)));
      try { await incrementUsage(); } catch { /* the itinerary exists; the counter is reconciled by the server */ }
      toast.success("Roteiro gerado. Revise os dias antes de publicar.");
      navigate(nav.itinerary(itinerary.id));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível gerar o roteiro. A conversa e a prévia foram mantidas.");
    } finally { lock.current = false; setGenerating(false); }
  };

  const disabled = busy || generating;
  const chat = (<section aria-label="Conversa do roteiro" className="flex min-h-[560px] max-h-[1000px] flex-col rounded-2xl border bg-card shadow-sm">
    <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
      {messages.map((m, i) => <div key={i} className={m.role === "user" ? "ml-auto max-w-[90%] rounded-2xl bg-primary p-3 text-primary-foreground" : "max-w-[90%] rounded-2xl bg-muted p-3"}>
        <p className="break-words whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
        {!!m.files?.length && <p className="mt-2 break-words text-xs opacity-80">{m.files.join(" · ")}</p>}
      </div>)}
      {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Pensando no melhor caminho para esta viagem…</p>}
      {failed && <p role="alert" className="text-sm text-destructive">Sua conversa e os arquivos foram mantidos. Envie a mensagem de novo quando quiser; cada resposta conta como um uso de IA.</p>}
      <div ref={endRef} />
    </div>
    <form className="flex items-end gap-2 border-t p-3" onSubmit={e => { e.preventDefault(); void send(input); }}>
      <input type="file" ref={fileRef} multiple accept=".pdf,.txt,.jpg,.jpeg,.png,.webp" className="hidden" aria-label="Materiais do roteiro" onChange={e => { const files = Array.from(e.target.files || []); e.target.value = ""; if (files.length) void send(input, files); }} />
      <Button type="button" variant="outline" size="icon" aria-label="Anexar material da viagem" disabled={disabled} onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" /></Button>
      <Textarea aria-label="Mensagem para a assistente" placeholder="Conte como é a viagem ou peça um ajuste…" rows={2} className="min-h-[48px] flex-1 resize-none" value={input} disabled={generating} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} />
      <Button size="icon" type="submit" aria-label="Enviar mensagem" disabled={!input.trim() || disabled}><Send className="h-4 w-4" /></Button>
    </form>
  </section>);

  const nights = draft ? draftNights(draft.start_date, draft.end_date) : 0;
  const kids = draft?.children_ages.length ?? 0;
  const facts: [string, string][] = draft ? ([
    ["Ritmo", label(PACE_OPTIONS, draft.pace)],
    ["Investimento", label(INVESTMENT_OPTIONS, draft.investment)],
    ["Interesses", [...draft.interests.filter(i => i !== "outro").map(i => label(INTEREST_OPTIONS, i)), draft.other_interest].filter(Boolean).join(", ")],
    ["Ocasião", draft.occasion],
    ["Pedido indispensável", draft.essential_request],
    ["Precisa entrar", draft.must_include],
    ["Evitar", draft.avoid],
    ["Cuidados", draft.accessibility],
    ["Pausas", draft.breaks],
    ["Chegada", journeyText(draft.arrival)],
    ["Retorno", journeyText(draft.departure)],
    ["Observações", draft.notes],
  ] as [string, string][]).filter(([, value]) => value) : [];
  const preview = (<section aria-label="Prévia do roteiro" className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm">
    <h2 className="flex items-center gap-2 text-lg font-semibold"><MapIcon className="h-5 w-5" />Prévia do roteiro</h2>
    <ClientSelector value={client} onChange={generating ? () => {} : setClient} required />
    {!draft ? <p className="text-sm text-muted-foreground">O esqueleto da viagem aparece aqui conforme a conversa avança.</p> : <>
      <div className="rounded-xl bg-muted/50 p-3">
        <h3 className="break-words font-semibold">{draft.stages.map(s => s.city).join(" · ") || "Destino a definir"}</h3>
        <p className="text-sm text-muted-foreground">{draft.start_date && draft.end_date ? `${day(draft.start_date)} a ${day(draft.end_date)}${nights > 0 ? ` · ${nights} ${nights === 1 ? "noite" : "noites"}` : ""}` : "Datas a definir"}</p>
        <p className="text-sm text-muted-foreground">{draft.adults > 0 ? `${draft.adults} ${draft.adults === 1 ? "adulto" : "adultos"}` : "Adultos a informar"}{kids > 0 ? ` e ${kids} ${kids === 1 ? "criança" : "crianças"} (${draft.children_ages.map(a => a === null ? "idade a definir" : `${a} anos`).join(", ")})` : ""}{draft.origin ? ` · saindo de ${draft.origin}` : ""}</p>
      </div>
      {!!draft.stages.length && <ol className="space-y-2">{draft.stages.map((s, i) => <li key={`${s.city}-${i}`} className="rounded-xl border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="break-words font-medium">{s.city}</h3><Badge variant="secondary">{s.nights} {s.nights === 1 ? "noite" : "noites"}</Badge></div>
        <p className="mt-1 break-words text-xs text-muted-foreground">{[i > 0 ? `Chegada: ${s.transport === "a_definir" ? "transporte a definir" : TRANSPORT_MODE_LABELS[s.transport]}` : "", s.lodging === "definido" ? s.hotel : s.lodging === "sugestoes" ? "Com sugestões de hospedagem" : "Hospedagem a definir"].filter(Boolean).join(" · ")}</p>
        {s.why && <p className="mt-2 break-words text-sm">{s.why}</p>}
      </li>)}</ol>}
      {!!draft.outline.length && <div className="space-y-2"><h3 className="text-sm font-semibold">Linha da viagem</h3>{draft.outline.map((o, i) => <div key={i} className="border-l-2 border-primary/40 pl-3"><p className="break-words text-sm font-medium">{o.title}</p><p className="break-words text-sm text-muted-foreground">{o.detail}</p></div>)}</div>}
      {!!draft.commitments.length && <div className="space-y-1"><h3 className="text-sm font-semibold">Já reservado</h3>{draft.commitments.map((c, i) => <p key={i} className="break-words text-sm">{[c.description, day(c.date), c.time].filter(Boolean).join(" · ")}</p>)}</div>}
      {!!facts.length && <dl className="space-y-1 text-sm">{facts.map(([name, value]) => <div key={name} className="break-words"><dt className="inline font-medium">{name}: </dt><dd className="inline whitespace-pre-wrap">{value}</dd></div>)}</dl>}
      {!!draft.insights.length && <div className="space-y-2 rounded-xl bg-muted/50 p-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><Lightbulb className="h-4 w-4" />Olhar de consultora</h3>{draft.insights.map((t, i) => <p key={i} className="break-words text-sm">{t}</p>)}</div>}
      {!!draft.questions.length && <div className="space-y-1 rounded-xl border p-3"><h3 className="text-sm font-medium">Em aberto</h3>{draft.questions.map((q, i) => <p key={i} className="break-words text-sm text-muted-foreground">{q}</p>)}<p className="text-xs text-muted-foreground">Responda no chat ou siga assim mesmo: o roteiro trata esses pontos como flexíveis.</p></div>}
      {!!missing.length && <div className="space-y-1 text-sm text-muted-foreground">{missing.map(m => <p key={m}>{m}</p>)}</div>}
      <Button className="w-full" disabled={!canGenerate} onClick={() => setConfirm(true)}><Check className="h-4 w-4" />Revisar e gerar roteiro</Button>
      <p className="text-xs text-muted-foreground">Ao gerar, o sistema monta o dia a dia e abre o roteiro no editor para os ajustes finais. Nada é publicado automaticamente.</p>
    </>}
  </section>);

  return <DashboardLayout><div className="mx-auto max-w-7xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div>
      <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold"><Sparkles className="h-6 w-6 text-primary" />Criar roteiro com IA<Badge variant="outline">Em teste</Badge></h1>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Converse livremente sobre a viagem: a assistente interpreta o pedido, sugere a melhor divisão e ajusta com você. Revise a prévia antes de gerar.</p>
      <p className="mt-1 text-xs text-muted-foreground">Aceita PDF, TXT, JPG, PNG ou WebP · até {MAX_FILES} arquivos de 5 MB, lidos apenas durante a conversa. Sugestões de destino são um ponto de partida: confirme preços, horários e disponibilidade. Cada resposta usa a cota de IA do plano.</p>
    </div><Button variant="ghost" asChild><Link to={nav.itinerary()}><ArrowLeft className="h-4 w-4" />Voltar</Link></Button></header>
    {status.isLoading ? <p>Verificando acesso…</p> : status.isError ? <div role="alert"><p>Não foi possível verificar seu acesso.</p><Button variant="outline" onClick={() => status.refetch()}>Tentar novamente</Button></div> : !status.data?.eligible ? <p role="alert">Sua conta não tem acesso à criação de roteiros com IA.</p> : <>
      <Tabs value={tab} onValueChange={setTab} className="md:hidden"><TabsList className="grid w-full grid-cols-2"><TabsTrigger value="chat">Conversa</TabsTrigger><TabsTrigger value="preview">Prévia</TabsTrigger></TabsList></Tabs>
      <div className="grid items-start gap-5 md:grid-cols-2"><div className={tab === "chat" ? "" : "hidden md:block"}>{chat}</div><div className={tab === "preview" ? "" : "hidden md:block"}>{preview}</div></div>
    </>}
    <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent><DialogHeader><DialogTitle>Gerar o roteiro</DialogTitle>
      <DialogDescription>Cliente: {client?.name}. {draft?.stages.map(s => `${s.city} (${s.nights} ${s.nights === 1 ? "noite" : "noites"})`).join(", ")}, de {day(draft?.start_date ?? "")} a {day(draft?.end_date ?? "")}. O sistema vai montar o dia a dia com base nesta prévia e abrir o roteiro para você revisar. Conta como um roteiro do seu plano.</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" onClick={() => setConfirm(false)}>Voltar à conversa</Button><Button onClick={() => void generate()}>Confirmar e gerar roteiro</Button></DialogFooter>
    </DialogContent></Dialog>
    <AIGeneratingOverlay visible={generating} />
  </div></DashboardLayout>;
}
