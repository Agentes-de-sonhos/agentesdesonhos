import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Mail, Sparkles } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { CLIENT_STATUS_LABELS, type ClientStatus } from "@/types/crm";

const ORDER: ClientStatus[] = ["fidelizado", "cliente_ativo", "em_negociacao", "lead"];

interface Preview {
  counts: Record<ClientStatus, number>;
  sender: string;
  own_domain: boolean;
  has_site: boolean;
  previous: { statuses: string[]; sent: number; created_at: string }[];
  excerpt: string;
  image_url: string | null;
}

async function call(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("blog-newsletter", { body });
  if (error) {
    let msg = "Não foi possível concluir agora.";
    if (error instanceof FunctionsHttpError) {
      try { msg = (await error.context.json())?.error ?? msg; } catch { /* mantém padrão */ }
    }
    throw new Error(msg);
  }
  return data;
}

export function BlogNewsletterDialog({ postId, title, open, onOpenChange }: { postId: string; title: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selected, setSelected] = useState<ClientStatus[]>(["fidelizado", "cliente_ativo"]);
  const [subject, setSubject] = useState("");
  const [teaser, setTeaser] = useState("");
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPreview(null);
    setSubject(`Novo no blog: ${title}`.slice(0, 150));
    setTeaser("");
    call({ mode: "preview", post_id: postId }).then((p: Preview) => { setPreview(p); setTeaser(p.excerpt ?? ""); }).catch((e) => { toast.error(e.message); onOpenChange(false); });
  }, [open, postId, title, onOpenChange]);

  const total = preview ? selected.reduce((n, s) => n + (preview.counts[s] ?? 0), 0) : 0;
  const toggle = (s: ClientStatus) => setSelected((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const send = async () => {
    setBusy(true);
    try {
      const r = await call({ mode: "send", post_id: postId, statuses: selected, subject, teaser });
      toast.success(`E-mail enviado para ${r.sent} cliente(s).`);
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const writeWithAi = async () => {
    setWriting(true);
    try {
      const r = await call({ mode: "compose", post_id: postId });
      setSubject(r.subject);
      setTeaser(r.teaser);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setWriting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Enviar artigo aos clientes</DialogTitle>
          <DialogDescription>Os clientes recebem um e-mail com a imagem principal, o título, a chamada e o botão para ler o artigo no site.</DialogDescription>
        </DialogHeader>
        {!preview ? (
          <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-2">
              <Label>Quem vai receber</Label>
              {ORDER.map((s) => (
                <label key={s} className="flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2">
                  <Checkbox checked={selected.includes(s)} onCheckedChange={() => toggle(s)} />
                  <span className="flex-1 text-sm">{CLIENT_STATUS_LABELS[s]}</span>
                  <span className="text-xs text-muted-foreground">{preview.counts[s] ?? 0} com e-mail</span>
                </label>
              ))}
            </div>
            {preview.image_url ? (
              <img src={preview.image_url} alt="Imagem principal do artigo" className="aspect-[16/9] w-full rounded-lg object-cover" />
            ) : (
              <p className="text-xs text-muted-foreground">Este artigo não tem capa nem imagens: o e-mail sai sem foto.</p>
            )}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="nl-subject">Assunto</Label>
                <Button type="button" variant="outline" size="sm" onClick={writeWithAi} disabled={writing || busy}>
                  {writing ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-2 h-3.5 w-3.5" />}
                  Escrever com IA
                </Button>
              </div>
              <Input id="nl-subject" value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nl-teaser">Chamada do e-mail</Label>
              <Textarea id="nl-teaser" rows={4} value={teaser} maxLength={400} onChange={(e) => setTeaser(e.target.value)} placeholder="Texto curto que desperta a vontade de ler o artigo" />
            </div>
            <p className="text-xs text-muted-foreground">
              Remetente: <strong>{preview.sender}</strong>
              {!preview.own_domain && " — quando o domínio da agência for verificado para envio, o e-mail passa a sair por ele automaticamente."}
              {" "}As respostas chegam no e-mail da agência.
            </p>
            {!preview.has_site && <p className="text-xs text-destructive">A agência precisa de um site ativo para o link do artigo.</p>}
            {preview.previous.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Já enviado: {preview.previous.map((p) => `${new Date(p.created_at).toLocaleDateString("pt-BR")} (${p.sent})`).join(", ")}
              </p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={send} disabled={!preview || busy || writing || total === 0 || !preview.has_site || !subject.trim()}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
            Enviar para {total} cliente(s)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
