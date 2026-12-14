import { useRef, useState, type FormEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Play, Ticket, Users, X, ZoomIn } from "lucide-react";
import { chicago } from "@/lib/broadway/chicagoPilot";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { chicagoRequest, isChicagoInnovatiHost } from "@/lib/broadway/chicagoRequest";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#a91e41] px-5 py-3 text-sm font-semibold text-white hover:bg-[#831531] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d6cbd0] bg-white px-4 py-2 text-sm font-semibold text-[#551b2c] hover:bg-[#faf2f5] focus-visible:outline focus-visible:outline-2";
const field = "mt-2 min-h-11 w-full min-w-0 rounded-xl border border-[#d6cbd0] bg-white px-3 py-2 font-normal text-[#201920]";
const icons = [Clock3, Users, CalendarDays, Ticket];

export default function InnovatiChicagoPilot({ hostname }: { hostname: string }) {
  const { state, error, submit } = useAgencySiteRequest(hostname);
  const sending = useRef(false);
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [summary, setSummary] = useState("");
  const [zoom, setZoom] = useState(false);
  const seatDialog = useRef<HTMLDialogElement>(null);
  const seatButton = useRef<HTMLButtonElement>(null);
  const slides = ["Vídeo oficial", ...chicago.gallery.map(p => p.label)];
  const photo = slide ? chicago.gallery[slide - 1] : undefined;
  function go(i: number) {
    setPlaying(false);
    setSlide((i + slides.length) % slides.length);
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
      <main className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 md:pt-12">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#951b3a]">Musical · Broadway</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold leading-none tracking-tight sm:text-7xl">{chicago.title}</h1>
        <a href="#localizacao" className="mt-3 inline-flex items-start gap-2 text-sm text-[#58494f] hover:underline"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {chicago.venue} · West 49th Street, Nova York</a>
        <nav aria-label="Nesta página" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-[#752039]">
          <a className="hover:underline" href="#cotacao">Cotação</a><a className="hover:underline" href="#assentos">Mapa de assentos</a><a className="hover:underline" href="#perguntas">Perguntas frequentes</a>
        </nav>

        <section aria-label="Galeria do musical" className="mt-6">
          <div className="relative grid aspect-video max-h-[480px] w-full place-items-center overflow-hidden rounded-2xl bg-[#160e13]">
            {photo ? <img src={photo.file} alt={photo.alt} className="absolute inset-0 h-full w-full object-contain" /> : playing ? (
              <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${chicago.videoId}?autoplay=1`} title="Chicago: vídeo oficial do musical" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : <>
              <p className="sr-only">Trailer de Chicago, o musical</p>
              <button type="button" onClick={() => setPlaying(true)} className="z-10 inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-[#54182b] shadow-xl hover:bg-[#fff3f6]"><Play className="h-4 w-4 fill-current" aria-hidden /> Assistir ao vídeo oficial</button>
            </>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className={secondary} aria-label="Item anterior" onClick={() => go(slide - 1)}><ChevronLeft className="h-4 w-4" /></button>
            {slides.map((label, i) => <button key={label} aria-pressed={slide === i} onClick={() => go(i)} type="button" className={slide === i ? primary : secondary}>{label}</button>)}
            <button className={secondary} aria-label="Próximo item" onClick={() => go(slide + 1)}><ChevronRight className="h-4 w-4" /></button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#65535d]">Fotos oficiais: <a className="underline" href={chicago.mediaKit} target="_blank" rel="noreferrer">abrir galeria da produção</a>. {slide === 0 && <a href={`https://www.youtube.com/watch?v=${chicago.videoId}`} target="_blank" rel="noreferrer" className="underline">Abrir vídeo no YouTube</a>}</p>
        </section>

        <section id="cotacao" className="mt-8 scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-widest text-[#951b3a]">Planeje sua ida</p><h2 className="mt-1 font-serif text-3xl font-semibold">Solicite uma cotação</h2></div>
            <a className={secondary} href="#assentos">Comparar setores</a>
          </div>
          <p className="mt-2 text-sm text-[#58494f]">Informe a data e a quantidade de ingressos. Preços e lugares são confirmados por sessão.</p>
          <form className="mt-5" onSubmit={request} onChange={() => setSummary("")}>
            <fieldset disabled={state === "submitting" || state === "success"} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="min-w-0 text-sm font-semibold">Data desejada<input className={field} name="date" type="date" required /></label>
              <label className="min-w-0 text-sm font-semibold">Ingressos<input className={field} name="tickets" type="number" min={1} max={200} defaultValue={2} required /></label>
              <label className="min-w-0 text-sm font-semibold">Setor de preferência<select className={field} name="sector" defaultValue="Sem preferência"><option>Sem preferência</option><option>Orquestra</option><option>Mezanino dianteiro</option><option>Mezanino traseiro</option></select></label>
              <label className="min-w-0 text-sm font-semibold">Flexibilidade<select className={field} name="flex"><option>Posso considerar datas próximas</option><option>Só nessa data</option></select></label>
            </div>
            <details className="mt-4"><summary className="cursor-pointer text-sm font-medium text-[#752039]">Idades, acessibilidade ou outras preferências</summary><label className="mt-3 block text-sm font-semibold">Observações opcionais<textarea className={field} name="notes" rows={2} maxLength={300} placeholder="Ex.: lugares juntos ou necessidade de assento acessível" /></label></details>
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
          <section aria-labelledby="informacoes" className="rounded-2xl border border-[#eadde2] bg-white p-5"><h2 id="informacoes" className="font-serif text-2xl font-semibold">Antes de reservar</h2><dl className="mt-3 divide-y divide-[#eee5e9]">{chicago.facts.map(({label,value,note},i) => {const Icon=icons[i];return <div key={label} className="flex gap-3 py-3"><Icon aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[#a91e41]" /><div><dt className="text-xs text-[#65535d]">{label}</dt><dd className="font-semibold">{value}</dd><dd className="text-xs text-[#65535d]">{note}</dd></div></div>})}</dl></section>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <section id="assentos" className="scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#951b3a]">Escolha seu setor</p><h2 className="mt-1 font-serif text-3xl font-semibold">Mapa de assentos</h2>
            <p className="mt-2 text-sm text-[#58494f]">Orquestra no nível do palco; mezanino dianteiro e traseiro no piso superior. É uma planta do teatro, não um mapa de disponibilidade.</p>
            <button ref={seatButton} type="button" onClick={() => {setZoom(false);seatDialog.current?.showModal();}} aria-label="Ampliar mapa oficial de assentos" className="mt-4 block w-full overflow-hidden rounded-xl border border-[#eadde2] bg-white text-center focus-visible:outline">
              <img src={chicago.seats} alt="Planta do Ambassador Theatre: palco, orquestra e mezanino" className="h-56 w-full object-contain p-2" loading="lazy" />
              <span className="flex items-center justify-center gap-2 border-t border-[#eadde2] py-3 text-sm font-semibold text-[#752039]"><ZoomIn className="h-4 w-4" aria-hidden /> Ampliar mapa</span>
            </button>
            <p className="mt-2 text-xs text-[#65535d]">Fonte: <a href={chicago.seats} target="_blank" rel="noreferrer" className="underline">Broadway Inbound · abrir original</a></p>
            <dialog ref={seatDialog} aria-labelledby="mapa-dialog" onClose={() => seatButton.current?.focus()} className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl bg-white p-0 text-[#211a20] backdrop:bg-black/65">
              <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-3"><h3 id="mapa-dialog" className="font-semibold">Ambassador Theatre · assentos</h3><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={zoom} className={secondary} onClick={() => setZoom(!zoom)}>{zoom ? "Ajustar à tela" : "Aumentar zoom"}</button><button type="button" aria-label="Fechar mapa" className={secondary} onClick={() => seatDialog.current?.close()}><X className="h-4 w-4" /></button></div></div>
              <div className="max-h-[70vh] overflow-auto bg-white p-4"><img src={chicago.seats} alt="Planta oficial dos assentos do Ambassador Theatre" className={zoom ? "w-[1100px] max-w-none" : "mx-auto h-auto w-full max-w-[800px]"} /></div>
            </dialog>
          </section>
          <section id="localizacao" className="scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#951b3a]">Como chegar</p><h2 className="mt-1 font-serif text-3xl font-semibold">{chicago.venue}</h2><p className="mt-2 text-sm text-[#58494f]">{chicago.address}</p>
            <iframe src={chicago.mapsEmbed} title="Localização do Ambassador Theatre no Google Maps" className="mt-4 h-56 w-full rounded-xl border border-[#eadde2]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            <a href={chicago.maps} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#752039] underline" target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden /> Abrir no Google Maps</a>
          </section>
        </div>

        <section id="perguntas" className="mt-10 scroll-mt-6"><h2 className="font-serif text-3xl font-semibold">Perguntas frequentes</h2><div className="mt-4 divide-y divide-[#eee4e8] rounded-2xl border border-[#eadde2] bg-white px-5">{chicago.faq.map(([q,a]) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold text-[#54182b]">{q}</summary><p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-[#58494f]">{a}</p></details>)}</div></section>
        <footer className="mt-8 text-xs leading-relaxed text-[#65535d]">Informações consultadas em 14/12/2026 no <a href={chicago.supplier} target="_blank" rel="noreferrer" className="underline">Broadway Inbound</a> e na <a href={chicago.venueSource} target="_blank" rel="noreferrer" className="underline">Shubert Organization</a>. Cotação sem compromisso; não emite ingressos nem efetua cobrança.</footer>
      </main>
    </div>
  );
}
