import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { CalendarDays, CircleHelp, ClipboardCheck, Headphones, Route, ShieldCheck, WalletCards } from "lucide-react";
import { rentalDefaults, rentalRequest, validateRentalStep, type RentalInputs } from "./rentalModel";
import { AddToTripButton, useTripCartAccount } from "@/components/whitelabel/TripCart";
import "./carRental.css";

const brandsBrasil = [
  ["Localiza", "localiza.svg"], ["Movida", "movida.webp"], ["Unidas", "unidas.svg"],
];
const brandsExterior = [
  ["Hertz", "hertz.svg"], ["Alamo", "alamo.webp"], ["Budget", "budget.svg"], ["Dollar", "dollar.webp"],
  ["Avis", "avis.svg"], ["Enterprise", "enterprise.webp"], ["National", "national.svg"], ["Europcar", "europcar.svg"], ["SIXT", "sixt.svg"],
];

const benefits = [
  { Icon: WalletCards, title: "O custo vai além da diária", text: "Taxas, extras e valores cobrados no destino podem mudar a comparação. Se houver caução, mostramos o que é bloqueio no cartão e o que é custo da locação." },
  { Icon: ShieldCheck, title: "Proteção sem letras miúdas", text: "Explicamos o que está incluído, o que fica de fora e em que situações pode haver franquia ou outro valor de responsabilidade do condutor." },
  { Icon: Route, title: "Um carro que cabe na viagem", text: "O espaço para pessoas e malas, os horários do voo e uma devolução em outra cidade entram na proposta. Em viagens internacionais, verificamos também as restrições do trajeto." },
  { Icon: Headphones, title: "Uma pessoa para falar com você", text: "Antes de reservar, você sabe o que esperar. Se surgirem dúvidas ou mudanças no roteiro, fala com quem conhece sua solicitação." },
];

export const carRentalQuestions = [
  ["O que recebo depois de pedir a cotação?", "A agência avalia o seu roteiro e retorna com as opções disponíveis e as condições de cada proposta. O pedido não é uma reserva e não gera cobrança."],
  ["Posso retirar o carro em uma cidade e devolver em outra?", "Pode ser possível, conforme a locadora e o trajeto. A agência verifica a disponibilidade e indica na proposta se há taxa de devolução em outra localidade."],
  ["A proposta pode incluir cadeirinha ou outro condutor?", "Sim. Informe esses itens na solicitação para a agência verificar disponibilidade, condições e valores com a locadora."],
  ["A agência também cota para viagens no exterior?", "Sim, conforme disponibilidade no destino. Se a viagem passar por mais de um país, informe o roteiro para avaliarmos as condições da locação."],
] as const;

function BrandShelf({ title, brands }: { title: string; brands: string[][] }) {
  return <div className="cr-shelf"><h3>{title}</h3><ul aria-label={title}>{brands.map(([name, file]) =>
    <li key={name} data-brand={name}><img src={`/car-rental-media/${file}`} alt={name} loading="lazy" width="132" height="48" /></li>
  )}</ul></div>;
}

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={wide ? "cr-field cr-wide" : "cr-field"}><span>{label}</span>{children}</label>;
}

type Props = { preview: boolean; submit?: (payload: ReturnType<typeof rentalRequest>) => Promise<unknown>; error?: string | null; privacyUrl?: string; hideFaq?: boolean };
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };

function RentalForm({ preview, submit, error, privacyUrl = "/politicasdeprivacidade" }: Props) {
  const signedInCart = useTripCartAccount();
  const accountCart = signedInCart && !preview;
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(rentalDefaults);
  const [issue, setIssue] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const lock = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const set = <K extends keyof RentalInputs>(key: K, value: RentalInputs[K]) => {setValues(v => ({...v, [key]: value})); setIssue(null);};
  const changeStep = (next: number) => {setStep(next); setIssue(null); requestAnimationFrame(() => title.current?.focus());};
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (accountCart && step === 3) return;
    if (lock.current) return;
    const problem = validateRentalStep(step, values, localToday());
    if (problem) {setIssue(problem); return;}
    if (step < 3) {changeStep(step + 1); return;}
    if (preview) {setDone(true); setValues(rentalDefaults); requestAnimationFrame(() => title.current?.focus()); return;}
    if (!submit) {setIssue("O envio da cotação está indisponível. Tente novamente mais tarde."); return;}
    lock.current = true;
    setSending(true);
    try {
      const result = await submit(rentalRequest(values));
      if (result && typeof result === "object" && "success" in result && result.success === true) {
        setDone(true);
        setValues(rentalDefaults);
        requestAnimationFrame(() => title.current?.focus());
      } else setIssue("Não foi possível confirmar o envio. Seus dados continuam preenchidos para tentar novamente.");
    } catch {setIssue("Não foi possível enviar a solicitação. Tente novamente.");}
    finally {lock.current = false;setSending(false);}
  };

  if (done) return <div className="cr-form cr-confirm" aria-live="polite"><ClipboardCheck aria-hidden="true"/><h3 ref={title} tabIndex={-1}>{preview ? "Simulação concluída" : "Solicitação recebida"}</h3><p>{preview ? "Nenhum dado foi enviado ou salvo nesta prévia." : "A agência vai analisar seu pedido e entrar em contato pelo WhatsApp. O envio não confirma uma reserva."}</p><button type="button" className="cr-secondary" onClick={() => {setDone(false);changeStep(1);}}>Começar outra cotação</button></div>;

  return <form className="cr-form" onSubmit={onSubmit} aria-label="Cotação de locação de carro">
    <ol className="cr-progress" aria-label="Etapas da cotação">{["Trajeto", "Perfil", accountCart ? "Confirmar" : "Contato"].map((label,i) => <li key={label} aria-current={step===i+1 ? "step" : undefined} data-complete={step>i+1}><span>{i+1}</span>{label}</li>)}</ol>
    <h3 ref={title} tabIndex={-1}>{["Onde e quando?", "O que o carro precisa acomodar?", accountCart ? "Adicione o carro à sua viagem" : "Como podemos falar com você?"][step-1]}</h3>
    <div className="cr-fields">
    {step===1 && <>
      <fieldset className="cr-wide cr-market"><legend>Onde você vai alugar?</legend>{["Brasil", "Exterior"].map(m => <label key={m}><input type="radio" name="rental-market" value={m} checked={values.market===m} onChange={() => {set("market",m);}}/>{m}</label>)}</fieldset>
      {values.market==="Exterior" && <Field label="País de retirada" wide><input maxLength={80} required value={values.country} onChange={e => set("country",e.target.value)} placeholder="Ex.: Estados Unidos"/></Field>}
      <Field label="Cidade ou aeroporto de retirada" wide><input maxLength={120} required value={values.pickup} onChange={e => set("pickup",e.target.value)} placeholder="Ex.: Recife ou aeroporto REC"/></Field>
      <Field label="Data de retirada"><input type="date" min={localToday()} required value={values.pickupDate} onChange={e => set("pickupDate",e.target.value)}/></Field>
      <Field label="Horário de retirada (local)"><input type="time" required value={values.pickupTime} onChange={e => set("pickupTime",e.target.value)}/></Field>
      <label className="cr-wide cr-check"><input type="checkbox" checked={values.sameReturn} onChange={e => set("sameReturn",e.target.checked)}/>Devolução no mesmo local</label>
      {!values.sameReturn && <Field label="Cidade ou aeroporto de devolução" wide><input maxLength={120} required value={values.dropoff} onChange={e => set("dropoff",e.target.value)} placeholder="Se for outro país, informe também o país"/></Field>}
      <Field label="Data de devolução"><input type="date" min={values.pickupDate || localToday()} required value={values.dropoffDate} onChange={e => set("dropoffDate",e.target.value)}/></Field>
      <Field label="Horário de devolução (local)"><input type="time" required value={values.dropoffTime} onChange={e => set("dropoffTime",e.target.value)}/></Field>
      {values.market==="Exterior" && <><label className="cr-wide cr-check"><input type="checkbox" checked={values.crossing} onChange={e => set("crossing",e.target.checked)}/>Pretendo cruzar fronteiras com o carro</label>{values.crossing && <Field label="Países do trajeto" wide><input maxLength={160} required value={values.countries} onChange={e => set("countries",e.target.value)}/></Field>}</>}
    </>}
    {step===2 && <>
      <Field label="Quantas pessoas?"><select value={values.travelers} onChange={e => set("travelers",e.target.value)}>{["1","2","3","4","5","6","7","8 ou mais"].map(i=><option key={i}>{i}</option>)}</select></Field>
      <Field label="Quantas malas?"><select value={values.luggage} onChange={e => set("luggage",e.target.value)}>{["0","1","2","3","4","5","6 ou mais"].map(i=><option key={i}>{i}</option>)}</select></Field>
      <Field label="Idade do condutor principal"><select required value={values.ageBand} onChange={e => set("ageBand",e.target.value)}><option value="">Selecione uma faixa</option>{["18 a 20 anos","21 a 24 anos","25 a 69 anos","70 anos ou mais"].map(i=><option key={i}>{i}</option>)}</select></Field>
      <Field label="Categoria"><select value={values.category} onChange={e => set("category",e.target.value)}>{["Quero uma recomendação","Econômico","Sedã","SUV","Minivan ou 7 lugares","Outra categoria"].map(i=><option key={i}>{i}</option>)}</select></Field>
      <Field label="Câmbio" wide><select value={values.transmission} onChange={e => set("transmission",e.target.value)}>{["Sem preferência","Automático","Manual"].map(i=><option key={i}>{i}</option>)}</select></Field>
      <label className="cr-check"><input type="checkbox" checked={values.extraDriver} onChange={e => set("extraDriver",e.target.checked)}/>Outro condutor</label>
      <label className="cr-check"><input type="checkbox" checked={values.childSeat} onChange={e => set("childSeat",e.target.checked)}/>Cadeirinha ou assento infantil</label>
      <Field label="Algo mais? (opcional)" wide><textarea rows={2} maxLength={600} value={values.notes} onChange={e => set("notes",e.target.value)} placeholder="Ex.: bagagem especial, voo noturno ou quantidade de cadeirinhas"/></Field>
    </>}
    {step===3 && !accountCart && <>
      <Field label="Nome" wide><input required maxLength={100} autoComplete="name" value={values.name} onChange={e => set("name",e.target.value)} placeholder={preview ? "Ex.: Pessoa de Teste" : undefined}/></Field>
      <Field label="WhatsApp com DDD" wide><input type="tel" required maxLength={25} autoComplete="tel" value={values.phone} onChange={e => set("phone",e.target.value)} placeholder={preview ? "(11) 90000-0000" : undefined}/></Field>
      <Field label="E-mail (opcional)" wide><input type="email" maxLength={140} autoComplete="email" value={values.email} onChange={e => set("email",e.target.value)} placeholder={preview ? "teste@example.com" : undefined}/></Field>
      <label className="cr-check cr-wide"><input type="checkbox" checked={values.consent} onChange={e => set("consent",e.target.checked)}/><span>{preview ? "Simular a autorização para contato sobre esta cotação." : <>Concordo com o uso dos meus dados para responder a esta cotação, conforme a <a href={privacyUrl}>Política de Privacidade</a>.</>}</span></label>
      <div className="cr-trap" aria-hidden="true"><label>Deixe em branco<input tabIndex={-1} autoComplete="off" value={values.honeypot} onChange={e => set("honeypot",e.target.value)}/></label></div>
    </>}
    </div>
    {(issue || error) && <p className="cr-error" role="alert">{error || issue}</p>}
    {!preview && step===3 && <div className="cr-wide" style={{ marginTop: 12 }}><AddToTripButton disabled={sending} build={() => { const request = rentalRequest(values); return { ...request, details: { condutor_adicional: request.details.condutor_adicional, cadeirinha: request.details.cadeirinha, ...(request.details.travessia_fronteiras ? { travessia_fronteiras: request.details.travessia_fronteiras } : {}) } }; }} onAdded={() => {setValues(rentalDefaults); changeStep(1);}} /></div>}
    <div className="cr-actions">{step>1 && <button className="cr-secondary" type="button" disabled={sending} onClick={() => changeStep(step-1)}>Voltar</button>}{(!accountCart || step < 3) && <button type="submit" className="cr-button" disabled={sending}>{sending?"Enviando…":step<3?"Continuar":preview?"Simular envio":"Solicitar cotação"}</button>}</div>
  </form>;
}

export default function CarRentalContent(props: Props) {
  return <div className="cr-page">
    {props.preview && <div className="cr-preview">Prévia para revisão · Formulário sem envio de dados</div>}
    <section className="cr-hero" aria-labelledby="cr-headline">
      <div className="cr-bound cr-hero-layout">
        <div className="cr-intro"><p className="cr-kicker">Locação de carro · Brasil e exterior</p><h1 id="cr-headline">O carro certo para a sua viagem</h1><p className="cr-lead">A diária é só uma parte da conta. A agência compara as condições da locação e explica o que está incluído antes de você reservar.</p><a className="cr-button" href="#cotar-carro">Pedir cotação</a><p className="cr-small">Sem compromisso de reserva.</p></div>
        <img className="cr-hero-photo" src="/car-rental-media/capa-locacao.webp" alt="Viajante colocando malas no porta-malas de um carro em uma estrada litorânea" width={960} height={720} fetchPriority="high" />
      </div>
    </section>
    <section className="cr-bound cr-section" aria-labelledby="cr-why"><div className="cr-heading"><p className="cr-kicker">Por que cotar com a agência?</p><h2 id="cr-why">Duas diárias parecidas podem ter condições bem diferentes</h2><p>Reservar on-line ou no balcão é possível. A diferença é ter alguém olhando para o conjunto da viagem, não só para o preço que aparece primeiro.</p></div>
      <div className="cr-benefits">{benefits.map(({Icon,title,text}) => <article key={title}><span className="cr-icon"><Icon aria-hidden="true"/></span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>
    <section className="cr-brands" aria-labelledby="cr-brands"><div className="cr-bound cr-section"><div className="cr-heading"><p className="cr-kicker">Locadoras de referência</p><h2 id="cr-brands">Opções no Brasil e no exterior</h2><p>A agência verifica quais locadoras atendem ao seu roteiro. As marcas abaixo são exemplos; disponibilidade e contratação dependem da cotação.</p></div><BrandShelf title="No Brasil" brands={brandsBrasil}/><BrandShelf title="No exterior" brands={brandsExterior}/></div></section>
    <section className="cr-bound cr-section cr-quote" id="cotar-carro" aria-labelledby="cr-quote"><div className="cr-heading"><p className="cr-kicker">Sua cotação, em três etapas</p><h2 id="cr-quote">Conte como será sua viagem</h2><p>Com o trajeto e o perfil de quem viaja, a agência pode buscar opções que façam sentido para você.</p><p className="cr-note"><CalendarDays aria-hidden="true"/> A solicitação não gera cobrança nem confirma a reserva.</p>{props.preview && <p><strong>Use dados fictícios</strong> para testar o formulário.</p>}</div><RentalForm {...props}/></section>
    {!props.hideFaq && <section className="cr-faq" aria-labelledby="cr-faq"><div className="cr-bound cr-section"><div className="cr-heading"><p className="cr-kicker">Perguntas frequentes</p><h2 id="cr-faq">Antes de pedir a cotação</h2></div>{carRentalQuestions.map(([q,a])=><details key={q}><summary><CircleHelp aria-hidden="true"/>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>}
  </div>;
}
