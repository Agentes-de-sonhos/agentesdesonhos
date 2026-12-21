import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Users, Mountain, CalendarDays, Compass, Menu, X, Mail, Phone, MapPin, Instagram } from "lucide-react";
import { isCompletePresentationHost } from "@/lib/adsBriefingPreview";
import NotFound from "@/pages/NotFound";
import logo from "@/assets/presentation/biatour/logo.png.asset.json";
import africa from "@/assets/presentation/biatour/africa.jpg.asset.json";
import maldivas from "@/assets/presentation/biatour/maldivas.jpg.asset.json";
import islandia from "@/assets/presentation/biatour/islandia.jpg.asset.json";
import tahiti from "@/assets/presentation/biatour/tahiti.jpg.asset.json";
import holi from "@/assets/presentation/biatour/holi.jpg.asset.json";
import migracao from "@/assets/presentation/biatour/migracao.jpg.asset.json";
import cerejeiras from "@/assets/presentation/biatour/cerejeiras.jpg.asset.json";
import heritance from "@/assets/presentation/biatour/heritance.jpg.asset.json";
import kruger from "@/assets/presentation/biatour/kruger.png.asset.json";
import hideaway from "@/assets/presentation/biatour/hideaway.png.asset.json";
import reveillon from "@/assets/presentation/biatour/reveillon.jpg.asset.json";
import "./BiatourHomePreview.css";

const slides = [
  { title: "África do Sul", cta: "Surpreenda-se", image: africa.url },
  { title: "Ilhas Maldivas", cta: "Encante-se", image: maldivas.url },
  { title: "Islândia", cta: "Explore", image: islandia.url },
  { title: "Tahiti", cta: "Inspire-se", image: tahiti.url },
];
const experiences = [
  { title: "HOLI FESTIVAL", image: holi.url, text: "Cores que tomam as ruas, encontros e celebrações que anunciam a primavera. Na Índia, o Holi convida a conhecer uma tradição cheia de significado e a olhar o mundo de um jeito diferente. Uma experiência para quem quer ir além dos lugares e se aproximar das histórias, dos costumes e das pessoas que tornam uma viagem inesquecível." },
  { title: "GRANDE MIGRAÇÃO", image: migracao.url, text: "Nas paisagens da África, a natureza revela um dos seus grandes espetáculos. Gnus e zebras percorrem as savanas em busca de água e alimento, criando cenas que emocionam. Uma inspiração para descobrir a Tanzânia e o Quênia com planejamento cuidadoso, respeitando o ritmo da natureza e o perfil de cada viajante." },
  { title: "FLORAÇÃO DAS CEREJEIRAS", image: cerejeiras.url, text: "No Japão, a chegada das flores de cerejeira transforma paisagens e convida a contemplar a beleza dos pequenos momentos. Jardins, ruas e parques ganham novos tons, enquanto a tradição do hanami reúne pessoas sob as árvores. Uma inspiração para combinar cultura, descobertas e experiências em uma viagem com a sua identidade." },
];
const occasions = [
  { title: "Lua de Mel", Icon: Heart, text: "Destinos e experiências para celebrar o começo de uma nova história a dois." },
  { title: "Família", Icon: Users, text: "Viagens pensadas para reunir gerações e criar lembranças que ficam." },
  { title: "Aventura", Icon: Mountain, text: "Para explorar, descobrir e se conectar com a natureza e novas culturas." },
  { title: "Regulares", Icon: CalendarDays, text: "Inspirações para quem prefere a comodidade de uma viagem organizada." },
  { title: "Sob Medida", Icon: Compass, text: "Cada detalhe escolhido para uma viagem verdadeiramente sua." },
];
const tours = [
  { title: "Maldivas · Heritance Aarah", region: "Raa Atoll", image: heritance.url, text: "Dias de descanso entre águas cristalinas e paisagens do Índico." },
  { title: "Segredos da África do Sul", region: "Cape Town e região do Kruger", image: kruger.url, text: "Paisagens, vida selvagem e descobertas em uma viagem singular." },
  { title: "Maldivas · Hideaway Beach Resort & Spa", region: "Haa Alifu Atoll", image: hideaway.url, text: "Uma inspiração para relaxar e viver momentos especiais a dois." },
  { title: "Celebre nas Ilhas Maldivas", region: "Raa Atoll", image: reveillon.url, text: "Um cenário especial para celebrar e compartilhar novas memórias." },
];
const navigation = [["Home", "inicio"], ["Destinos", "destinos"], ["Oportunidades", "roteiros"], ["Sobre nós", "sobre"], ["Experiências", "experiencias"], ["Fale conosco", "contato"]];

/** Static, exact-path presentation. No tenant providers, backend calls or real submissions. */
export default function BiatourHomePreview() {
  const [slide, setSlide] = useState(0);
  const [experience, setExperience] = useState(0);
  const [tour, setTour] = useState(0);
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const allowed = isCompletePresentationHost(window.location.hostname);
  useEffect(() => {
    if (!allowed) return;
    const title = document.title;
    document.title = "Biatour Viagens — Apresentação da homepage";
    const previous = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const oldIcon = previous?.getAttribute("href");
    const icon = previous ?? document.createElement("link");
    icon.rel = "icon"; icon.href = logo.url;
    if (!previous) document.head.appendChild(icon);
    const robots = document.createElement("meta"); robots.name = "robots"; robots.content = "noindex,nofollow"; document.head.appendChild(robots);
    return () => { document.title = title; robots.remove(); if (!previous) icon.remove(); else if (oldIcon !== null) icon.setAttribute("href", oldIcon!); else icon.removeAttribute("href"); };
  }, [allowed]);
  if (!allowed) return <NotFound />;
  const item = experiences[experience];
  const go = (id: string) => { setMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  const previewAction = () => setNotice("Apresentação visual: os pedidos e cadastros ainda não estão ativados.");
  return <div className="bia-home" data-testid="biatour-home">
    <div className="bia-preview">Prévia Biatour · somente página inicial · sem envio de solicitações</div>
    <section className="bia-hero" id="inicio" aria-label="Destinos em destaque">
      {slides.map((s, i) => <img key={s.title} src={s.image} alt={s.title} className={`bia-hero-photo ${i === slide ? "is-active" : ""}`} aria-hidden={i !== slide} />)}
      <header className="bia-header">
        <div className="bia-topline"><span>Viagens sob medida · desde 2006</span><span><Phone size={13} /> (11) 99939-6693 <Instagram size={15} /></span></div>
        <div className="bia-navigation"><button type="button" className="bia-logo" onClick={() => go("inicio")} aria-label="Biatour — início"><img src={logo.url} alt="Biatour Viagens" /></button>
          <nav aria-label="Menu principal" className={menu ? "is-open" : ""}>{navigation.map(([name, id]) => <button type="button" key={id} onClick={() => go(id)}>{name}</button>)}</nav>
          <button className="bia-menu" type="button" onClick={() => setMenu(!menu)} aria-label={menu ? "Fechar menu" : "Abrir menu"} aria-expanded={menu}>{menu ? <X /> : <Menu />}</button>
        </div>
      </header>
      <div className="bia-hero-caption" aria-live="polite"><h1>{slides[slide].title}</h1><button className="bia-outline" type="button" onClick={() => go("roteiros")}>{slides[slide].cta}</button></div>
      <button className="bia-arrow bia-left" aria-label="Destino anterior" type="button" onClick={() => setSlide((slide + 3) % 4)}><ChevronLeft /></button>
      <button className="bia-arrow bia-right" aria-label="Próximo destino" type="button" onClick={() => setSlide((slide + 1) % 4)}><ChevronRight /></button>
      <div className="bia-dots">{slides.map((s, i) => <button key={s.title} type="button" onClick={() => setSlide(i)} aria-label={`Mostrar ${s.title}`} aria-pressed={i === slide} />)}</div>
    </section>
    <main>
      <section id="experiencias" className="bia-experiences" aria-label="Experiências Singulares">
        <article><p className="bia-kicker">Experiências Singulares</p><h2>{item.title}</h2><p>{item.text}</p><button type="button" className="bia-outline" onClick={() => go("contato")}>Saiba mais</button>
          <div className="bia-controls"><button type="button" aria-label="Experiência anterior" onClick={() => setExperience((experience + 2) % 3)}><ChevronLeft /></button><span>{experience + 1} / 3</span><button type="button" aria-label="Próxima experiência" onClick={() => setExperience((experience + 1) % 3)}><ChevronRight /></button></div>
        </article><img src={item.image} alt={item.title} loading="lazy" />
      </section>
      <section id="destinos" className="bia-occasions bia-container"><h2>Diferentes Ocasiões</h2><p className="bia-subtitle">Nos destinos mais incríveis, experiências singulares para cada ocasião</p><div className="bia-occasion-grid">{occasions.map(({ title, Icon, text }) => <button key={title} type="button" onClick={() => go("roteiros")}><Icon strokeWidth={1} /><h3>{title}</h3><p>{text}</p></button>)}</div></section>
      <section id="roteiros" className="bia-tours"><div className="bia-container"><p className="bia-kicker">Inspirações</p><h2>Roteiros em destaque</h2><p className="bia-subtitle">Seleção ilustrativa para a apresentação · condições e disponibilidade sob consulta</p><div className="bia-tour-grid">{[0, 1, 2].map((offset) => { const t = tours[(tour + offset) % tours.length]; return <article key={t.title}><img src={t.image} alt={t.title} loading="lazy" /><div className="bia-tour-copy"><h3>{t.title}</h3><p><strong>Regiões:</strong> {t.region}</p><p>{t.text}</p><div className="bia-tour-icons"><Heart size={22} strokeWidth={1} /><Users size={22} strokeWidth={1} /><Compass size={22} strokeWidth={1} /></div></div><div className="bia-tour-bottom"><span>Viagem sob medida</span><button type="button" onClick={() => go("contato")}>SAIBA MAIS</button></div></article>; })}</div><div className="bia-controls"><button type="button" aria-label="Roteiro anterior" onClick={() => setTour((tour + 3) % 4)}><ChevronLeft /></button><button type="button" aria-label="Próximo roteiro" onClick={() => setTour((tour + 1) % 4)}><ChevronRight /></button></div></div></section>
      <section id="sobre" className="bia-about bia-container"><div><p className="bia-kicker">Sobre a Biatour</p><h2>A sua viagem começa com um atendimento próximo</h2></div><div><p>À frente da Biatour, Bia Bianco iniciou sua trajetória no turismo em 1989. Em 2006, fundou oficialmente a agência, mantendo a atenção individual e o planejamento personalizado como parte essencial do seu trabalho.</p><p>Da primeira conversa ao retorno, a proposta é entender cada viajante e cuidar das escolhas que fazem a diferença: destinos, hotéis, serviços e experiências alinhados ao que você deseja viver.</p></div></section>
    </main>
    <footer id="contato" className="bia-footer"><div className="bia-container bia-footer-grid"><div><img className="bia-footer-logo" src={logo.url} alt="Logotipo Biatour Viagens" /><p>Roteiros personalizados, construídos para cada cliente.</p></div><div><h3>Fale Conosco</h3><p><Mail size={17} /> biatour.bia@gmail.com</p><p><Phone size={17} /> (11) 99939-6693</p><p><MapPin size={17} /> Santana de Parnaíba · SP</p><p><Instagram size={17} /> @biatourviagens</p><button className="bia-outline" type="button" onClick={previewAction}>Falar com a Biatour</button></div><div><h3>Biatour Newsletter</h3><p>Inspirações para sua próxima viagem.</p><form onSubmit={(e) => { e.preventDefault(); previewAction(); }}><label htmlFor="bia-name">Nome</label><input id="bia-name" placeholder="Informe seu nome" /><label htmlFor="bia-email">E-mail</label><input id="bia-email" type="email" placeholder="Insira seu e-mail" /><button type="submit">Quero receber novidades</button></form><small>Formulário ilustrativo, sem cadastro.</small></div></div><div className="bia-legal">Biatour Viagens e Turismo Ltda · CNPJ 08.178.997/0001-86<br />2026 © Biatour · Todos os direitos reservados</div><p className="bia-media-note">Apresentação visual inspirada em Viagens & Cia. Fotografias da referência apenas para revisão; licença de uso a confirmar antes de publicação.</p></footer>
    {notice && <div role="status" className="bia-notice">{notice}<button type="button" aria-label="Fechar aviso" onClick={() => setNotice("")}><X size={18} /></button></div>}
  </div>;
}
