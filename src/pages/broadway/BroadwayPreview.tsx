import { useRef, useState, type FormEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Play, Ticket, Users, X, ZoomIn } from "lucide-react";
import { shows, type BroadwayShow } from "./shows";

const root = "/preview/broadway";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#a91e41] px-5 py-3 text-sm font-semibold text-white hover:bg-[#831531] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d6cbd0] bg-white px-4 py-2 text-sm font-semibold text-[#551b2c] hover:bg-[#faf2f5] focus-visible:outline focus-visible:outline-2";
const field = "mt-2 min-h-11 w-full min-w-0 rounded-xl border border-[#d6cbd0] bg-white px-3 py-2 font-normal text-[#201920]";
const icons = [Clock3, Users, CalendarDays, Ticket];

export default function BroadwayPreview() {
  const { pathname } = window.location;
  const slug = pathname.replace(/^\/preview\/broadway\/?/, "").replace(/\/$/, "");
  const show = shows.find(item => item.slug === slug);
  if (!show) return (
    <main className="min-h-screen bg-[#fbf9f8] px-5 py-12 text-[#211a20]">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#951b3a]">Prévia privada</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">Broadway em Nova York</h1>
        <p className="mt-3 text-[#58494f]">{slug ? "Este espetáculo não está disponível nesta prévia." : "Escolha um espetáculo para revisar."}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {shows.map(item => <li key={item.slug}><a href={root + "/" + item.slug} className="block rounded-xl border border-[#eadde2] bg-white px-5 py-4 hover:border-[#a91e41]"><strong>{item.title}</strong><span className="mt-1 block text-sm text-[#58494f]">{item.venue}</span></a></li>)}
        </ul>
      </div>
    </main>
  );
  return <ShowPage key={show.slug} show={show} />;
}

function ShowPage({ show }: { show: BroadwayShow }) {
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [summary, setSummary] = useState("");
  const [zoom, setZoom] = useState(false);
  const seatDialog = useRef<HTMLDialogElement>(null);
  const seatButton = useRef<HTMLButtonElement>(null);
  const slides = [show.videoEmbed ? "Vídeo oficial" : "Galeria", ...show.gallery.map(p => p.label)];
  const photo = slide ? show.gallery[slide - 1] : undefined;
  function go(i: number) {
    setPlaying(false);
    setSlide((i + slides.length) % slides.length);
  }
  function simulate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const date = String(values.get("date") ?? "").split("-").reverse().join("/");
    setSummary(`${values.get("tickets")} ingresso(s) · ${date} · ${values.get("sector")}`);
  }

  return (
    <div className="min-h-screen bg-[#fbf9f8] text-[#211a20]">
      <header className="border-b border-[#ece2e6] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <a href={root} className="flex items-center gap-2 font-semibold hover:underline"><Ticket aria-hidden className="h-5 w-5 text-[#a91e41]" /> Espetáculos da Broadway</a>
          <span className="rounded-full bg-[#f5e8ec] px-3 py-1 text-xs font-semibold text-[#721a35]">Prévia para aprovação</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 md:pt-12">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#951b3a]">{show.genre ?? "Musical"} · Broadway</p>
        <h1 className="mt-2 font-serif break-words text-4xl font-semibold leading-none tracking-tight sm:text-7xl">{show.title}</h1>
        <a href="#localizacao" className="mt-3 inline-flex items-start gap-2 text-sm text-[#58494f] hover:underline"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {show.venue} · {show.address}</a>
        <nav aria-label="Nesta página" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-[#752039]">
          <a className="hover:underline" href="#cotacao">Cotação</a><a className="hover:underline" href="#assentos">Mapa de assentos</a><a className="hover:underline" href="#perguntas">Perguntas frequentes</a>
        </nav>

        <section aria-label="Galeria do musical" className="mt-6">
          <div className="relative grid aspect-video max-h-[480px] w-full place-items-center overflow-hidden rounded-2xl bg-[#160e13]">
            {photo ? <img src={photo.file} alt={photo.alt} className="absolute inset-0 h-full w-full object-contain" /> : playing ? (
              <iframe className="absolute inset-0 h-full w-full" src={show.videoEmbed} title={`Vídeo oficial: ${show.title}`} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : <>
              {!show.gallery[0] && <div className="absolute inset-0 grid place-content-center bg-gradient-to-br from-[#361824] via-[#160e13] to-[#160e13] opacity-80"><span className="-translate-y-12 px-4 text-center font-serif text-3xl text-[#f6e7ed]">{show.title}</span></div>}{show.gallery[0] && <img src={show.gallery[0].file} alt="" className="absolute inset-0 h-full w-full object-contain" />}
              {show.videoEmbed && <button type="button" onClick={() => setPlaying(true)} className="z-10 inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-[#54182b] shadow-xl hover:bg-[#fff3f6]"><Play className="h-4 w-4 fill-current" aria-hidden /> Assistir ao vídeo oficial</button>}
            </>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className={secondary} aria-label="Item anterior" onClick={() => go(slide - 1)}><ChevronLeft className="h-4 w-4" /></button>
            {slides.map((label, i) => <button key={label} aria-pressed={slide === i} onClick={() => go(i)} type="button" className={slide === i ? primary : secondary}>{label}</button>)}
            <button className={secondary} aria-label="Próximo item" onClick={() => go(slide + 1)}><ChevronRight className="h-4 w-4" /></button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#65535d]">{show.gallery.length > 0 && <>Imagens: {photo?.credit ?? show.gallery[0]?.credit ?? "produção de " + show.title} · </>}<a className="underline" href={show.mediaKit} target="_blank" rel="noreferrer">Acervo promocional oficial</a>. {slide === 0 && show.videoUrl && <a href={show.videoUrl} target="_blank" rel="noreferrer" className="underline">Abrir vídeo no YouTube</a>}</p>
        </section>

        <section id="cotacao" className="mt-8 scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-widest text-[#951b3a]">Planeje sua ida</p><h2 className="mt-1 font-serif text-3xl font-semibold">Solicite uma cotação</h2></div>
            <a className={secondary} href="#assentos">Comparar setores</a>
          </div>
          <p className="mt-2 text-sm text-[#58494f]">Informe a data e a quantidade de ingressos. Preços e lugares são confirmados por sessão.</p>
          <form className="mt-5" onSubmit={simulate} onChange={() => setSummary("")}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="min-w-0 text-sm font-semibold">Data desejada<input className={field} name="date" type="date" required /></label>
              <label className="min-w-0 text-sm font-semibold">Ingressos<input className={field} name="tickets" type="number" min={1} max={200} defaultValue={2} required /></label>
              <label className="min-w-0 text-sm font-semibold">Setor de preferência<select className={field} name="sector" defaultValue="Sem preferência"><option>Sem preferência</option>{show.sectors.map(sector => <option key={sector}>{sector}</option>)}</select></label>
              <label className="min-w-0 text-sm font-semibold">Flexibilidade<select className={field} name="flex"><option>Posso considerar datas próximas</option><option>Só nessa data</option></select></label>
            </div>
            <details className="mt-4"><summary className="cursor-pointer text-sm font-medium text-[#752039]">Idades, acessibilidade ou outras preferências</summary><label className="mt-3 block text-sm font-semibold">Observações opcionais<textarea className={field} name="notes" rows={2} maxLength={300} placeholder="Ex.: lugares juntos ou necessidade de assento acessível" /></label></details>
            <div className="mt-5 flex flex-wrap items-center gap-4"><button className={primary} type="submit"><Ticket className="h-4 w-4" aria-hidden /> Simular solicitação</button><p className="text-xs text-[#65535d]">Demonstração: nenhum pedido será enviado.</p></div>
            {summary && <p role="status" className="mt-4 rounded-xl bg-[#f8eef2] px-4 py-3 text-sm"><strong>Simulação concluída.</strong> {summary}. Nada foi enviado.</p>}
          </form>
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="porque"><h2 id="porque" className="font-serif text-3xl font-semibold">Por que escolher {show.title}?</h2><div className="mt-4 space-y-4 leading-relaxed text-[#58494f]">{show.paragraphs.map(p => <p key={p}>{p}</p>)}</div></section>
          <section aria-labelledby="informacoes" className="rounded-2xl border border-[#eadde2] bg-white p-5"><h2 id="informacoes" className="font-serif text-2xl font-semibold">Antes de reservar</h2><dl className="mt-3 divide-y divide-[#eee5e9]">{show.facts.map(({label,value,note},i) => {const Icon=icons[i];return <div key={label} className="flex gap-3 py-3"><Icon aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[#a91e41]" /><div><dt className="text-xs text-[#65535d]">{label}</dt><dd className="font-semibold">{value}</dd><dd className="text-xs text-[#65535d]">{note}</dd></div></div>})}</dl></section>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <section id="assentos" className="scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#951b3a]">Escolha seu setor</p><h2 className="mt-1 font-serif text-3xl font-semibold">Mapa de assentos</h2>
            <p className="mt-2 text-sm text-[#58494f]">{show.seatNote} É uma planta do teatro, não um mapa de disponibilidade.</p>
            <button ref={seatButton} type="button" onClick={() => {setZoom(false);seatDialog.current?.showModal();}} aria-label="Ampliar mapa oficial de assentos" className="mt-4 block w-full overflow-hidden rounded-xl border border-[#eadde2] bg-white text-center focus-visible:outline">
              <img src={show.seats} alt={`Planta de assentos: ${show.venue}`} className="h-56 w-full object-contain p-2" loading="lazy" />
              <span className="flex items-center justify-center gap-2 border-t border-[#eadde2] py-3 text-sm font-semibold text-[#752039]"><ZoomIn className="h-4 w-4" aria-hidden /> Ampliar mapa</span>
            </button>
            <p className="mt-2 text-xs text-[#65535d]">Fonte: <a href={show.seats} target="_blank" rel="noreferrer" className="underline">Broadway Inbound · abrir original</a></p>
            <dialog ref={seatDialog} aria-labelledby="mapa-dialog" onClose={() => seatButton.current?.focus()} className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl bg-white p-0 text-[#211a20] backdrop:bg-black/65">
              <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-3"><h3 id="mapa-dialog" className="font-semibold">Ambassador Theatre · assentos</h3><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={zoom} className={secondary} onClick={() => setZoom(!zoom)}>{zoom ? "Ajustar à tela" : "Aumentar zoom"}</button><button type="button" aria-label="Fechar mapa" className={secondary} onClick={() => seatDialog.current?.close()}><X className="h-4 w-4" /></button></div></div>
              <div className="max-h-[70vh] overflow-auto bg-white p-4"><img src={show.seats} alt={`Planta oficial dos assentos: ${show.venue}`} className={zoom ? "w-[1100px] max-w-none" : "mx-auto h-auto w-full max-w-[800px]"} /></div>
            </dialog>
          </section>
          <section id="localizacao" className="scroll-mt-6 rounded-2xl border border-[#eadde2] bg-white p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#951b3a]">Como chegar</p><h2 className="mt-1 font-serif text-3xl font-semibold">{show.venue}</h2><p className="mt-2 text-sm text-[#58494f]">{show.address}</p>
            <iframe src={show.mapsEmbed} title={`Localização no Google Maps: ${show.venue}`} className="mt-4 h-56 w-full rounded-xl border border-[#eadde2]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            <a href={show.maps} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#752039] underline" target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden /> Abrir no Google Maps</a>
          </section>
        </div>

        <section id="perguntas" className="mt-10 scroll-mt-6"><h2 className="font-serif text-3xl font-semibold">Perguntas frequentes</h2><div className="mt-4 divide-y divide-[#eee4e8] rounded-2xl border border-[#eadde2] bg-white px-5">{show.faq.map(([q,a]) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold text-[#54182b]">{q}</summary><p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-[#58494f]">{a}</p></details>)}</div></section>
        <footer className="mt-8 text-xs leading-relaxed text-[#65535d]">Informações consultadas em 14/12/2026 no <a href={show.supplier} target="_blank" rel="noreferrer" className="underline">Broadway Inbound</a> e em <a href={show.venueSource} target="_blank" rel="noreferrer" className="underline">{show.venueSourceLabel}</a>. Prévia sem conexão com vendas, reservas ou CRM.</footer>
      </main>
    </div>
  );
}
