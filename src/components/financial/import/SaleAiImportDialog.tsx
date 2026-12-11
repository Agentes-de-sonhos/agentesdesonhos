import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText, Loader2, Sparkles, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ServiceSelect } from "@/components/financial/commission/ServiceSelect";
import { SaleCommissionFields, suggestionToPatch, useCommissionSuggestion } from "@/components/financial/commission/SaleCommissionFields";
import { SupplierSelector } from "@/components/financial/SupplierSelector";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { useAgencySupplierTerms } from "@/hooks/useAgencySupplierTerms";
import { useSupplierServiceRules } from "@/hooks/useSupplierServiceCatalog";
import { supabase } from "@/integrations/supabase/client";
import { resolveCommissionSuggestion } from "@/lib/supplierCommissionRules";
import {
  matchSaleSupplier, normalizeSaleAiBlock, validateImportedSaleStep, type ImportedSaleDraft, type SaleSupplierOption,
  SALE_AI_MAX_FILES, SALE_AI_MAX_PDF, SALE_AI_MAX_SERVICES, SALE_AI_MAX_TEXT,
} from "@/lib/saleAiImport";

const STAGES = ["Dados do serviço", "Comissão", "Recebimento", "Nota fiscal"];
const PAYMENT_LABELS: Record<string, string> = {
  manual: "Data manual", after_sale: "Após a venda", after_travel: "Após a viagem",
  after_invoice_issued: "Após emissão da nota", after_invoice_sent: "Após envio da nota",
};
const formatPrice = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
type Phase = "upload" | "review" | "confirm" | "done";
interface Props {
  mode: "create" | "edit";
  onClose: () => void;
  onConfirm: (products: ImportedSaleDraft[], destination?: string) => void | Promise<void>;
}
interface DocumentInput { name: string; file?: File; text?: string }

async function getImportError(error: unknown, fallback: string) {
  const context = (error as { context?: Response })?.context;
  try {
    const data = await context?.json();
    if (typeof data?.error_message === "string") return data.error_message;
  } catch { /* no structured error */ }
  return fallback;
}

export function SaleAiImportDialog({ mode, onClose, onConfirm }: Props) {
  const { agencyOwnerId } = useAgencyOwnerId();
  const { data: terms } = useAgencySupplierTerms();
  const { data: rules } = useSupplierServiceRules();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [phase, setPhase] = useState<Phase>("upload");
  const [queue, setQueue] = useState<ImportedSaleDraft[]>([]);
  const [batch, setBatch] = useState<ImportedSaleDraft[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [remainingCount, setRemainingCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState(0);
  const [destination, setDestination] = useState<string>();
  const [failures, setFailures] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [retryOnly, setRetryOnly] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [confirmedCount, setConfirmedCount] = useState(0);
  const request = useRef<AbortController>();
  const isSaving = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0; }, [phase, index, stage]);

  const current = batch[index];
  const applyTerms = (draft: ImportedSaleDraft, operatorId: string | null): ImportedSaleDraft => {
    if (!operatorId) return draft;
    const defaults = terms?.byOperator.get(operatorId);
    const commission = draft.commission_kind ? null : suggestionToPatch(resolveCommissionSuggestion({
      operatorId, serviceKey: draft.service_key, rules: rules || [], legacy: defaults ?? null,
    }));
    return {
      ...draft, ...(commission || {}),
      // A date explícita não pode ser sobrescrita por uma regra genérica.
      payment_rule: draft.expected_date ? "manual" : draft.payment_rule === "manual" && defaults?.payment_rule ? defaults.payment_rule : draft.payment_rule,
      payment_days: !draft.paymentDaysKnown && !draft.expected_date ? defaults?.payment_days ?? draft.payment_days : draft.payment_days,
      paymentDaysKnown: draft.paymentDaysKnown || (!draft.expected_date && defaults?.payment_days != null),
      requires_invoice: draft.invoiceRequirementKnown ? draft.requires_invoice : defaults?.requires_invoice ?? draft.requires_invoice,
      invoiceRequirementKnown: draft.invoiceRequirementKnown || !!defaults,
    };
  };
  const patch = (values: Partial<ImportedSaleDraft>) => setBatch(prev => prev.map((d, i) => i === index ? { ...d, ...values } : d));
  const suggestion = useCommissionSuggestion(current ?? { commission_value: 0, sale_price: 0, non_commissionable_taxes: 0 }, patch, current?._tempId ?? "");
  const selected = batch.filter(d => !skipped.includes(d._tempId));
  const begin = (items: ImportedSaleDraft[]) => {
    setBatch(items.slice(0, SALE_AI_MAX_SERVICES));
    setQueue(items.slice(SALE_AI_MAX_SERVICES));
    setRemainingCount(items.length);
    setIndex(0); setStage(0); setSkipped([]); setRetryOnly(false); setPhase("review"); setError("");
  };

  const addFiles = (next: File[]) => {
    if (files.length + next.length > SALE_AI_MAX_FILES) {
      setError("Selecione até cinco arquivos por vez. Remova um arquivo para trocar.");
      return;
    }
    if (next.some(f => !/\.(pdf|txt)$/i.test(f.name) || f.size === 0 || f.size > SALE_AI_MAX_PDF)) {
      setError("Use PDFs ou TXT não vazios, de até 10 MB por arquivo.");
      return;
    }
    setFiles(prev => [...prev, ...next.filter(f => !prev.some(x => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified))]);
    setError("");
  };

  async function analyze() {
    if (request.current || (!files.length && !text.trim())) return;
    const controller = new AbortController();
    request.current = controller;
    setError(""); setFailures([]); setAnalyzing(true);
    const docs: DocumentInput[] = files.map(file => ({ name: file.name, file }));
    if (text.trim()) docs.push({ name: "Texto colado", text: text.trim() });
    setProgress({ done: 0, total: docs.length });
    const invoke = (body: Record<string, unknown>) => supabase.functions.invoke("import-full-package", {
      body: { ...body, saleAction: mode }, signal: controller.signal,
    });
    try {
      // No document is sent to an older import endpoint that archives source data.
      const cap = await invoke({ financialSale: "capability" });
      if (cap.data?.financial_sale_version !== 1) {
        const reason = await getImportError(cap.error, "");
        if ((cap.error as { context?: Response })?.context?.status === 403) throw new Error(reason || "Você não tem permissão para usar IA nesta venda.");
        throw new Error("A importação financeira por IA ainda não está disponível neste ambiente. Nenhum arquivo foi enviado.");
      }
      const { fileToBase64Async } = await import("@/lib/fullPackageImportPayload");
      const results: { drafts: ImportedSaleDraft[]; destination?: string }[] = [];
      const errors: string[] = [];
      // Two simultaneous requests, independent source and explicit partial-failure reporting.
      for (let start = 0; start < docs.length; start += 2) {
        const chunk = await Promise.all(docs.slice(start, start + 2).map(async source => {
          try {
            const pdf = source.file && /\.pdf$/i.test(source.file.name) ? source.file : undefined;
            const content = source.text ?? (source.file && !pdf ? (await source.file.text()).trim() : undefined);
            if (!pdf && (!content || content.length > SALE_AI_MAX_TEXT)) throw new Error("O texto deve ter de 1 a 60 mil caracteres.");
            const data = pdf
              ? { fileBase64: await fileToBase64Async(pdf), fileMimeType: "application/pdf" }
              : { text: content };
            if (controller.signal.aborted) throw new Error("Cancelado.");
            // The filename stays local; only the document or text is transmitted.
            const r = await invoke({ financialSale: "extract", ...data });
            if (r.error) throw new Error(await getImportError(r.error, "A análise falhou neste documento."));
            if (r.data?.financial_sale_version !== 1 || !Array.isArray(r.data?.blocks)) throw new Error("Resposta de análise inválida.");
            const drafts = r.data.blocks.map((b: unknown) => normalizeSaleAiBlock(b, source.name, crypto.randomUUID()))
              .filter((d: ImportedSaleDraft | null): d is ImportedSaleDraft => !!d);
            if (!drafts.length) throw new Error("Nenhum serviço identificado.");
            return { drafts, destination: typeof r.data.destination === "string" ? r.data.destination.trim().slice(0, 160) : "" };
          } catch (e) {
            return { error: source.name + ": " + (e instanceof Error ? e.message : "A análise falhou.") };
          }
        }));
        if (controller.signal.aborted) return;
        for (const item of chunk) {
          if ("error" in item) errors.push(item.error ?? "Um documento não pôde ser importado.");
          else results.push(item);
        }
        setProgress({ done: Math.min(start + 2, docs.length), total: docs.length });
      }
      setFailures(errors);
      const drafts = results.flatMap(r => r.drafts);
      if (!drafts.length) { setError("Nenhum serviço foi encontrado. Revise os documentos e tente novamente."); return; }
      const hints = [...new Set(drafts.map(d => d.supplierHint).filter(Boolean))];
      const tokens = [...new Set(hints.map(h => h.match(/[\p{L}\d]{2,}/u)?.[0]).filter((v): v is string => !!v))].slice(0, 30);
      const found: SaleSupplierOption[] = [];
      // RLS is authoritative; apply the agency/public scope again before matching.
      for (let i = 0; i < tokens.length && !controller.signal.aborted; i += 5) {
        const matches = await Promise.all(tokens.slice(i, i + 5).map(async token => {
          let q = supabase.from("tour_operators").select("id,name,owner_agency_id").eq("is_active", true).ilike("name", `%${token}%`);
          q = agencyOwnerId ? q.or(`owner_agency_id.is.null,owner_agency_id.eq.${agencyOwnerId}`) : q.is("owner_agency_id", null);
          const { data } = await q.limit(100);
          return data || [];
        }));
        found.push(...matches.flat());
      }
      if (controller.signal.aborted) return;
      const unique = [...new Map(found.map(s => [s.id, s])).values()];
      const destinations = [...new Set(results.map(r => r.destination).filter(Boolean))];
      setDestination(destinations.length === 1 ? destinations[0] : undefined);
      begin(drafts.map(d => {
        const operator = matchSaleSupplier(d.supplierHint, unique, agencyOwnerId);
        return operator ? applyTerms({ ...d, supplier_name: operator.name, operator_id: operator.id }, operator.id) : d;
      }));
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Não foi possível analisar os documentos.");
    } finally {
      if (request.current === controller) { request.current = undefined; setAnalyzing(false); }
    }
  }

  const goToNextService = () => {
    if (index + 1 < batch.length) { setIndex(index + 1); setStage(0); }
    else setPhase("confirm");
  };
  const advance = () => {
    const err = validateImportedSaleStep(current, stage);
    if (err) { setError(err); return; }
    setError("");
    if (stage < 3) setStage(stage + 1); else goToNextService();
  };
  const back = () => {
    setError("");
    if (phase === "confirm") { setIndex(batch.length - 1); setStage(3); setPhase("review"); return; }
    if (stage > 0) setStage(stage - 1);
    else if (index > 0) { setIndex(index - 1); setStage(3); }
  };
  const confirm = async () => {
    if (isSaving.current || !selected.length) return;
    const invalid = selected.find(d => STAGES.some((_, i) => validateImportedSaleStep(d, i)));
    if (invalid) {
      setIndex(batch.indexOf(invalid)); setStage(STAGES.findIndex((_, i) => !!validateImportedSaleStep(invalid, i))); setPhase("review");
      setError("Revise os campos pendentes antes de importar."); return;
    }
    isSaving.current = true; setSaving(true); setError("");
    try {
      await onConfirm(selected, destination);
      setConfirmedCount(count => count + selected.length);
      setPhase("done");
    } catch (e) {
      if (mode === "edit") setRetryOnly(true);
      setError(e instanceof Error ? e.message : "Não foi possível salvar o lote. Você pode tentar novamente.");
    } finally { isSaving.current = false; setSaving(false); }
  };

  const lock = saving || analyzing;
  const close = () => { if (!isSaving.current) { request.current?.abort(); onClose(); } };
  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent hideClose className="flex max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-2xl p-0">
      <div className="shrink-0 border-b p-4 sm:px-5">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 shrink-0 text-primary" /> Importar com IA</DialogTitle>
          <DialogDescription>Revise as sugestões antes de adicionar os serviços à venda.</DialogDescription>
        </DialogHeader>
        <Button className="absolute right-3 top-3 h-8 w-8" type="button" variant="ghost" size="icon" onClick={close} disabled={saving} aria-label="Fechar importação">
          <X className="h-4 w-4" />
        </Button>
        {phase === "review" && <div className="mt-3 space-y-2">
          <p className="truncate text-sm"><strong>Serviço {index + 1} de {batch.length}</strong> · {current?.description}</p>
          <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {STAGES.map((label, i) => <li key={label} aria-current={i === stage ? "step" : undefined}
              className={`rounded-md px-2 py-1.5 text-xs ${stage === i ? "bg-primary/10 font-semibold text-primary" : "bg-muted/50 text-muted-foreground"}`}>{i + 1}. {label}</li>)}
          </ol>
        </div>}
      </div>
      <div ref={bodyRef} className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4 sm:px-5">
        {error && <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {failures.length > 0 && <details className="rounded-lg border p-3 text-sm" open={phase === "upload"}>
          <summary className="cursor-pointer font-medium">{failures.length} documento(s) sem serviço importável</summary>
          <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-xs text-muted-foreground">{failures.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </details>}
        {phase === "upload" && <>
          <div>
            <Label htmlFor="sale-ai-text">Cole o texto da venda</Label>
            <Textarea id="sale-ai-text" className="mt-1 min-h-24" value={text} onChange={e => setText(e.target.value)} disabled={lock}
              maxLength={SALE_AI_MAX_TEXT} placeholder="Ex.: hospedagem vendida, fornecedor, valor, comissão e prazo..." />
          </div>
          <div className="space-y-2 rounded-xl border border-dashed p-3">
            <input ref={fileInput} type="file" multiple accept=".pdf,.txt,application/pdf,text/plain" hidden
              onChange={e => { addFiles(Array.from(e.target.files || [])); e.target.value = ""; }} />
            <Button type="button" variant="outline" onClick={() => fileInput.current?.click()} disabled={lock || files.length >= SALE_AI_MAX_FILES}>
              <FileText className="h-4 w-4" /> Selecionar arquivos
            </Button>
            <p className="text-xs text-muted-foreground">{files.length} de 5 arquivos. PDF ou TXT, até 10 MB por arquivo.</p>
            {files.map((f, i) => <div key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-md bg-muted/55 px-2 py-1 text-sm">
              <span className="min-w-0 truncate">{f.name}</span>
              <Button type="button" disabled={lock} variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label={`Remover arquivo ${f.name}`} onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
            </div>)}
          </div>
          {analyzing && <p role="status" className="flex items-center gap-2 text-sm text-primary"><Loader2 className="h-4 w-4 animate-spin" /> Analisando documentos: {progress.done} de {progress.total}</p>}
          <p className="text-xs text-muted-foreground">Envie só os dados necessários. Não inclua senhas ou informações de pagamento.</p>
        </>}
        {phase === "review" && current && <>
          {suggestion.dialog}
          <p className="break-words text-xs text-muted-foreground">Fonte: {current.sourceFile}{remainingCount > batch.length ? ` · Mais ${remainingCount - batch.length} serviço(s) para o próximo lote.` : ""}</p>
          {stage === 0 && <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Serviço</Label><ServiceSelect allowCreate={false} value={current.service_key} onChange={o => patch({ service_key: o.key, service_label: o.label, product_type: o.baseCategory })} /></div>
              <div className="space-y-1.5"><Label>Fornecedor</Label><SupplierSelector value={{ operator_id: current.operator_id ?? null, supplier_name: current.supplier_name || "" }}
                onChange={v => patch(applyTerms({ ...current, ...v }, v.operator_id))} />
                {current.supplierHint && !current.operator_id && <p className="text-xs text-muted-foreground">Nome sugerido. Vincule ao fornecedor cadastrado, se houver.</p>}
              </div>
            </div>
            <div className="space-y-1.5"><Label htmlFor="ai-description">Descrição</Label><Input id="ai-description" maxLength={180} value={current.description || ""} onChange={e => patch({ description: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="ai-sale-price">Preço de venda (R$)</Label><Input id="ai-sale-price" type="number" min="0.01" max="1000000000" step="0.01" value={current.sale_price || ""} onChange={e => patch({ sale_price: Number(e.target.value), priceKnown: !!e.target.value })} />
              {!current.priceKnown && <p className="text-xs text-muted-foreground">Não identificado com clareza. Informe o valor cobrado ao cliente.</p>}</div>
              <div className="space-y-1.5"><Label htmlFor="ai-cost">Custo do fornecedor (R$)</Label><Input id="ai-cost" type="number" min="0" max="1000000000" step="0.01" value={current.costKnown ? current.cost_price : ""} onChange={e => patch({ cost_price: Number(e.target.value), costKnown: !!e.target.value })} /></div>
            </div>
          </>}
          {stage === 1 && <SaleCommissionFields data={current} onPatch={patch} />}
          {stage === 2 && <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="ai-payment-rule">Regra de recebimento</Label>
              <Select value={current.payment_rule} onValueChange={payment_rule => patch({ payment_rule })}><SelectTrigger id="ai-payment-rule"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(PAYMENT_LABELS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
              </Select></div>
            {current.payment_rule !== "manual" && <div className="space-y-1.5"><Label htmlFor="ai-payment-days">Prazo (dias)</Label>
              <Input id="ai-payment-days" type="number" min="0" max="3650" step="1" value={current.paymentDaysKnown ? current.payment_days : ""} onChange={e => patch({ payment_days: Number(e.target.value), paymentDaysKnown: !!e.target.value })} /></div>}
            <div className="space-y-1.5"><Label htmlFor="ai-expected">Data prevista de recebimento</Label>
              <Input id="ai-expected" type="date" value={current.expected_date || ""} onChange={e => patch({ expected_date: e.target.value })} /></div>
          </div>}
          {stage === 3 && <div className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="ai-invoice-required">Este serviço exige nota fiscal?</Label>
              <Select value={current.invoiceRequirementKnown ? (current.requires_invoice ? "yes" : "no") : undefined}
                onValueChange={v => patch({ invoiceRequirementKnown: true, requires_invoice: v === "yes" })}>
                <SelectTrigger id="ai-invoice-required"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent><SelectItem value="yes">Sim, exige nota fiscal</SelectItem><SelectItem value="no">Não exige nota fiscal</SelectItem></SelectContent>
              </Select></div>
            {current.requires_invoice && <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="ai-invoice-status">Status da nota</Label><Select value={current.invoice_status || "a_emitir"} onValueChange={invoice_status => patch({ invoice_status })}>
                <SelectTrigger id="ai-invoice-status"><SelectValue /></SelectTrigger><SelectContent>
                  <SelectItem value="a_emitir">A emitir</SelectItem><SelectItem value="emitida">Emitida</SelectItem><SelectItem value="enviada">Enviada</SelectItem>
                </SelectContent></Select></div>
              <div className="space-y-1.5"><Label htmlFor="ai-invoice-number">Número da nota</Label><Input id="ai-invoice-number" value={current.invoice_number || ""} maxLength={80} onChange={e => patch({ invoice_number: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="ai-invoice-issued">Data de emissão</Label><Input id="ai-invoice-issued" type="date" value={current.invoice_issued_date || ""} onChange={e => patch({ invoice_issued_date: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="ai-invoice-sent">Data de envio</Label><Input id="ai-invoice-sent" type="date" value={current.invoice_sent_date || ""} onChange={e => patch({ invoice_sent_date: e.target.value })} /></div>
            </div>}
          </div>}
        </>}
        {phase === "confirm" && <>
          <div><h3 className="font-semibold">Confirme os serviços deste lote</h3>
            <p className="text-sm text-muted-foreground">{mode === "create" ? "Os serviços entram no rascunho. A venda só é salva na revisão final." : "Os serviços serão adicionados à venda existente ao confirmar."}</p></div>
          {batch.map((d, i) => <div key={d._tempId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
            <div className="min-w-0"><p className="break-words font-medium">{d.description}</p><p className="text-xs text-muted-foreground">{skipped.includes(d._tempId) ? "Ignorado" : formatPrice(d.sale_price)}</p></div>
            <Button type="button" variant="outline" size="sm" disabled={saving || retryOnly} onClick={() => { setSkipped(prev => prev.filter(id => id !== d._tempId)); setIndex(i); setStage(0); setPhase("review"); setError(""); }}>Revisar</Button>
          </div>)}
        </>}
        {phase === "done" && <div role="status" className="rounded-lg bg-primary/5 p-4 text-sm">
          <p className="font-semibold">{confirmedCount} serviço(s) {mode === "create" ? "adicionado(s) ao rascunho" : "importado(s)"}</p>
          {queue.length > 0 && <p className="mt-1">Ainda há {queue.length} serviço(s) identificado(s) para revisar.</p>}
        </div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t p-3 sm:px-5">
        {phase === "upload" && <><Button variant="ghost" onClick={close}>{analyzing ? "Cancelar análise" : "Voltar"}</Button>
          <Button onClick={() => void analyze()} disabled={lock || (!files.length && !text.trim())}><Sparkles className="h-4 w-4" /> Analisar documentos</Button></>}
        {phase === "review" && <>
          <Button variant="ghost" size="sm" onClick={back} disabled={index === 0 && stage === 0}><ArrowLeft className="h-4 w-4" /> Voltar</Button>
          <div className="ml-auto flex flex-wrap justify-end gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => { setSkipped(prev => [...new Set([...prev, current._tempId])]); setError(""); goToNextService(); }}>Pular serviço</Button>
            <Button size="sm" onClick={advance}>{stage === 3 ? "Confirmar serviço" : "Continuar"} <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </>}
        {phase === "confirm" && <>
          <Button variant="ghost" size="sm" disabled={saving || retryOnly} onClick={back}><ArrowLeft className="h-4 w-4" /> Voltar</Button>
          {!selected.length && queue.length > 0
            ? <Button onClick={() => begin(queue)}>Revisar próximos serviços</Button>
            : <Button disabled={saving || !selected.length} onClick={() => void confirm()}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {retryOnly ? "Tentar novamente" : `Confirmar importação (${selected.length})`}</Button>}
        </>}
        {phase === "done" && <>
          <Button variant={queue.length > 0 ? "outline" : "default"} onClick={close}>Concluir</Button>
          {queue.length > 0
            ? <Button onClick={() => begin(queue)}>Revisar próximos serviços</Button>
            : <Button variant="outline" onClick={() => { setFiles([]); setText(""); setFailures([]); setPhase("upload"); }}>Importar mais arquivos</Button>}
        </>}
      </div>
    </DialogContent>
  </Dialog>;
}
