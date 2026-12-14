import { useRef, useState, type FormEvent } from "react";
import { CalendarDays, Clock3, MapPin, Ticket, Users, X, ZoomIn } from "lucide-react";
import { chicago, chicagoBroadwayInboundFaq } from "@/lib/broadway/chicagoPilot";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { chicagoBookingMonths, chicagoRequest, chicagoToday, isChicagoInnovatiHost } from "@/lib/broadway/chicagoRequest";
import { AGENCY_SECTION_EYEBROW_CLASS } from "@/lib/agencySiteTypography";
import { ChicagoGallery } from "./ChicagoGallery";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/30 bg-background px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/5 focus-visible:outline focus-visible:outline-2";
const field = "mt-2 min-h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 py-2 font-normal text-[#201920]";
const kickerStyle = { color: "var(--wl-innovati-logo-orange, #F88C0D)" };
const icons = [Clock3, Users, CalendarDays, Ticket];

export default function InnovatiChicagoPilot({ hostname }: { hostname: string }) {
  const { state, error, submit } = useAgencySiteRequest(hostname);
  const sending = useRef(false);
  const [month, setMonth] = useState("");
  const [precise, setPrecise] = useState(false);
  const [flex, setFlex] = useState("Posso considerar datas próximas");
  const months = chicagoBookingMonths();
  const today = chicagoToday();
  const [lastYear, lastMonth] = months[months.length - 1].key.split("-").map(Number);
  const lastDay = new Date(Date.UTC(lastYear, lastMonth, 0)).toISOString().slice(0, 10);
  const [summary, setSummary] = useState("");
  const [zoom, setZoom] = useState(false);
  const seatDialog = useRef<HTMLDialogElement>(null);
  const seatButton = useRef<HTMLButtonElement | null>(null);
  function openSeatMap(button: HTMLButtonElement) {
    seatButton.current = button;
    setZoom(false);
    seatDialog.current?.showModal();
  }
  function choosePeriod(exact: boolean) {
    setPrecise(exact);
    setFlex("Posso considerar datas próximas");
    setSummary("");
  }
  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || !isChicagoInnovatiHost(hostname) || !isChicagoInnovatiHost(window.location.hostname)) return;
    const payload = chicagoRequest(new FormData(event.currentTarget));
    if (!payload) { setSummary("Confira os dados de contato, a data, a quantidade e o consentimento."); return; }
    sending.current = true;
    setSummary("");
    try { await submit(payload); }
    finally { sending.current = false; }
  }

  return (
    <div className="min-h-screen bg-[#fbf9f8] text-[#211a20]">
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 md:pt-12">
        <p className={AGENCY_SECTION_EYEBROW_CLASS} style={kickerStyle}>Musical · Broadway</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold leading-none tracking-tight sm:text-7xl">{chicago.title}</h1>
        <a href="#localizacao" className="mt-3 inline-flex items-start gap-2 text-sm text-[#58494f] hover:underline"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {chicago.venue} · West 49th Street, Nova York</a>
        <ChicagoGallery videoId={chicago.videoId} />

        <section id="cotacao" className="mt-8 scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className={AGENCY_SECTION_EYEBROW_CLASS} style={kickerStyle}>Planeje sua ida</p><h2 className="mt-1 font-serif text-3xl font-semibold">Solicite uma cotação</h2></div>
          </div>
          <p className="mt-2 text-sm text-[#58494f]">Escolha um mês ou uma data exata e informe a quantidade de ingressos.</p>
          <form className="mt-5" onSubmit={request} onChange={() => setSummary("")}>
            <fieldset disabled={state === "submitting" || state === "success"} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="min-w-0">
                <div role="group" aria-label="Tipo de período" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <button type="button" aria-pressed={!precise} onClick={() => choosePeriod(false)} className={`rounded-sm font-semibold focus-visible:outline focus-visible:outline-offset-2 ${!precise ? "text-foreground" : "text-primary underline underline-offset-2"}`}>Mês desejado</button>
                  <button type="button" aria-pressed={precise} onClick={() => choosePeriod(true)} className={`rounded-sm font-semibold focus-visible:outline focus-visible:outline-offset-2 ${precise ? "text-foreground" : "text-primary underline underline-offset-2"}`}>Data exata</button>
                </div>
                {precise ? (
                  <input aria-label="Data exata" className={field} name="date" type="date" min={today} max={lastDay} required />
                ) : (
                  <select aria-label="Mês desejado" className={field} name="month" value={month} required onChange={e => setMonth(e.target.value)}>
                    <option value="">Selecione o mês</option>
                    {months.map(m => <option key={m.key} value={m.key}>{m.label.charAt(0).toUpperCase() + m.label.slice(1)}</option>)}
                  </select>
                )}
              </div>
              <label className="min-w-0 text-sm font-semibold">Ingressos<input className={field} name="tickets" type="number" min={1} max={200} defaultValue={2} required /></label>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <label htmlFor="chicago-sector" className="text-sm font-semibold">Setor de preferência</label>
                  <button type="button" aria-haspopup="dialog" aria-controls="chicago-seat-map" className="rounded-sm text-xs font-semibold text-primary underline underline-offset-2 focus-visible:outline focus-visible:outline-offset-2" onClick={e => openSeatMap(e.currentTarget)}>Ver mapa</button>
                </div>
                <select id="chicago-sector" className={field} name="sector" defaultValue="Sem preferência"><option>Sem preferência</option><option>Orquestra</option><option>Mezanino dianteiro</option><option>Mezanino traseiro</option></select>
              </div>
              <label className="min-w-0 text-sm font-semibold">Flexibilidade<select className={field} name="flex" value={flex} onChange={e => setFlex(e.target.value)}><option>Posso considerar datas próximas</option><option>{precise ? "Só nessa data" : "Somente nesse mês"}</option></select></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold">Seu nome<input className={field} name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
            <label className="text-sm font-semibold">WhatsApp<input className={field} name="phone" type="tel" maxLength={24} autoComplete="tel" /></label>
            <label className="text-sm font-semibold">E-mail<input className={field} name="email" type="email" maxLength={160} autoComplete="email" /></label>
          </div>
          <p className="text-xs text-[#65535d]">Informe pelo menos um contato.</p>
          <input aria-hidden="true" className="hidden" name="website" tabIndex={-1} autoComplete="off" />
          <label className="block text-sm"><input type="checkbox" name="consent" required className="mr-2" />Autorizo a Innovati Travel a usar meus dados para responder à cotação conforme a <a className="underline" href={agencySiteHref("/politicasdeprivacidade")} target="_blank" rel="noreferrer">Política de Privacidade</a>.</label>
          <button className={primary} type="submit"><Ticket className="h-4 w-4" aria-hidden /> {state === "submitting" ? "Enviando…" : "Solicitar cotação à Innovati Travel"}</button>
          </fieldset>
          {state === "success" && <p role="status" className="mt-4 text-sm font-semibold">Pedido recebido pela Innovati Travel. A equipe entrará em contato para confirmar as opções.</p>}
          {error && <p role="alert" className="mt-4 text-sm">{error}</p>}
            {summary && <p role="status" className="mt-4 rounded-xl bg-[#f8eef2] px-4 py-3 text-sm">{summary}</p>}
          </form>
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="porque"><h2 id="porque" className="font-serif text-3xl font-semibold">Por que escolher Chicago?</h2><div className="mt-4 space-y-4 leading-relaxed text-[#58494f]">{chicago.paragraphs.map(p => <p key={p}>{p}</p>)}</div></section>
          <section aria-labelledby="informacoes" className="rounded-2xl border border-[#eadde2] bg-white p-5"><h2 id="informacoes" className="font-serif text-2xl font-semibold">Antes de reservar</h2><dl className="mt-3 divide-y divide-[#eee5e9]">{chicago.facts.map(({label,value,note},i) => {const Icon=icons[i];return <div key={label} className="flex gap-3 py-3"><Icon aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><dt className="text-xs text-[#65535d]">{label}</dt><dd className="font-semibold">{value}</dd><dd className="text-xs text-[#65535d]">{note}</dd></div></div>})}</dl></section>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <section id="assentos" className="scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-6">
            <p className={AGENCY_SECTION_EYEBROW_CLASS} style={kickerStyle}>Escolha seu setor</p><h2 className="mt-1 font-serif text-3xl font-semibold">Mapa de assentos</h2>
            <p className="mt-2 text-sm text-[#58494f]">Orquestra no nível do palco; mezanino dianteiro e traseiro no piso superior. É uma planta do teatro, não um mapa de disponibilidade.</p>
            <button type="button" aria-haspopup="dialog" aria-controls="chicago-seat-map" onClick={e => openSeatMap(e.currentTarget)} aria-label="Ampliar mapa oficial de assentos" className="mt-4 block w-full overflow-hidden rounded-xl border border-[#eadde2] bg-white text-center focus-visible:outline">
              <img src={chicago.seats} alt="Planta do Ambassador Theatre: palco, orquestra e mezanino" className="h-56 w-full object-contain p-2" loading="lazy" />
              <span className="flex items-center justify-center gap-2 border-t border-[#eadde2] py-3 text-sm font-semibold text-primary"><ZoomIn className="h-4 w-4" aria-hidden /> Ampliar mapa</span>
            </button>
            <dialog ref={seatDialog} id="chicago-seat-map" aria-labelledby="mapa-dialog" onClose={() => seatButton.current?.focus()} className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl bg-white p-0 text-[#211a20] backdrop:bg-black/65">
              <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-3"><h3 id="mapa-dialog" className="font-semibold">Ambassador Theatre · assentos</h3><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={zoom} className={secondary} onClick={() => setZoom(!zoom)}>{zoom ? "Ajustar à tela" : "Aumentar zoom"}</button><button type="button" aria-label="Fechar mapa" className={secondary} onClick={() => seatDialog.current?.close()}><X className="h-4 w-4" /></button></div></div>
              <div className="max-h-[70vh] overflow-auto bg-white p-4"><img src={chicago.seats} alt="Planta oficial dos assentos do Ambassador Theatre" className={zoom ? "w-[1100px] max-w-none" : "mx-auto h-auto w-full max-w-[800px]"} /></div>
            </dialog>
          </section>
          <section id="localizacao" className="scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-6">
            <p className={AGENCY_SECTION_EYEBROW_CLASS} style={kickerStyle}>Como chegar</p><h2 className="mt-1 font-serif text-3xl font-semibold">{chicago.venue}</h2><p className="mt-2 text-sm text-[#58494f]">{chicago.address}</p>
            <iframe src={chicago.mapsEmbed} title="Localização do Ambassador Theatre no Google Maps" className="mt-4 h-56 w-full rounded-xl border border-[#eadde2]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            <a href={chicago.maps} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary underline" target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden /> Abrir no Google Maps</a>
          </section>
        </div>

        <section id="perguntas" className="mt-10 scroll-mt-6">
          <h2 className="font-serif text-3xl font-semibold">Perguntas frequentes</h2>
          {chicagoBroadwayInboundFaq.map(group => (
            <div key={group.title} className="mt-5">
              <h3 className="mb-2 text-lg font-semibold">{group.title}</h3>
              <div className="divide-y divide-[#eee4e8] rounded-2xl border border-[#eadde2] bg-white px-5">
                {group.items.map(([q, a]) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold text-primary">{q}</summary><p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-[#58494f]">{a}</p></details>)}
              </div>
            </div>
          ))}
        </section>
        <footer className="mt-8 text-xs leading-relaxed text-[#65535d]">Informações consultadas em 14/12/2026 no <a href={chicago.supplier} target="_blank" rel="noreferrer" className="underline">Broadway Inbound</a>.</footer>
      </div>
    </div>
  );
}
