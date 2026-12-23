import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Anchor, BedDouble, CalendarDays, CircleHelp, ClipboardCheck, FileCheck2, Headphones, Utensils } from "lucide-react";
import { CRUISE_CABINS, CRUISE_DURATIONS, CRUISE_LINES, CRUISE_LINES_BRASIL, CRUISE_LINES_EXTERIOR, CRUISE_REGIONS, cruiseDefaults, cruiseRequest, cruiseSummaryLines, validateCruiseStep, type CruiseInputs } from "./cruisesModel";
import { AddToTripButton, useTripCartFirst } from "@/components/whitelabel/TripCart";
import capa from "@/assets/cruises-landing/capa-cruzeiros.webp.asset.json";
import msc from "@/assets/cruises-landing/msc.png.asset.json";
import costa from "@/assets/cruises-landing/costa.png.asset.json";
import princess from "@/assets/cruises-landing/princess.png.asset.json";
import disney from "@/assets/cruises-landing/disney-cruise-line.webp.asset.json";
import royal from "@/assets/cruises-landing/royal-caribbean.svg.asset.json";
import ncl from "@/assets/cruises-landing/ncl.svg.asset.json";
import "@/components/carRental/carRental.css";
import "./cruisesLanding.css";
import CruiseMonthPicker from "./CruiseMonthPicker";

const logos: Partial<Record<(typeof CRUISE_LINES)[number], string>> = {
  "MSC Cruzeiros": msc.url, "Costa Cruzeiros": costa.url, "Princess Cruises": princess.url,
  "Disney Cruise Line": disney.url, "Royal Caribbean": royal.url, "Norwegian Cruise Line": ncl.url,
};

const benefits = [
  { Icon: BedDouble, title: "A cabine certa para você", text: "Interna, externa, com varanda ou suíte: explicamos a diferença entre as categorias e o que a posição no navio muda na sua viagem." },
  { Icon: Utensils, title: "O que está incluído a bordo", text: "Refeições, bebidas, taxas e serviços variam conforme a companhia e a tarifa. Mostramos o que entra no valor e o que é cobrado à parte." },
  { Icon: FileCheck2, title: "Roteiro e documentos", text: "As escalas definem os documentos exigidos para embarcar. Verificamos o que o seu roteiro pede antes de você reservar." },
  { Icon: Headphones, title: "Uma pessoa para falar com você", text: "Do primeiro pedido ao embarque, você fala com quem conhece a sua solicitação e pode tirar dúvidas quando o plano mudar." },
];

export const cruiseQuestions = [
  ["O que recebo depois de pedir a cotação?", "A agência avalia o seu pedido e retorna com as opções de navio, roteiro e cabine disponíveis para o período. O pedido não é uma reserva e não gera cobrança."],
  ["Ainda não sei qual navio ou companhia escolher. Posso pedir assim mesmo?", "Pode. Informe a região, a época e quem vai viajar, e a agência indica as opções que combinam com o seu perfil."],
  ["A agência cota cruzeiros no Brasil e no exterior?", "Sim, conforme a disponibilidade de cada companhia para a data e o roteiro desejados."],
  ["Posso pedir o cruzeiro junto com passagem aérea e hotel?", "Sim. Adicione o cruzeiro à sua viagem e inclua os outros serviços antes de enviar; a agência recebe tudo em um único pedido."],
] as const;

function BrandShelf({ title, brands }: { title: string; brands: readonly (typeof CRUISE_LINES)[number][] }) {
  return <div className="cr-shelf cz-shelf"><h3>{title}</h3><ul aria-label={title}>{brands.map(name =>
    <li key={name} data-brand={name}>{logos[name] ? <img src={logos[name]} alt={name} loading="lazy" width="160" height="54" /> : <span className="cz-brand-name">{name}</span>}</li>
  )}</ul></div>;
}

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={wide ? "cr-field cr-wide" : "cr-field"}><span>{label}</span>{children}</label>;
}

type Props = { preview: boolean; submit?: (payload: ReturnType<typeof cruiseRequest>) => Promise<unknown>; error?: string | null; privacyUrl?: string; hideFaq?: boolean };
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

function CruiseForm({ preview, submit, error, privacyUrl = "/politicasdeprivacidade" }: Props) {
  // Sites com a cesta: o cruzeiro só é adicionado à Minha Viagem; contato e envio ficam na cesta.
  const cartFirst = useTripCartFirst() && !preview;
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(cruiseDefaults);
  const [issue, setIssue] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const lock = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const set = <K extends keyof CruiseInputs>(key: K, value: CruiseInputs[K]) => { setValues(v => ({ ...v, [key]: value })); setIssue(null); };
  const toggleLine = (name: string) => set("lines", values.lines.includes(name) ? values.lines.filter(l => l !== name) : [...values.lines, name]);
  const changeStep = (next: number) => { setStep(next); setIssue(null); requestAnimationFrame(() => title.current?.focus()); };
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cartFirst && step === 3) return;
    if (lock.current) return;
    const problem = validateCruiseStep(step, values, thisMonth());
    if (problem) { setIssue(problem); return; }
    if (step < 3) { changeStep(step + 1); return; }
    if (preview) { setDone(true); setValues(cruiseDefaults); requestAnimationFrame(() => title.current?.focus()); return; }
    if (!submit) { setIssue("O envio da cotação está indisponível. Tente novamente mais tarde."); return; }
    lock.current = true;
    setSending(true);
    try {
      const result = await submit(cruiseRequest(values));
      if (result && typeof result === "object" && "success" in result && result.success === true) {
        setDone(true);
        setValues(cruiseDefaults);
        requestAnimationFrame(() => title.current?.focus());
      } else setIssue("Não foi possível confirmar o envio. Seus dados continuam preenchidos para tentar novamente.");
    } catch { setIssue("Não foi possível enviar a solicitação. Tente novamente."); }
    finally { lock.current = false; setSending(false); }
  };

  if (done) return <div className="cr-form cr-confirm" aria-live="polite"><ClipboardCheck aria-hidden="true" /><h3 ref={title} tabIndex={-1}>{preview ? "Simulação concluída" : "Solicitação recebida"}</h3><p>{preview ? "Nenhum dado foi enviado ou salvo nesta prévia." : "A agência vai analisar seu pedido e entrar em contato pelo WhatsApp. O envio não confirma uma reserva."}</p><button type="button" className="cr-secondary" onClick={() => { setDone(false); changeStep(1); }}>Começar outra cotação</button></div>;

  return <form className="cr-form" onSubmit={onSubmit} aria-label="Cotação de cruzeiro">
    <ol className="cr-progress" aria-label="Etapas da cotação">{["Destino", "Passageiros", cartFirst ? "Confirmar" : "Contato"].map((label, i) => <li key={label} aria-current={step === i + 1 ? "step" : undefined} data-complete={step > i + 1}><span>{i + 1}</span>{label}</li>)}</ol>
    <h3 ref={title} tabIndex={-1}>{["Para onde e quando?", "Quem vai viajar?", cartFirst ? "Adicione o cruzeiro à sua viagem" : "Como podemos falar com você?"][step - 1]}</h3>
    <div className="cr-fields">
      {step === 1 && <>
        <Field label="Região do cruzeiro" wide><select required value={values.region} onChange={e => set("region", e.target.value)}><option value="">Selecione uma região</option>{CRUISE_REGIONS.map(r => <option key={r}>{r}</option>)}</select></Field>
        {values.region === "Outro destino" && <Field label="Qual destino?" wide><input maxLength={120} required value={values.otherRegion} onChange={e => set("otherRegion", e.target.value)} placeholder="Ex.: Fiordes da Noruega" /></Field>}
        <CruiseMonthPicker min={thisMonth()} value={values.periods} onChange={months => set("periods", months)} />
        <Field label="Duração"><select value={values.duration} onChange={e => set("duration", e.target.value)}>{CRUISE_DURATIONS.map(d => <option key={d}>{d}</option>)}</select></Field>
      </>}
      {step === 2 && <>
        <Field label="Adultos"><input type="number" inputMode="numeric" min={1} max={20} required value={values.adults} onChange={e => set("adults", e.target.value)} /></Field>
        <Field label="Crianças (até 17 anos)"><input type="number" inputMode="numeric" min={0} max={10} required value={values.children} onChange={e => set("children", e.target.value)} /></Field>
        {Number(values.children) > 0 && <Field label="Idades das crianças na viagem" wide><input maxLength={60} required value={values.ages} onChange={e => set("ages", e.target.value)} placeholder="Ex.: 4, 9" /></Field>}
        <Field label="Cabine" wide><select value={values.cabin} onChange={e => set("cabin", e.target.value)}>{CRUISE_CABINS.map(c => <option key={c}>{c}</option>)}</select></Field>
        <fieldset className="cr-wide cz-lines"><legend>Companhias de interesse (opcional)</legend>{CRUISE_LINES.map(name => <label key={name} className="cr-check"><input type="checkbox" checked={values.lines.includes(name)} onChange={() => toggleLine(name)} />{name}</label>)}</fieldset>
        <Field label="Algo mais? (opcional)" wide><textarea rows={2} maxLength={600} value={values.notes} onChange={e => set("notes", e.target.value)} placeholder="Ex.: comemoração, porto de embarque preferido ou cabines próximas" /></Field>
      </>}
      {step === 3 && cartFirst && <dl className="cr-wide cz-review" aria-label="Resumo do cruzeiro">{[...cruiseSummaryLines(values), ...(values.notes.trim() ? [["Observações", values.notes.trim()] as [string, string]] : [])].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {step === 3 && !cartFirst && <>
        <Field label="Nome" wide><input required maxLength={100} autoComplete="name" value={values.name} onChange={e => set("name", e.target.value)} placeholder={preview ? "Ex.: Pessoa de Teste" : undefined} /></Field>
        <Field label="WhatsApp com DDD" wide><input type="tel" required maxLength={25} autoComplete="tel" value={values.phone} onChange={e => set("phone", e.target.value)} placeholder={preview ? "(11) 90000-0000" : undefined} /></Field>
        <Field label="E-mail (opcional)" wide><input type="email" maxLength={140} autoComplete="email" value={values.email} onChange={e => set("email", e.target.value)} placeholder={preview ? "teste@example.com" : undefined} /></Field>
        <label className="cr-check cr-wide"><input type="checkbox" checked={values.consent} onChange={e => set("consent", e.target.checked)} /><span>{preview ? "Simular a autorização para contato sobre esta cotação." : <>Concordo com o uso dos meus dados para responder a esta cotação, conforme a <a href={privacyUrl}>Política de Privacidade</a>.</>}</span></label>
        <div className="cr-trap" aria-hidden="true"><label>Deixe em branco<input tabIndex={-1} autoComplete="off" value={values.honeypot} onChange={e => set("honeypot", e.target.value)} /></label></div>
      </>}
    </div>
    {(issue || error) && <p className="cr-error" role="alert">{error || issue}</p>}
    {cartFirst && step === 3 && <div className="cr-wide" style={{ marginTop: 12 }}><AddToTripButton disabled={sending} build={() => { const request = cruiseRequest(values); return { ...request, details: {} }; }} onAdded={() => { setValues(cruiseDefaults); changeStep(1); }} /></div>}
    <div className="cr-actions">{step > 1 && <button className="cr-secondary" type="button" disabled={sending} onClick={() => changeStep(step - 1)}>Voltar</button>}{(!cartFirst || step < 3) && <button type="submit" className="cr-button" disabled={sending}>{sending ? "Enviando…" : step < 3 ? "Continuar" : preview ? "Simular envio" : "Solicitar cotação"}</button>}</div>
  </form>;
}

export default function CruisesContent(props: Props) {
  return <div className="cr-page cz-page">
    {props.preview && <div className="cr-preview">Prévia para revisão · Formulário sem envio de dados</div>}
    <section className="cr-hero" aria-labelledby="cz-headline">
      <div className="cr-bound cr-hero-layout">
        <div className="cr-intro"><p className="cr-kicker">Cruzeiros · Brasil e exterior</p><h1 id="cz-headline">O cruzeiro certo para a sua viagem</h1><p className="cr-lead">Navio, roteiro e cabine mudam a experiência a bordo. A agência compara as opções e explica o que está incluído antes de você reservar.</p><a className="cr-button" href="#cotar-cruzeiro">Pedir cotação</a><p className="cr-small">Sem compromisso de reserva.</p></div>
        <img className="cr-hero-photo" src={capa.url} alt="Casal na varanda de uma cabine de navio observando o mar ao pôr do sol" width={960} height={720} fetchPriority="high" />
      </div>
    </section>
    <section className="cr-bound cr-section" aria-labelledby="cz-why"><div className="cr-heading"><p className="cr-kicker">Por que cotar com a agência?</p><h2 id="cz-why">Dois cruzeiros parecidos podem ser viagens bem diferentes</h2><p>Reservar direto com a companhia é possível. A diferença é ter alguém olhando para o conjunto da viagem, não só para o preço que aparece primeiro.</p></div>
      <div className="cr-benefits">{benefits.map(({ Icon, title, text }) => <article key={title}><span className="cr-icon"><Icon aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>
    <section className="cr-brands" aria-labelledby="cz-brands"><div className="cr-bound cr-section"><div className="cr-heading"><p className="cr-kicker">Companhias de cruzeiro</p><h2 id="cz-brands">Opções no Brasil e no exterior</h2><p>A agência verifica quais companhias atendem ao roteiro e à data que você procura. As marcas abaixo são exemplos; disponibilidade e contratação dependem da cotação.</p></div><BrandShelf title="No Brasil" brands={CRUISE_LINES_BRASIL} /><BrandShelf title="No exterior" brands={CRUISE_LINES_EXTERIOR} /></div></section>
    <section className="cr-bound cr-section cr-quote" id="cotar-cruzeiro" aria-labelledby="cz-quote"><div className="cr-heading"><p className="cr-kicker">Sua cotação, em três etapas</p><h2 id="cz-quote">Conte como será o seu cruzeiro</h2><p>Com o destino, a época e quem vai viajar, a agência pode buscar navios e cabines que façam sentido para você.</p><p className="cr-note"><Anchor aria-hidden="true" /> Ainda não escolheu o navio? Peça uma recomendação.</p><p className="cr-note"><CalendarDays aria-hidden="true" /> A solicitação não gera cobrança nem confirma a reserva.</p>{props.preview && <p><strong>Use dados fictícios</strong> para testar o formulário.</p>}</div><CruiseForm {...props} /></section>
    {!props.hideFaq && <section className="cr-faq" aria-labelledby="cz-faq"><div className="cr-bound cr-section"><div className="cr-heading"><p className="cr-kicker">Perguntas frequentes</p><h2 id="cz-faq">Antes de pedir a cotação</h2></div>{cruiseQuestions.map(([q, a]) => <details key={q}><summary><CircleHelp aria-hidden="true" />{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>}
  </div>;
}
