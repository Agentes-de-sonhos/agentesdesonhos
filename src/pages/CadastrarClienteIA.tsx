import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Check, Loader2, Paperclip, Send, Sparkles, Trash2, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { useClientAiStatus } from "@/hooks/useClientAiStatus";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { prepareQuoteFile, type QuoteAiMaterial } from "@/lib/quoteAiFiles";
import { validateQuoteMaterials } from "../../supabase/functions/_shared/quoteAiAttachments";
import {
  clientAiIssues, findExistingClients, newClientSavePlan, saveClientAiDraft, validateClientAiDraft,
  type ClientAiClient, type ClientAiDraft, type ClientAiPerson,
} from "@/lib/clientAi";

type Message = { role: "assistant" | "user"; content: string; files?: string[] };
type Material = QuoteAiMaterial & { file: File };
type Field = { key: keyof ClientAiClient; label: string; type?: string; max: number };

const OPENING = "Quem vamos cadastrar? Pode mandar só o nome, colar uma mensagem do cliente ou enviar a foto do RG, da CNH ou do passaporte. Eu organizo os dados e pergunto o que faltar.";
const PERSON_FIELDS: Field[] = [
  { key: "name", label: "Nome completo", max: 160 },
  { key: "birth_date", label: "Nascimento", type: "date", max: 10 },
  { key: "nationality", label: "Nacionalidade", max: 80 },
  { key: "cpf", label: "CPF", max: 20 },
  { key: "passport", label: "Passaporte", max: 30 },
  { key: "passport_expiry", label: "Validade do passaporte", type: "date", max: 10 },
  { key: "notes", label: "Observações", max: 1000 },
];
const CLIENT_FIELDS: Field[] = [
  PERSON_FIELDS[0],
  { key: "phone", label: "Telefone / WhatsApp", type: "tel", max: 40 },
  { key: "email", label: "E-mail", type: "email", max: 160 },
  { key: "city", label: "Cidade", max: 120 },
  ...PERSON_FIELDS.slice(1),
];

function PersonFields({ person, fields, disabled, onChange }: {
  person: ClientAiPerson | ClientAiClient; fields: Field[]; disabled: boolean; onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map(f => {
        const id = `${person.id}-${f.key}`;
        return (
          <div key={f.key} className={f.key === "name" || f.key === "notes" ? "space-y-1 sm:col-span-2" : "space-y-1"}>
            <Label htmlFor={id} className="text-xs text-muted-foreground">{f.label}</Label>
            <Input id={id} type={f.type || "text"} maxLength={f.max} disabled={disabled}
              value={String((person as Record<string, unknown>)[f.key] ?? "")} onChange={e => onChange(f.key, e.target.value)} />
          </div>
        );
      })}
    </div>
  );
}

export default function CadastrarClienteIA() {
  const nav = useAdminNav(), navigate = useNavigate(), { user } = useAuth(), { agencyOwnerId } = useAgencyOwnerId();
  const queryClient = useQueryClient(), status = useClientAiStatus();
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: OPENING }]);
  const [input, setInput] = useState(""), [draft, setDraft] = useState<ClientAiDraft | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const [tab, setTab] = useState("chat"), [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null), lock = useRef(false), plan = useRef(newClientSavePlan());
  const savingStarted = plan.current.created.size > 0;
  const ownerId = agencyOwnerId || user?.id || "";
  const backTo = nav.crm("clientes");

  const contactKey = (draft?.clients || []).map(c => `${c.id}|${c.email}|${c.phone}`).join(";");
  const existing = useQuery({
    queryKey: ["client-ai-existing", ownerId, contactKey], enabled: !!ownerId && !!draft?.clients.length && !savingStarted,
    staleTime: 60_000, refetchOnWindowFocus: false,
    queryFn: () => findExistingClients(validateClientAiDraft(draft), ownerId),
  });
  const matches = existing.data || [];
  const emailTaken = matches.filter(m => m.by === "email");

  const run = async (history: Message[], mats: Material[]) => {
    const fresh = mats.filter(m => !m.sent && m.status === "ok");
    setFailed(false);
    try {
      const payload = validateQuoteMaterials(fresh.map(m => ({ name: m.name, text: m.text, images: m.images })));
      const { data, error } = await supabase.functions.invoke("client-ai-compose", {
        body: { mode: "chat", draft, messages: history.filter(m => m.content !== OPENING).map(({ role, content }) => ({ role, content })), materials: payload },
      });
      if (error || data?.error) {
        let message = data?.error || "A leitura não foi concluída. Sua conversa foi mantida.";
        if (error && "context" in error && error.context instanceof Response) { try { message = (await error.context.json()).error || message; } catch { /* keep safe fallback */ } }
        throw new Error(message);
      }
      setDraft(validateClientAiDraft(data.draft));
      setMaterials(all => all.map(m => fresh.some(s => s.id === m.id) ? { ...m, sent: true, images: undefined } : m));
      setMessages(h => [...h, { role: "assistant", content: String(data.reply || "Prévia atualizada. Confira antes de salvar.") }]);
    } catch (e) { setFailed(true); toast.error(e instanceof Error ? e.message : "Falha na leitura."); }
  };

  const send = async (text: string, files: File[] = []) => {
    if (lock.current || savingStarted || (!text.trim() && !files.length)) return;
    if (materials.length + files.length > 10) { toast.error("Use até 10 arquivos por conversa, de até 5 MB cada."); return; }
    if (text.length > 8000) { toast.error("Divida o texto em mensagens de até 8.000 caracteres."); return; }
    lock.current = true; setBusy(true);
    try {
      const keys = new Set(materials.map(m => `${m.file.name}:${m.file.size}:${m.file.lastModified}`));
      const fresh = files.filter(f => { const key = `${f.name}:${f.size}:${f.lastModified}`; if (keys.has(key)) return false; keys.add(key); return true; });
      if (files.length && !fresh.length && !text.trim()) { toast.info("Esses arquivos já foram enviados."); return; }
      const read = await Promise.all(fresh.map(async (file): Promise<Material> => {
        const id = crypto.randomUUID();
        try { return { ...await prepareQuoteFile(file), id, file, status: "ok", sent: false }; }
        catch (e) { return { id, file, name: file.name, text: "", status: "falhou", sent: false, error: e instanceof Error ? e.message : "Arquivo ilegível." }; }
      }));
      const all = [...materials, ...read]; setMaterials(all);
      const msg: Message = { role: "user", content: text.trim() || "Leia estes documentos e preencha o cadastro.", files: fresh.map(f => f.name) };
      const history = [...messages, msg]; setMessages(history); setInput("");
      if (read.some(m => m.status === "falhou")) toast.error("Há arquivos que não puderam ser lidos. Remova-os ou envie uma foto mais nítida.");
      if (text.trim() || read.some(m => m.status === "ok")) await run(history, all);
    } finally { lock.current = false; setBusy(false); }
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!draft || !user || !ownerId) throw new Error("Revise os dados obrigatórios.");
      const clean = validateClientAiDraft(draft);
      if (clientAiIssues(clean).length) throw new Error("Revise os dados obrigatórios.");
      return saveClientAiDraft(plan.current, clean, ownerId, user.id);
    },
    onSuccess: count => {
      for (const key of ["clients", "clients-paged", "clients-total", "clients-phone-index", "travelers", "agenda-events"]) void queryClient.invalidateQueries({ queryKey: [key] });
      toast.success(count === 1 ? "Cliente cadastrado." : `${count} clientes cadastrados.`);
      navigate(backTo);
    },
    onError: e => {
      const some = plan.current.created.size > 0;
      toast.error(e instanceof Error && e.message.startsWith("Já existe")
        ? `${e.message}${some ? " Os clientes anteriores já foram salvos." : ""}`
        : some ? "Parte do cadastro já foi salva. Clique em Tentar salvar novamente para continuar sem duplicar."
        : "Não foi possível salvar. A prévia foi mantida.");
      setConfirm(false);
    },
    onSettled: () => { lock.current = false; },
  });

  const issues = draft ? clientAiIssues(draft) : [];
  const pendingFiles = materials.some(m => m.status !== "ok" || !m.sent);
  const canSave = !!draft && !issues.length && !emailTaken.length && !pendingFiles && !busy && !failed && !existing.isFetching && !existing.isError;
  const saveClick = () => { if (lock.current) return; lock.current = true; save.mutate(); };
  const locked = busy || savingStarted || save.isPending;
  /** Clients already saved stay frozen; the others remain editable so a refused one can be fixed or removed. */
  const frozen = (id: string) => busy || save.isPending || plan.current.created.has(id);

  const editClient = (id: string, key: string, value: string) =>
    setDraft(d => d && { ...d, clients: d.clients.map(c => c.id === id ? { ...c, [key]: value } : c) });
  const editTraveler = (clientId: string, id: string, key: string, value: string) =>
    setDraft(d => d && { ...d, clients: d.clients.map(c => c.id === clientId ? { ...c, travelers: c.travelers.map(t => t.id === id ? { ...t, [key]: value } : t) } : c) });
  const removeClient = (id: string) => setDraft(d => d && { ...d, clients: d.clients.filter(c => c.id !== id) });
  const removeTraveler = (clientId: string, id: string) =>
    setDraft(d => d && { ...d, clients: d.clients.map(c => c.id === clientId ? { ...c, travelers: c.travelers.filter(t => t.id !== id) } : c) });

  const chat = (
    <section aria-label="Conversa do cadastro" className="flex min-h-[560px] max-h-[1000px] flex-col rounded-2xl border bg-card shadow-sm">
      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[90%] rounded-2xl bg-primary p-3 text-primary-foreground" : "max-w-[90%] rounded-2xl bg-muted p-3"}>
            <p className="break-words whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
            {!!m.files?.length && <p className="mt-2 break-words text-xs opacity-80">{m.files.join(" · ")}</p>}
          </div>
        ))}
        {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Lendo e organizando o cadastro…</p>}
        {failed && <p role="alert" className="text-sm text-destructive">A conversa e os arquivos foram mantidos. Você pode corrigir a mensagem ou pedir uma nova leitura; ela contará como outro uso de IA.</p>}
      </div>
      {!!materials.length && (
        <div className="space-y-2 border-t p-3">
          {materials.map(m => (
            <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="break-words">{m.name} · {m.status === "falhou" ? m.error : m.sent ? "Lido" : "Aguardando leitura"}</span>
              <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" disabled={locked} aria-label={`Remover arquivo ${m.name}`}
                onClick={() => setMaterials(a => a.filter(x => x.id !== m.id))}><X className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
      <form className="flex items-end gap-2 border-t p-3" onSubmit={e => { e.preventDefault(); void send(input); }}>
        <input type="file" ref={fileRef} multiple accept=".pdf,.txt,.jpg,.jpeg,.png,.webp" className="hidden" aria-label="Documentos do cliente"
          onChange={e => { const files = Array.from(e.target.files || []); e.target.value = ""; if (files.length) void send(input, files); }} />
        <Button type="button" variant="outline" size="icon" aria-label="Anexar documentos" disabled={locked} onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" /></Button>
        <Textarea aria-label="Mensagem para a assistente" placeholder="Ex.: Novo cliente Renato Gonçalves, 11 98765-4321…" rows={2} className="min-h-[48px] flex-1 resize-none"
          value={input} disabled={savingStarted} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} />
        <Button size="icon" type="submit" aria-label="Enviar mensagem" disabled={!input.trim() || locked}><Send className="h-4 w-4" /></Button>
      </form>
    </section>
  );

  const preview = (
    <section aria-label="Prévia do cadastro" className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><UserRound className="h-5 w-5" />Prévia do cadastro</h2>
      {savingStarted && <p className="text-sm text-muted-foreground">Parte do cadastro já foi salva. Os dados estão preservados para continuar sem duplicar.</p>}
      {!draft?.clients.length ? (
        <p className="text-sm text-muted-foreground">Os dados aparecerão aqui depois da primeira mensagem ou documento. Nada é salvo antes da sua confirmação.</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">Confira e ajuste o que quiser diretamente nos campos, ou peça a correção na conversa.</p>
          {draft.clients.map((c, i) => {
            const match = matches.find(m => m.clientId === c.id);
            return (
              <article key={c.id} aria-label={`Cliente ${i + 1}`} className="space-y-3 rounded-xl border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">Cliente {draft.clients.length > 1 ? i + 1 : ""}{plan.current.created.has(c.id) ? " · já salvo" : ""}</Badge>
                  <Button size="sm" variant="ghost" disabled={frozen(c.id)} onClick={() => removeClient(c.id)}><Trash2 className="h-4 w-4" />Remover</Button>
                </div>
                {match && (
                  <p role="alert" className={match.by === "email" ? "text-sm text-destructive" : "text-sm text-amber-700"}>
                    {match.by === "email"
                      ? `Este e-mail já é do cliente ${match.existingName}. Troque o e-mail ou remova este cadastro da prévia.`
                      : `Este telefone já está no cadastro de ${match.existingName}. Confira se não é a mesma pessoa antes de salvar.`}
                  </p>
                )}
                <PersonFields person={c} fields={CLIENT_FIELDS} disabled={frozen(c.id)} onChange={(k, v) => editClient(c.id, k, v)} />
                {c.travelers.map((t, j) => (
                  <div key={t.id} role="group" aria-label={`Acompanhante ${j + 1} de ${c.name || "cliente"}`} className="space-y-3 rounded-lg bg-muted/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">Acompanhante {j + 1}</p>
                      <Button size="sm" variant="ghost" disabled={frozen(c.id)} onClick={() => removeTraveler(c.id, t.id)}><Trash2 className="h-4 w-4" />Remover</Button>
                    </div>
                    <PersonFields person={t} fields={PERSON_FIELDS} disabled={frozen(c.id)} onChange={(k, v) => editTraveler(c.id, t.id, k, v)} />
                  </div>
                ))}
              </article>
            );
          })}
          {!!draft.questions.length && (
            <div className="space-y-1 rounded-xl border p-3">
              <h3 className="text-sm font-medium">Ainda em aberto (opcional)</h3>
              {draft.questions.map((q, i) => <p key={i} className="text-sm text-muted-foreground">{q}</p>)}
            </div>
          )}
          {!!issues.length && <div className="space-y-1 text-sm text-destructive">{issues.map(m => <p key={m}>{m}</p>)}</div>}
          {existing.isError && <p role="alert" className="text-sm text-destructive">Não foi possível conferir se já existe cadastro com estes contatos. <button type="button" className="underline" onClick={() => existing.refetch()}>Tentar novamente</button></p>}
          {pendingFiles && !busy && <p className="text-sm text-muted-foreground">Remova os arquivos que não foram lidos antes de salvar.</p>}
          <Button className="w-full" disabled={!canSave || save.isPending} onClick={() => setConfirm(true)}>
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {savingStarted ? "Tentar salvar novamente" : "Revisar e salvar no CRM"}
          </Button>
        </>
      )}
    </section>
  );

  const total = draft?.clients.length || 0, companions = draft?.clients.reduce((n, c) => n + c.travelers.length, 0) || 0;
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold"><Sparkles className="h-6 w-6 text-primary" />Cadastrar cliente com IA<Badge variant="outline">Em teste</Badge></h1>
            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Cadastre por conversa: mande o nome, cole uma mensagem ou envie a foto do documento. Você revisa tudo antes de salvar.</p>
            <p className="mt-1 text-xs text-muted-foreground">PDF, TXT, JPG, PNG ou WebP · até 10 arquivos de 5 MB. Os arquivos servem só para a leitura e não ficam guardados. Envie apenas documentos que o cliente autorizou. Cada leitura usa a cota de IA do plano.</p>
          </div>
          <Button variant="ghost" asChild><Link to={backTo}><ArrowLeft className="h-4 w-4" />Voltar</Link></Button>
        </header>
        {status.isLoading ? <p>Verificando acesso…</p>
          : status.isError ? <div role="alert"><p>Não foi possível verificar seu acesso.</p><Button variant="outline" onClick={() => status.refetch()}>Tentar novamente</Button></div>
          : !status.data?.eligible ? <p role="alert">Sua conta não tem acesso ao cadastro de clientes com IA.</p>
          : (
            <>
              <Tabs value={tab} onValueChange={setTab} className="md:hidden">
                <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="chat">Conversa</TabsTrigger><TabsTrigger value="preview">Prévia{total ? ` (${total})` : ""}</TabsTrigger></TabsList>
              </Tabs>
              <div className="grid items-start gap-5 md:grid-cols-2">
                <div className={tab === "chat" ? "" : "hidden md:block"}>{chat}</div>
                <div className={tab === "preview" ? "" : "hidden md:block"}>{preview}</div>
              </div>
            </>
          )}
        <Dialog open={confirm} onOpenChange={o => { if (!save.isPending) setConfirm(o); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar cadastro</DialogTitle>
              <DialogDescription>
                {total === 1 ? `Será cadastrado 1 cliente: ${draft?.clients[0]?.name}.` : `Serão cadastrados ${total} clientes: ${draft?.clients.map(c => c.name).join(", ")}.`}
                {companions ? ` Com ${companions} acompanhante(s).` : ""} Os documentos enviados não serão guardados.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" disabled={save.isPending} onClick={() => setConfirm(false)}>Voltar à revisão</Button>
              <Button disabled={save.isPending} onClick={saveClick}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Confirmar e salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
