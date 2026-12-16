import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClientSelector } from "@/components/shared/ClientSelector";
import { Wallet, Paperclip, Send, Loader2, FileText, Check, X, ArrowLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTrips } from "@/hooks/useTrips";
import { useWalletAiStatus } from "@/hooks/useWalletAiStatus";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { prepareQuoteFile, type QuoteAiMaterial } from "@/lib/quoteAiFiles";
import { validateQuoteMaterials } from "../../supabase/functions/_shared/quoteAiAttachments";
import { validateWalletDraft, walletMissing, quoteToWalletDraft, newWalletSavePlan, saveWalletServices, type WalletDraft } from "@/lib/walletAi";
import { TRIP_SERVICE_LABELS } from "@/types/trip";
import type { QuoteService } from "@/types/quote";

type Message = { role:"assistant" | "user"; content:string; files?:string[] };
type Material = QuoteAiMaterial & { file:File };
const OPENING="Vamos montar a carteira do seu viajante. Você já tem um orçamento no sistema ou quer começar do zero, enviando vouchers e confirmações?";
const DETAILS: Record<string,string> = {hotel_name:"Hotel",reservation_code:"Reserva",locator_code:"Localizador",main_airline:"Companhia",check_in:"Check-in",check_out:"Check-out",address:"Endereço",meal_plan:"Alimentação",room_type:"Quarto",hotel_phone:"Telefone do hotel",provider:"Seguradora",policy_number:"Apólice",emergency_phone:"Assistência",start_date:"Início",end_date:"Fim",rental_company:"Locadora",pickup_location:"Retirada",pickup_date:"Data de retirada",dropoff_date:"Data de devolução",company_name:"Empresa",date:"Data",time:"Horário",origin_location:"Origem",destination_location:"Destino",name:"Nome",ticket_code:"Ingresso",service_name:"Serviço",ship_name:"Navio",booking_number:"Reserva",train_number:"Trem",travel_date:"Data",notes:"Observações",mandatory_fees:"Taxas no destino",resort_fee:"Taxa do resort",checked_baggage:"Bagagem despachada",carry_on:"Bagagem de mão",city:"Cidade",country:"País"};
const fmtDate=(s:string)=> /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split("-").reverse().join("/") : s;

export default function CriarCarteiraIA() {
  const nav=useAdminNav(),navigate=useNavigate(),{user}=useAuth(),queryClient=useQueryClient(),status=useWalletAiStatus(),{createTrip}=useTrips();
  const [messages,setMessages]=useState<Message[]>([{role:"assistant",content:OPENING}]);
  const [mode,setMode]=useState<"quote" | "scratch" | null>(null),[input,setInput]=useState(""),[draft,setDraft]=useState<WalletDraft | null>(null);
  const [materials,setMaterials]=useState<Material[]>([]),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[tab,setTab]=useState("chat");
  const [client,setClient]=useState<{id:string;name:string} | null>(null),[confirm,setConfirm]=useState(false),[acceptMissing,setAcceptMissing]=useState(false);
  const [search,setSearch]=useState(""),[selectedQuote,setSelectedQuote]=useState<string | null>(null),[loadingQuote,setLoadingQuote]=useState(false);
  const fileRef=useRef<HTMLInputElement>(null),lock=useRef(false),savePlan=useRef(newWalletSavePlan());
  const savingStarted=!!savePlan.current.tripId;
  const quoteQuery=useQuery({queryKey:["wallet-ai-quotes",user?.id,search],enabled:!!user && mode==="quote" && !selectedQuote,
    staleTime:2*60_000,refetchOnWindowFocus:false,
    queryFn:async()=>{
      let query=supabase.from("quotes").select("id,client_id,client_name,destination,start_date,end_date,trip_title").order("created_at",{ascending:false}).order("id",{ascending:false}).limit(30);
      if(search.trim()) query=query.ilike("client_name",`%${search.trim().replace(/[%_]/g,"")}%`);
      const {data,error}=await query;if(error) throw error;return data || [];
    }
  });
  const selectQuote=async(id:string)=>{
    if(lock.current || savingStarted) return;lock.current=true;setLoadingQuote(true);
    try {
      const {data:quote,error}=await supabase.from("quotes").select("id,client_id,client_name,destination,start_date,end_date,quote_services(*)").eq("id",id).single();
      if(error || !quote) throw new Error("Não foi possível carregar este orçamento.");
      const next=quoteToWalletDraft(quote,quote.quote_services as unknown as QuoteService[]);
      setDraft(next);setSelectedQuote(id);setAcceptMissing(false);
      if(quote.client_id) setClient({id:quote.client_id,name:quote.client_name});
      setMessages(h=>[...h,{role:"user",content:`Usar o orçamento de ${quote.client_name}, para ${quote.destination}.`},{role:"assistant",content:`Carreguei ${next.services.length} serviço(s) na prévia, sem valores comerciais. Confirme quais foram contratados e envie os vouchers. Nada foi salvo como carteira.`}]);
    } catch(e){toast.error(e instanceof Error ? e.message : "Falha ao carregar orçamento.");}
    finally{lock.current=false;setLoadingQuote(false);}
  };
  const run=async(history:Message[],mats:Material[])=>{
    const fresh=mats.filter(m=>!m.sent && m.status==="ok");
    setFailed(false);
    try {
      const payload=validateQuoteMaterials(fresh.map(m=>({name:m.name,text:m.text,images:m.images})));
      const {data,error}=await supabase.functions.invoke("wallet-ai-compose",{body:{mode:"chat",draft,messages:history.filter(m=>m.content!==OPENING).map(({role,content})=>({role,content})),source_ids:mats.map(m=>m.id),materials:payload.map((m,i)=>({...m,id:fresh[i].id}))}});
      if(error || data?.error) {
        let message=data?.error || "A análise não foi concluída. Sua conversa foi mantida.";
        if(error && "context" in error && error.context instanceof Response) {try{message=(await error.context.json()).error || message;}catch{/* keep safe fallback */}}
        throw new Error(message);
      }
      const next=validateWalletDraft(data.draft);
      const known=new Set(mats.map(m=>m.id));
      for(const service of next.services) service.source_ids=service.source_ids.filter(id=>known.has(id));
      setDraft(next);setAcceptMissing(false);
      setMaterials(all=>all.map(m=>fresh.some(s=>s.id===m.id)?{...m,sent:true,images:undefined}:m));
      setMessages(h=>[...h,{role:"assistant",content:String(data.reply || "Prévia atualizada. Confira antes de salvar.")}]);
    }catch(e){setFailed(true);toast.error(e instanceof Error ? e.message : "Falha na análise.");}
  };
  const send=async(text:string,files:File[]=[])=>{
    if(lock.current || savingStarted || (!text.trim() && !files.length)) return;
    if(materials.length+files.length>10){toast.error("Use até 10 arquivos por carteira, de até 5 MB cada.");return;}
    if(text.length>8000){toast.error("Divida o texto em mensagens de até 8.000 caracteres.");return;}
    lock.current=true;setBusy(true);
    try {
      const keys=new Set(materials.map(m=>`${m.file.name}:${m.file.size}:${m.file.lastModified}`));
      const fresh=files.filter(f=>{const key=`${f.name}:${f.size}:${f.lastModified}`;if(keys.has(key)) return false;keys.add(key);return true;});
      if(files.length && !fresh.length && !text.trim()){toast.info("Esses arquivos já foram enviados.");return;}
      const read=await Promise.all(fresh.map(async(file):Promise<Material>=>{
        const id=crypto.randomUUID();
        try{return {...await prepareQuoteFile(file),id,file,status:"ok",sent:false};}
        catch(e){return {id,file,name:file.name,text:"",status:"falhou",sent:false,error:e instanceof Error ? e.message : "Arquivo ilegível."};}
      }));
      const all=[...materials,...read];setMaterials(all);
      const msg:Message={role:"user",content:text.trim() || "Organize os serviços destes documentos.",files:fresh.map(f=>f.name)};
      const history=[...messages,msg];setMessages(history);setInput("");
      if(read.some(m=>m.status==="falhou")) toast.error("Há arquivos que não puderam ser lidos. Remova-os ou envie uma versão legível.");
      if(text.trim() || read.some(m=>m.status==="ok")) await run(history,all);
    }finally{lock.current=false;setBusy(false);}
  };
  const save=useMutation({mutationFn:async()=>{
    if(!draft || !client || !user || walletMissing(draft,client.id).length) throw new Error("Revise os dados obrigatórios.");
    if(!savePlan.current.tripId){const trip=await createTrip({client_id:client.id,client_name:client.name,destination:draft.destination,start_date:draft.start_date,end_date:draft.end_date});savePlan.current.tripId=trip.id;}
    await saveWalletServices(savePlan.current,draft,new Map(materials.map(m=>[m.id,m.file])),user.id);
    return savePlan.current.tripId;
  },onSuccess:id=>{
    for(const key of ["trips","trip","agenda-trips","projects"]) void queryClient.invalidateQueries({queryKey:[key]});
    toast.success("Carteira criada com os serviços e anexos revisados.");navigate(nav.wallet(id));
  },onError:()=>{toast.error(savePlan.current.tripId ? "A carteira já foi criada, mas o envio dos serviços ou anexos não terminou. Clique em Tentar salvar novamente para continuar na mesma carteira." : "Não foi possível criar a carteira. A prévia foi mantida.");setConfirm(false);},onSettled:()=>{lock.current=false;}});
  const missing=draft ? walletMissing(draft,client?.id) : [];
  const unlinked=materials.filter(m=>!draft?.services.some(s=>s.source_ids.includes(m.id)));
  const canSave=!!draft && !missing.length && !unlinked.length && materials.every(m=>m.status==="ok" && m.sent) && (!draft.questions.length || acceptMissing) && !busy && !loadingQuote && !failed;
  const saveClick=()=>{if(lock.current) return;lock.current=true;save.mutate();};
  const updateSources=(serviceId:string,sourceId:string,checked:boolean)=>setDraft(d=>d ? {...d,services:d.services.map(s=>s.id===serviceId ? {...s,source_ids:checked ? [...new Set([...s.source_ids,sourceId])] : s.source_ids.filter(id=>id!==sourceId)} : s)}:d);
  const chat=(<section aria-label="Conversa da carteira" className="flex min-h-[560px] max-h-[1000px] flex-col rounded-2xl border bg-card shadow-sm">
    <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
      {messages.map((m,i)=><div key={i} className={m.role==="user" ? "ml-auto max-w-[90%] rounded-2xl bg-primary p-3 text-primary-foreground" : "max-w-[90%] rounded-2xl bg-muted p-3"}><p className="break-words whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>{!!m.files?.length && <p className="mt-2 break-words text-xs opacity-80">{m.files.join(" · ")}</p>}</div>)}
      {!mode && <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setMode("quote")}><FileText className="h-4 w-4"/>Já tenho um orçamento</Button><Button variant="outline" onClick={()=>{setMode("scratch");setMessages(h=>[...h,{role:"user",content:"Começar do zero."},{role:"assistant",content:"Selecione o cliente ao lado e envie os vouchers, PDFs ou o texto das confirmações. Para qual destino e em quais datas será a viagem?"}]);}}>Começar do zero</Button></div>}
      {mode==="quote" && !selectedQuote && <div className="space-y-2 rounded-xl border p-3"><p className="text-sm font-medium">Selecione um orçamento</p><Input aria-label="Buscar orçamento pelo cliente" placeholder="Buscar pelo nome do cliente" value={search} disabled={loadingQuote} onChange={e=>setSearch(e.target.value)}/>{quoteQuery.isLoading ? <p>Carregando orçamentos…</p> : quoteQuery.isError ? <Button variant="outline" onClick={()=>quoteQuery.refetch()}>Tentar carregar orçamentos novamente</Button> : quoteQuery.data?.length ? quoteQuery.data.map(q=><Button key={q.id} variant="outline" className="h-auto w-full justify-start whitespace-normal text-left" disabled={loadingQuote} onClick={()=>selectQuote(q.id)}>{q.client_name} · {q.trip_title || q.destination} · {fmtDate(q.start_date)}{loadingQuote && <Loader2 className="h-4 w-4 animate-spin"/>}</Button>) : <p className="text-sm text-muted-foreground">Nenhum orçamento encontrado nesta busca.</p>}<Button size="sm" variant="ghost" disabled={loadingQuote} onClick={()=>{setMode("scratch");setMessages(h=>[...h,{role:"assistant",content:"Vamos começar do zero. Envie as confirmações e informe destino e datas."}]);}}>Prefiro começar do zero</Button></div>}
      {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Lendo documentos e organizando a carteira…</p>}
      {failed && <p role="alert" className="text-sm text-destructive">A conversa e os arquivos foram mantidos. Você pode corrigir a mensagem ou pedir uma nova análise; ela contará como outro uso de IA.</p>}
    </div>
    {!!materials.length && <div className="space-y-2 border-t p-3">{materials.map(m=><div key={m.id} className="flex items-center justify-between gap-2 text-xs"><span className="break-words">{m.name} · {m.status==="falhou" ? m.error : m.sent ? "Lido" : "Aguardando análise"}</span><Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" disabled={busy || savingStarted} aria-label={`Remover arquivo ${m.name}`} onClick={()=>{setMaterials(a=>a.filter(x=>x.id!==m.id));setDraft(d=>d ? {...d,services:d.services.map(s=>({...s,source_ids:s.source_ids.filter(id=>id!==m.id)}))}:d);toast.info("Arquivo removido; os dados já extraídos permanecem. Peça no chat para remover o serviço, se necessário.");}}><X className="h-4 w-4"/></Button></div>)}</div>}
    <form className="flex items-end gap-2 border-t p-3" onSubmit={e=>{e.preventDefault();void send(input);}}>
      <input type="file" ref={fileRef} multiple accept=".pdf,.txt,.jpg,.jpeg,.png,.webp" className="hidden" aria-label="Documentos da carteira" onChange={e=>{const files=Array.from(e.target.files || []);e.target.value="";if(files.length) void send(input,files);}}/>
      <Button type="button" variant="outline" size="icon" aria-label="Anexar vouchers e arquivos" disabled={!mode || busy || loadingQuote || savingStarted || (mode==="quote" && !selectedQuote)} onClick={()=>fileRef.current?.click()}><Paperclip className="h-4 w-4"/></Button>
      <Textarea aria-label="Mensagem para a assistente" placeholder="Envie uma confirmação ou diga o que deseja ajustar…" rows={2} className="min-h-[48px] flex-1 resize-none" value={input} disabled={!mode || savingStarted || loadingQuote || (mode==="quote" && !selectedQuote)} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter" && !e.shiftKey){e.preventDefault();void send(input);}}}/>
      <Button size="icon" type="submit" aria-label="Enviar mensagem" disabled={!mode || !input.trim() || busy || loadingQuote || savingStarted || (mode==="quote" && !selectedQuote)}><Send className="h-4 w-4"/></Button>
    </form>
  </section>);
  const preview=(<section aria-label="Prévia da carteira" className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm">
    <h2 className="flex items-center gap-2 text-lg font-semibold"><Wallet className="h-5 w-5"/>Prévia da carteira</h2>
    <ClientSelector value={client} onChange={savingStarted ? ()=>{} : setClient} required />
    {savingStarted && <p className="text-sm text-muted-foreground">A carteira já existe. Os dados estão preservados para retomar o envio sem duplicar.</p>}
    {!draft ? <p className="text-sm text-muted-foreground">Os serviços aparecerão aqui depois de selecionar um orçamento ou conversar com a assistente.</p> : <>
      <div className="rounded-xl bg-muted/50 p-3"><h3 className="font-semibold">{draft.destination || "Destino a informar"}</h3><p className="text-sm text-muted-foreground">{fmtDate(draft.start_date) || "Início a informar"} a {fmtDate(draft.end_date) || "Fim a informar"}</p></div>
      <p className="text-xs text-muted-foreground">Confira os dados e os arquivos de cada serviço. Peça correções ou remoções no chat.</p>
      {draft.services.map(s=><article key={s.id} className="space-y-2 rounded-xl border p-3"><Badge variant="secondary">{TRIP_SERVICE_LABELS[s.type]}</Badge><h3 className="break-words font-medium">{s.label}</h3><p className="break-words whitespace-pre-wrap text-sm text-muted-foreground">{s.summary}</p>
        <dl className="space-y-1 text-sm">{Object.entries(s.data).filter(([key,v])=>DETAILS[key] && v!=="" && v!=null && !Array.isArray(v)).map(([key,v])=><div key={key} className="break-words"><dt className="inline font-medium">{DETAILS[key]}: </dt><dd className="inline">{fmtDate(String(v))}</dd></div>)}</dl>
        {Array.isArray(s.data.segments) && s.data.segments.map((segment,i)=><p key={i} className="break-words text-sm">{[segment.airline,segment.flight_number,segment.origin_airport,segment.destination_airport,fmtDate(String(segment.flight_date || "")),segment.departure_time,segment.arrival_time,segment.arrival_date ? `Chegada ${fmtDate(String(segment.arrival_date))}` : ""].filter(Boolean).join(" · ")}</p>)}
        <details className="rounded-lg bg-muted/30 p-2 text-xs"><summary className="cursor-pointer font-medium">Todos os dados extraídos</summary><div className="mt-2 space-y-2">{Object.entries(s.data).filter(([,v])=>v!=="" && v!=null && (!Array.isArray(v) || v.length)).map(([key,v])=><div key={key} className="break-words"><strong>{DETAILS[key] || key.replace(/_/g," ")}: </strong>{Array.isArray(v) ? v.map((row,i)=><p key={i} className="mt-1">{Object.entries(row).filter(([,value])=>value!=="" && value!=null).map(([field,value])=>`${DETAILS[field] || field.replace(/_/g," ")}: ${fmtDate(String(value))}`).join(" · ")}</p>) : fmtDate(String(v))}</div>)}</div></details>
        {!!materials.length && <fieldset className="space-y-1 border-t pt-2"><legend className="text-xs font-medium">Arquivos deste serviço</legend>{materials.filter(m=>m.status==="ok").map(m=><label key={m.id} className="flex items-start gap-2 text-xs"><input type="checkbox" checked={s.source_ids.includes(m.id)} disabled={busy || savingStarted} onChange={e=>updateSources(s.id,m.id,e.target.checked)}/><span className="break-words">{m.name}</span></label>)}</fieldset>}
      </article>)}
      {!!draft.questions.length && <div className="space-y-2 rounded-xl border p-3"><h3 className="text-sm font-medium">Para revisar</h3>{draft.questions.map((q,i)=><p key={i} className="text-sm">{q}</p>)}<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={acceptMissing} disabled={busy || savingStarted} onChange={e=>setAcceptMissing(e.target.checked)}/>Confirmo deixar os dados opcionais ausentes em branco.</label></div>}
      {!!missing.length && <div className="space-y-1 text-sm text-muted-foreground">{missing.map(m=><p key={m}>{m}</p>)}</div>}
      {!!unlinked.length && <p role="alert" className="text-sm text-destructive">Vincule ou remova os arquivos sem serviço: {unlinked.map(m=>m.name).join(", ")}.</p>}
      <Button className="w-full" disabled={(!canSave && !savingStarted) || busy || save.isPending} onClick={()=>setConfirm(true)}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : <Check className="h-4 w-4"/>}{savingStarted ? "Tentar salvar novamente" : "Revisar e criar carteira"}</Button>
    </>}
  </section>);
  return <DashboardLayout><div className="mx-auto max-w-7xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold"><Sparkles className="h-6 w-6 text-primary"/>Criar carteira com IA<Badge variant="outline">Em teste</Badge></h1><p className="mt-2 max-w-3xl text-sm text-muted-foreground">Monte a carteira por conversa, com orçamento ou vouchers. Revise antes de salvar; o chat não compartilha nada automaticamente.</p><p className="mt-1 text-xs text-muted-foreground">PDF, TXT, JPG, PNG ou WebP · até 10 arquivos, 5 MB por arquivo e 15 páginas por PDF. Envie apenas documentos autorizados para esta viagem. A análise usa a cota de IA do plano.</p></div><Button variant="ghost" asChild><Link to={nav.wallet()}><ArrowLeft className="h-4 w-4"/>Voltar</Link></Button></header>
    {status.isLoading ? <p>Verificando acesso…</p> : status.isError ? <div role="alert"><p>Não foi possível verificar seu acesso.</p><Button variant="outline" onClick={()=>status.refetch()}>Tentar novamente</Button></div> : !status.data?.eligible ? <p role="alert">Sua conta não tem acesso à criação de carteiras com IA.</p> : <>
      <Tabs value={tab} onValueChange={setTab} className="md:hidden"><TabsList className="grid w-full grid-cols-2"><TabsTrigger value="chat">Conversa</TabsTrigger><TabsTrigger value="preview">Prévia</TabsTrigger></TabsList></Tabs>
      <div className="grid items-start gap-5 md:grid-cols-2"><div className={tab==="chat" ? "" : "hidden md:block"}>{chat}</div><div className={tab==="preview" ? "" : "hidden md:block"}>{preview}</div></div>
    </>}
    <Dialog open={confirm} onOpenChange={o=>{if(!save.isPending) setConfirm(o);}}><DialogContent><DialogHeader><DialogTitle>Confirmar criação da carteira</DialogTitle><DialogDescription>Cliente: {client?.name}. Destino: {draft?.destination}. Serão salvos {draft?.services.length || 0} serviços com os arquivos vinculados. O orçamento original não será alterado. Você poderá revisar o link e a senha na carteira antes de compartilhar.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={save.isPending} onClick={()=>setConfirm(false)}>Voltar à revisão</Button><Button disabled={save.isPending} onClick={saveClick}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin"/>}Confirmar e salvar carteira</Button></DialogFooter></DialogContent></Dialog>
  </div></DashboardLayout>;
}
