import { Check, MapPin, MessageCircle, CalendarDays, Users, Route, Headphones } from "lucide-react";
import { SEO } from "@/components/seo/SEO";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import content from "@/lib/bagagem/guiamento-remoto-disney.json";
import { bagagemGuidingContactHref } from "@/lib/bagagem/guidingContact";
import { siteContainer } from "@/lib/agencySiteTheme";
import { AGENCY_SECTION_EYEBROW_CLASS, AGENCY_SECTION_TITLE_CLASS } from "@/lib/agencySiteTypography";
import "./bagagem-disney-guiding.css";

const page = content.pagina;
const container = siteContainer(true);
const body = "text-base leading-7 text-muted-foreground";
const stepIcons = [Users, Route, Headphones];

function Heading({ eyebrow, title, id }: { eyebrow: string; title: string; id?: string }) {
  return <div className="mb-7"><p className={AGENCY_SECTION_EYEBROW_CLASS}>{eyebrow}</p><h2 id={id} className={AGENCY_SECTION_TITLE_CLASS}>{title}</h2></div>;
}

function Contact({ children }: { children: string }) {
  // Use the site's approved channel, never another tenant's loaded profile.
  const href = bagagemGuidingContactHref();
  if (!href) return null;
  return <Button asChild className="guiding-action max-w-full gap-2 px-5 py-3"><a href={href} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" /><span>{children}</span></a></Button>;
}

export default function BagagemDisneyGuidingPage({ preview = false }: { preview?: boolean }) {
  return <article className="bagagem-guiding bg-background text-foreground">
    <SEO title={`${page.titulo} | Bagagem na Mão`} description={page.apresentacao} noindex={preview} />
    <header className="guiding-hero relative isolate flex min-h-[440px] items-end overflow-hidden md:min-h-[480px]">
      <img src="/bagagem-na-mao/guiamento-disney/capa.webp" alt="Estátua de Walt Disney e Mickey diante do Castelo da Cinderela" width={1021} height={680} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className={`${container} relative z-10 py-10 md:py-14`}>
        <p className="mb-4 text-xs font-semibold uppercase">Bagagem na Mão · Parques Disney</p>
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight md:text-5xl">{page.titulo}</h1>
        <div className="mt-7"><Contact>{page.acao}</Contact></div>
      </div>
    </header>

    <section className="bg-background"><div className={`${container} py-12 md:py-16`}>
      <Heading eyebrow="GUIAMENTO REMOTO" title="Disney no ritmo da sua família" />
      <p className={`${body} max-w-4xl`}>{page.apresentacao}</p>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{page.parques.map(park => <li key={park} className="flex items-center gap-3 border-b border-border pb-4 text-sm font-semibold"><MapPin className="guiding-icon h-5 w-5 shrink-0" aria-hidden="true" />{park}</li>)}</ul>
    </div></section>

    <section className="guiding-tint"><div className={`${container} py-12 md:py-16`}>
      <Heading eyebrow="COMO FUNCIONA" title={page.como_funciona.titulo} />
      <div className="grid gap-5 lg:grid-cols-3">{page.como_funciona.etapas.map((step, index) => {
        const Icon = stepIcons[index] ?? Users;
        return <article key={step.titulo} className="rounded-lg border border-border bg-card p-6 transition-transform motion-safe:hover:-translate-y-1"><div className="mb-5 flex items-center justify-between"><Icon className="guiding-icon h-7 w-7" aria-hidden="true" /><span className="text-sm font-semibold text-muted-foreground">0{index + 1}</span></div><h3 className="mb-3 text-lg font-semibold">{step.titulo}</h3><p className={body}>{step.texto}</p></article>;
      })}</div>
    </div></section>

    <section className="bg-background"><div className={`${container} py-12 md:py-16`}>
      <Heading eyebrow="O QUE VOCÊ RECEBE" title={page.inclusoes.titulo} />
      <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">{page.inclusoes.itens.map(item => <li key={item} className="flex items-start gap-3 border-b border-border pb-5"><Check className="guiding-icon mt-1 h-5 w-5 shrink-0" aria-hidden="true" /><p className={body}>{item}</p></li>)}</ul>
      <p className={`${body} mt-7`}>{page.inclusoes.custos_separados}</p>
    </div></section>

    <section className="guiding-tint"><div className={`${container} grid gap-8 py-12 md:grid-cols-2 md:py-16`}>
      <div><Heading eyebrow="DURANTE O PASSEIO" title={page.exemplo.titulo} /><p className={body}>{page.exemplo.identificacao}</p></div>
      <div className="space-y-5">{page.exemplo.mensagens.map(message => <blockquote key={message.de} className="border-l-2 border-primary pl-5"><p className="mb-2 text-sm font-semibold">{message.de}</p><p className={body}>{message.texto}</p></blockquote>)}</div>
    </div></section>

    <section id="investimento" aria-labelledby="guiding-investment-title" className="scroll-mt-28 bg-background">
      <div className={`${container} py-12 md:py-16`}>
        <p className={AGENCY_SECTION_EYEBROW_CLASS}>PLANEJE SEU DIA DE PARQUE</p>
        <div className="flex items-start gap-3">
          <CalendarDays className="guiding-icon mt-1.5 h-6 w-6 shrink-0 md:h-7 md:w-7" aria-hidden="true" />
          <h2 id="guiding-investment-title" className={AGENCY_SECTION_TITLE_CLASS}>{page.investimento.titulo}</h2>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-10">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Como funciona a reserva</h3>
            <p className={body}>{page.investimento.reserva}</p>
            <p className={body}>{page.investimento.pagamento}</p>
            <p className={body}>{page.investimento.condicoes}</p>
          </div>
          <div className="space-y-3 border-t border-border pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <h3 className="text-lg font-semibold">Como o grupo é definido</h3>
            <p className={body}>{page.investimento.criterio_do_grupo}</p>
            <p className={body}>{page.investimento.adicionais}</p>
          </div>
        </div>

        <div className="mt-7 rounded-xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
          <p className="text-sm font-semibold">Valor do guiamento</p>
          <p className="mt-2 text-xl font-semibold leading-snug md:text-2xl">{page.investimento.preco_principal}</p>
          <p className={`${body} mt-3`}>{page.convite}</p>
          <div className="mt-4"><Contact>{page.acao}</Contact></div>
        </div>
      </div>
    </section>

    <section className="guiding-tint"><div className={`${container} grid gap-8 py-12 md:grid-cols-[.8fr_1.2fr] md:py-16`}>
      <Heading eyebrow="PERGUNTAS FREQUENTES" title={page.duvidas.titulo} />
      <Accordion type="single" collapsible>{page.duvidas.perguntas.map((faq, index) => <AccordionItem key={faq.pergunta} value={`guiding-faq-${index}`}><AccordionTrigger className="gap-4 text-left text-base font-semibold">{faq.pergunta}</AccordionTrigger><AccordionContent className={body}>{faq.resposta}</AccordionContent></AccordionItem>)}</Accordion>
    </div></section>

    <section aria-labelledby="guiding-marcia-title" className="relative isolate overflow-hidden bg-white">
      <div className={`${container} relative z-10 py-10 md:py-14 lg:py-16`}>
        <div className="max-w-xl md:w-[49%]">
          <Heading id="guiding-marcia-title" eyebrow="FALE COM A MÁRCIA" title={page.encerramento.titulo} />
          <p className={body}>{page.encerramento.texto}</p>
          <p className="mt-5 font-semibold">{page.encerramento.assinatura}</p>
          <div className="mt-7"><Contact>{page.encerramento.acao}</Contact></div>
        </div>
      </div>
      <div className="pointer-events-none relative aspect-[3/2] md:absolute md:inset-y-0 md:right-0 md:w-[54%] md:aspect-auto">
        <img src="/bagagem-na-mao/guiamento-disney/marcia-no-magic-kingdom.webp" alt="Ilustração da mascote da Márcia na Main Street, em frente ao Castelo da Cinderela" width={1420} height={947} loading="lazy" decoding="async" className="h-full w-full object-cover object-[65%_38%]" />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-white via-transparent to-transparent md:bg-gradient-to-r md:from-white md:via-white/0" />
      </div>
    </section>
  </article>;
}
