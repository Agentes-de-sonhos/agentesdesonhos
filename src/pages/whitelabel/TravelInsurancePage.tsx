import { JE_INSURANCE_PROVIDERS, JE_REVIEW_HOST, isJeOfficialHost } from "@/lib/jeViagensReview";
import { REQUINTE_PREVIEW_HOST, isRequinteOfficialHost } from "@/lib/requinteBriefingPreview";
import { isDreamTripPreviewHost } from "@/lib/dreamTripCatalog";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { ShoppingServiceFaq } from "@/components/agencyServiceLandings/ShoppingServiceFaq";
import gtaLogo from "@/assets/curti-gta-logo.png.asset.json";
import { CURTI_GTA_QUOTE_URL, isBagagemServiceLanding, isCurtiServiceLanding, isImmServiceLanding, isKaribuServiceLanding, isMundoServiceLanding, isShoppingServiceLanding } from "@/lib/agencyServiceLandings";
import { SEO } from "@/components/seo/SEO";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { CircleCheck, Headphones, Plane, ShieldCheck } from "lucide-react";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { AddToTripButton, useTripCartFirst } from "@/components/whitelabel/TripCart";
import { siteContainer } from "@/lib/agencySiteTheme";
import { initialInsuranceQuote, insurancePayload, insuranceValidation, type InsuranceQuote } from "@/components/travelInsurance/insuranceModel";

const benefits = [
  { icon: Plane, title: "Seu roteiro", body: "Confira se o plano atende ao destino, à duração da viagem e às atividades que você pretende fazer." },
  { icon: ShieldCheck, title: "O que o plano cobre", body: "Veja quais despesas são cobertas, quais são os limites e o que fica de fora. Confira também se há franquia." },
  { icon: Headphones, title: "Como pedir ajuda", body: "Antes de embarcar, veja na apólice qual central contatar e como acionar a assistência." },
] as const;
const faqs = [
  ["O seguro é obrigatório?", "Depende do destino, das regras de entrada e do seu roteiro. A agência considera as exigências aplicáveis ao montar a proposta."],
  ["Bagagem e cancelamento sempre estão incluídos?", "Não. A disponibilidade, os limites e as situações cobertas variam conforme o plano. A proposta indica o que está contratado."],
  ["Posso cotar para o Brasil ou para outro país?", "Sim. Informe os destinos e as datas para a equipe verificar quais opções estão disponíveis para a sua viagem."],
  ["Pedir cotação já ativa o seguro?", "Não. O formulário apenas solicita uma proposta. A cobertura começa nas condições e datas indicadas na apólice emitida."],
] as const;
const inputClass = "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
const btn = "si-action inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";
const eyebrow = "si-kicker mb-3 text-xs font-bold uppercase tracking-[.16em] text-muted-foreground";
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 font-medium">{label}{children}</label>;
}
type Transport = { send?: (values: InsuranceQuote) => Promise<unknown>; busy?: boolean; error?: string | null };

function InsuranceForm({ preview, send, busy, error, providers = [] }: Transport & { preview: boolean; providers?: readonly string[] }) {
 const signedInCart = useTripCartFirst();
  const accountCart = signedInCart && !preview;
  const [step, setStep] = useState(1);
  const [q, setQ] = useState(initialInsuranceQuote);
  const [issue, setIssue] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const submitting = useRef(false);
  const set = <K extends keyof InsuranceQuote>(key: K, value: InsuranceQuote[K]) => { setQ(prev => ({ ...prev, [key]: value })); setIssue(null); };
  const focus = () => requestAnimationFrame(() => heading.current?.focus());
  const move = (n: number) => { setStep(n); setIssue(null); focus(); };
  const finish = () => { setDone(true); setQ(initialInsuranceQuote); focus(); };
  async function next(e: FormEvent) {
    e.preventDefault();
    if (accountCart && step === 3) return;
    const result = insuranceValidation(q, step, localDate());
    if (result) { setIssue(result); return; }
    if (step < 3) { move(step + 1); return; }
    if (preview) { finish(); return; }
    if (submitting.current || !send) return;
    submitting.current = true;
    try {
      setIssue(null);
      const reply = await send(q);
      if (reply && typeof reply === "object" && "success" in reply && reply.success === true) finish();
      else setIssue("Não foi possível confirmar o envio. Confira os dados e tente novamente.");
    } catch { setIssue("Não foi possível enviar agora. Tente novamente."); }
    finally { submitting.current = false; }
  }
  if (done) return <div className="rounded-2xl border bg-card p-6"><CircleCheck className="si-confirm-icon mb-3 text-primary" aria-hidden="true"/><h3 ref={heading} tabIndex={-1} className="text-xl font-bold">{preview ? "Simulação concluída" : "Solicitação enviada"}</h3><p className="mt-2">{preview ? "Nenhum dado foi transmitido ou armazenado." : "A equipe vai analisar seu roteiro e retornar pelo WhatsApp. Nenhuma apólice foi contratada."}</p><button type="button" className={`${btn} mt-5`} onClick={() => { setDone(false); move(1); }}>Começar nova cotação</button></div>;
  return <form noValidate onSubmit={next} className="min-w-0 rounded-2xl border bg-card p-5 sm:p-7" aria-label="Cotação de seguro viagem">
    <ol aria-label="Etapas da cotação" className="mb-5 grid grid-cols-3 gap-1.5 text-center text-xs font-semibold sm:gap-2 sm:text-sm">
      {["Viagem", "Viajantes", accountCart ? "Confirmar" : "Contato"].map((label, index) => <li key={label} aria-current={index + 1 === step ? "step" : undefined} className={`si-step rounded-lg px-1 py-2.5 ${index + 1 === step ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>{index + 1}. {label}</li>)}
    </ol>
    <h3 ref={heading} tabIndex={-1} className="mb-4 text-xl font-bold">{["Para onde você vai?", "Quem vai viajar?", accountCart ? "Adicione o seguro à sua viagem" : "Como podemos falar com você?"][step-1]}</h3>
    <div className="grid gap-4">
      {step === 1 && <>
        {providers.length > 0 && <Field label="Preferência de fornecedor"><select className={inputClass} value={q.provider} onChange={e => set("provider", e.target.value)}><option value="">Comparar {providers.join(" e ")}</option>{providers.map(name => <option key={name}>{name}</option>)}</select></Field>}
        <Field label="Tipo de destino"><select className={inputClass} value={q.market} onChange={e => set("market",e.target.value)}><option>Internacional</option><option>Nacional</option></select></Field>
        <Field label={q.market === "Nacional" ? "Cidade e estado" : "Países do roteiro"}><input className={inputClass} required maxLength={160} value={q.destination} onChange={e => set("destination",e.target.value)} placeholder={q.market === "Nacional" ? "Ex.: Recife, PE" : "Ex.: França e Portugal"}/></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Data de saída"><input className={inputClass} required type="date" min={localDate()} value={q.start} onChange={e => set("start",e.target.value)}/></Field>
          <Field label="Data de retorno"><input className={inputClass} required type="date" min={q.start || localDate()} value={q.end} onChange={e => set("end",e.target.value)}/></Field>
        </div>
      </>}
      {step === 2 && <>
        <Field label="Idades dos viajantes, separadas por vírgula"><input className={inputClass} required maxLength={100} placeholder="Ex.: 35, 32, 8" value={q.ages} onChange={e => set("ages",e.target.value)}/></Field>
        <Field label="Motivo da viagem"><select className={inputClass} value={q.purpose} onChange={e => set("purpose",e.target.value)}>{["Lazer","Negócios","Estudos","Intercâmbio","Esportes"].map(p => <option key={p}>{p}</option>)}</select></Field>
        {q.purpose === "Esportes" && <Field label="Atividade ou modalidade"><input className={inputClass} required maxLength={100} placeholder="Ex.: esqui" value={q.sport} onChange={e => set("sport",e.target.value)}/></Field>}
      </>}
      {step === 3 && !accountCart && <>
        <Field label="Nome"><input className={inputClass} required maxLength={100} autoComplete="name" value={q.name} onChange={e => set("name",e.target.value)}/></Field>
        <Field label="WhatsApp com DDD"><input className={inputClass} required maxLength={25} autoComplete="tel" type="tel" value={q.phone} onChange={e => set("phone",e.target.value)}/></Field>
        <Field label="E-mail (opcional)"><input className={inputClass} maxLength={140} autoComplete="email" type="email" value={q.email} onChange={e => set("email",e.target.value)}/></Field>
        <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={q.consent} onChange={e=>set("consent",e.target.checked)}/>{preview ? "Simular autorização de contato." : <span>Autorizo o contato para responder a esta cotação, conforme a <a className="underline" href="/politicasdeprivacidade">Política de Privacidade</a>.</span>}</label>
      </>}
    </div>
    {(issue || error) && <p role="alert" className="mt-3 text-sm text-destructive">{issue || error}</p>}
    {!preview && step === 3 && <div className="mt-4"><AddToTripButton disabled={busy} build={() => { const request = insurancePayload(q); return { ...request, details: { idades: q.ages, ...(q.purpose === "Esportes" ? { atividade: q.sport.trim() } : {}) } }; }} onAdded={() => { setQ(initialInsuranceQuote); move(1); }} /></div>}
    <div className="mt-5 flex justify-end gap-3">{step > 1 && <button type="button" className="si-back min-h-11 rounded-xl border px-4" onClick={() => move(step - 1)}>Voltar</button>}{(!accountCart || step < 3) && <button type="submit" className={btn} disabled={busy}>{busy ? "Enviando…" : step < 3 ? "Continuar" : preview ? "Simular envio" : "Solicitar cotação"}</button>}</div>
  </form>;
}

function LiveInsuranceForm({ hostname, providers }: { hostname: string; providers: readonly string[] }) {
  const { state, error, submit } = useAgencySiteRequest(hostname);
  return <InsuranceForm preview={false} providers={providers} busy={state === "submitting"} error={error} send={q => submit(insurancePayload(q))}/>;
}

export default function TravelInsurancePage({ hostname, preview, info }: { hostname: string; preview: boolean; info?: AgencyDomainInfo }) {
  const shopping = isShoppingServiceLanding(hostname);
  const imm = isImmServiceLanding(hostname);
  const bagagem = isBagagemServiceLanding(hostname);
  const curti = isCurtiServiceLanding(hostname);
  const mundo = isMundoServiceLanding(hostname);
  const karibu = isKaribuServiceLanding(hostname);
  const dreamTrip = isDreamTripPreviewHost(hostname);
  const je = (preview && hostname === JE_REVIEW_HOST) || isJeOfficialHost(hostname);
  const requinte = hostname === REQUINTE_PREVIEW_HOST || isRequinteOfficialHost(hostname);
  const providers = requinte ? ["Coris", "GTA"] : je ? JE_INSURANCE_PROVIDERS.map(({ name }) => name) : dreamTrip ? ["Coris", "Universal Assistance"] : karibu ? ["GTA", "SafetyCard"] : [];
  const coris = imm || bagagem || mundo;
  const corisAgency = imm ? "IMM" : "Bagagem na Mão";
  const gtaAgency = curti ? "Curti Viagens" : "Shopping Viagens";
  const homeFaq = shopping || imm || bagagem || curti || mundo || karibu;
  const softSection = homeFaq || dreamTrip || je ? "bg-white" : "wl-alt-gradient";
  return <div className="bg-background">
    <SEO title="Seguro viagem no Brasil e no exterior" description="Compare condições de seguro viagem com a orientação da sua agência. Solicite uma cotação para seu roteiro." noindex={preview} />
    {preview && <p className="border-b bg-muted px-4 py-2 text-center text-sm font-medium">Prévia para revisão · Use dados fictícios. O formulário não envia dados.</p>}
    <section className="bg-card"><div className={`${siteContainer(true)} grid items-center gap-8 py-12 md:grid-cols-[1.1fr_0.9fr] md:py-20`}>
      <div><p className={eyebrow}>Seguro viagem · Brasil e exterior</p><h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">Seguro viagem que faz sentido para o seu roteiro</h1><p className="mt-4 text-lg font-medium">Comparamos as coberturas e explicamos as diferenças antes de você contratar.</p><p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">Conte pra gente seu destino, suas datas e quem vai viajar. Assim, podemos indicar opções que façam sentido para o seu roteiro.</p>{curti
        ? <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a className={btn} href={CURTI_GTA_QUOTE_URL} target="_blank" rel="noopener noreferrer">Cotar meu seguro viagem</a>
            <a className="font-medium text-primary underline underline-offset-4" href="#cotar-seguro">Solicitar ajuda da Curti Viagens</a>
          </div>
        : <a className={`${btn} mt-6`} href="#cotar-seguro">Solicitar uma cotação</a>}</div>
      <img className="mx-auto aspect-[4/3] h-auto w-full max-w-md rounded-2xl object-cover" src="/seguro-viagem/capa-seguro.webp" alt="Família observando os aviões enquanto aguarda o embarque no aeroporto" width={960} height={720} fetchPriority="high" />
    </div></section>
    <section className={softSection}><div className={`${siteContainer(true)} py-12 md:py-16`}><h2 className="text-3xl font-bold tracking-tight">O que olhar antes de escolher seu seguro viagem</h2><div className="mt-7 grid gap-4 md:grid-cols-3">{benefits.map(({icon: Icon,title,body}) => <article key={title} className="rounded-2xl border bg-card p-5"><span className="si-benefit-icon mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true"/></span><h3 className="text-lg font-bold">{title}</h3><p className="mt-2 leading-relaxed text-muted-foreground">{body}</p></article>)}</div></div></section>
    {je ? (
      <section className="bg-white" aria-labelledby="je-insurers">
        <div className={`${siteContainer(true)} py-12 md:py-16`}>
          <p className={eyebrow}>Seguro e assistência</p>
          <h2 id="je-insurers" className="text-3xl font-bold tracking-tight">Porto Seguro e Coris</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">A JE Viagens ajuda você a comparar as coberturas e condições de cada plano para o seu roteiro.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Parceiros de seguro viagem">
            {JE_INSURANCE_PROVIDERS.map(({ name, logo }) => <li key={name} className="grid min-h-28 place-items-center rounded-xl border bg-white p-5"><img src={logo} alt={name} loading="lazy" className="h-16 w-48 object-contain" /></li>)}
          </ul>
        </div>
      </section>
    ) : dreamTrip ? (
      <section className="bg-white" aria-labelledby="dream-trip-insurers">
        <div className={`${siteContainer(true)} py-12 md:py-16`}>
          <p className={eyebrow}>Parceiros da Dream Trip</p>
          <h2 id="dream-trip-insurers" className="text-3xl font-bold tracking-tight">Coris e Universal Assistance</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">Peça à Dream Trip para comparar coberturas, limites e condições dos planos disponíveis para as datas e o destino da sua viagem.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {providers.map(name => <li className="flex items-center gap-3 rounded-2xl border bg-white p-5 text-lg font-semibold" key={name}>
              <ShieldCheck className="size-6 text-primary" aria-hidden="true" /> {name}
            </li>)}
          </ul>
        </div>
      </section>
    ) : requinte ? (
      <section className="bg-white" aria-labelledby="requinte-insurers">
        <div className={`${siteContainer(true)} py-12 md:py-16`}>
          <p className={eyebrow}>Seguro e assistência</p>
          <h2 id="requinte-insurers" className="text-3xl font-bold tracking-tight">Coris e GTA</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">A Requinte ajuda você a comparar as opções de seguro e assistência para o seu roteiro, explicando coberturas, limites e condições antes da contratação.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Fornecedores de seguro e assistência">
            <li className="grid min-h-28 place-items-center rounded-xl border bg-white p-5"><img src="/seguro-viagem/coris-imm.png" alt="Coris Seguro Viagem" width={172} height={35} loading="lazy" className="h-auto max-w-full" /></li>
            <li className="grid min-h-28 place-items-center rounded-xl border bg-white p-5"><img src={gtaLogo.url} alt="GTA — Global Travel Assistance" loading="lazy" className="h-16 w-48 object-contain" /></li>
          </ul>
        </div>
      </section>
    ) : karibu ? (
      <section className="bg-white" aria-labelledby="insurance-partner-title">
        <div className={`${siteContainer(true)} py-12 md:py-16`}>
          <p className={eyebrow}>Seguro e assistência</p>
          <h2 id="insurance-partner-title" className="text-3xl font-bold tracking-tight">GTA e SafetyCard</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">Peça à Karibu para comparar as opções e explicar o que cada plano oferece para o seu roteiro.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Fornecedores de seguro e assistência">
            <li className="grid min-h-28 place-items-center rounded-xl border bg-white p-5"><img src={gtaLogo.url} alt="GTA — Global Travel Assistance" loading="lazy" className="h-16 w-48 object-contain" /></li>
            <li className="grid min-h-28 place-items-center rounded-xl border bg-white p-5"><img src="/seguro-viagem/safetycard-karibu.png" alt="SafetyCard — Assistência Viagem" width={848} height={224} loading="lazy" className="h-auto max-h-16 w-56 max-w-full object-contain" /></li>
          </ul>
        </div>
      </section>
    ) : homeFaq ? (
      <section className="bg-white" aria-labelledby="insurance-partner-title">
        <div className={`${siteContainer(true)} grid items-center gap-6 py-12 md:grid-cols-[1.1fr_0.9fr] md:py-16`}>
          <div>
            <p className={eyebrow}>{imm || mundo ? "Seguro e assistência" : `A escolha da ${bagagem ? corisAgency : gtaAgency}`}</p>
            <h2 id="insurance-partner-title" className="text-3xl font-bold tracking-tight">{coris ? "Coris Seguro Viagem" : "Seguro Viagem GTA"}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">{coris ? (mundo ? "Com a Coris Seguro Viagem, ajudamos você a comparar coberturas e escolher um plano de acordo com o seu destino e roteiro." : `Com a Coris Seguro Viagem, a ${corisAgency} ajuda você a comparar coberturas e escolher um plano de acordo com seu destino e seu roteiro.`) : `Um imprevisto pode mudar os planos da viagem. Por isso, a ${gtaAgency} selecionou a GTA (Global Travel Assistance) para cotar a proteção do seu roteiro. Nossa equipe ajuda você a entender o que o plano cobre e como acionar a assistência se precisar.`}</p>
          </div>
          <div className="mx-auto grid min-h-24 w-full max-w-xs place-items-center rounded-xl border bg-white p-5">
            {coris
              ? <img src="/seguro-viagem/coris-imm.png" alt="Coris Seguro Viagem" width={172} height={35} loading="lazy" className="h-auto max-w-full" />
              : <img src={gtaLogo.url} alt="GTA — Global Travel Assistance" loading="lazy" className="h-14 w-48 object-contain" />}
          </div>
        </div>
      </section>
    ) : (
    <section className="bg-card"><div className={`${siteContainer(true)} py-12 md:py-16`}><p className={eyebrow}>Marcas de referência</p><h2 className="text-3xl font-bold tracking-tight">Opções de seguro e assistência</h2><p className="mt-2 text-muted-foreground">Exemplos do mercado. As marcas não indicam parceria comercial nem disponibilidade para todos os roteiros.</p><ul className="mt-6 grid max-w-lg grid-cols-2 gap-3" aria-label="Exemplos de marcas">{[["Allianz Travel","allianz.png"],["Affinity Seguro Viagem","affinity.png"]].map(([name,file])=><li key={name} className="grid min-h-20 place-items-center rounded-xl border bg-white p-3"><img src={`/seguro-viagem/${file}`} alt={name} loading="lazy" className="h-10 w-32 object-contain"/></li>)}</ul></div></section>
    )}
    <section id="cotar-seguro" className={`${softSection} scroll-mt-24`}><div className={`${siteContainer(true)} grid gap-7 py-12 md:grid-cols-[0.85fr_1.15fr] md:py-16`}><div><p className={eyebrow}>Cotação em três etapas</p><h2 className="text-3xl font-bold tracking-tight">Conte como será a viagem</h2><p className="mt-3 leading-relaxed text-muted-foreground">Destino, datas e idades ajudam a equipe a selecionar as opções. Solicitar a proposta não gera cobrança nem contrata uma apólice.</p>{preview && <p className="mt-4 font-semibold">Use dados fictícios para testar.</p>}</div>{preview ? <InsuranceForm preview providers={providers}/> : <LiveInsuranceForm hostname={hostname} providers={providers}/>}</div></section>
    {homeFaq ? <ShoppingServiceFaq agencyName={imm ? "IMM Viagens e Turismo" : bagagem ? "Bagagem na Mão" : curti ? "Curti Viagens" : mundo ? "O Mundo em Cores" : karibu ? "Karibu Viagens e Turismo" : undefined} hostname={hostname} info={info} questions={faqs} topic="seguro viagem" preview={preview} /> :
    <section className="bg-card"><div className={`${siteContainer(true)} py-12 md:py-16`}><p className={eyebrow}>Perguntas frequentes</p><h2 className="mb-6 text-3xl font-bold tracking-tight">Antes de pedir sua cotação</h2>{faqs.map(([q,a])=><details key={q} className="mb-3 rounded-xl border bg-background p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 leading-relaxed text-muted-foreground">{a}</p></details>)}</div></section>}
  </div>;
}
