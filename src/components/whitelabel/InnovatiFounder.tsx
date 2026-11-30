import { Link } from "react-router-dom";
import { ArrowRight, Check, Compass, Target } from "lucide-react";
import { SEO } from "@/components/seo/SEO";
import { Button } from "@/components/ui/button";
import { agencyContextHref, agencySiteHref } from "@/lib/agencyContextLink";
import type { AgencySiteProfile } from "@/lib/agencySiteProfile";
import { siteContainer } from "@/lib/agencySiteTheme";

type Story = NonNullable<NonNullable<AgencySiteProfile["about"]>["fullStory"]>;
export const INNOVATI_STORY_PATH = "/sobre";

const BODY = "text-[15px] leading-relaxed text-muted-foreground md:text-base";

function FounderPortrait({ portrait }: { portrait: Story["portrait"] }) {
  return (
    <figure className="aspect-square w-full max-w-md justify-self-center overflow-hidden rounded-2xl bg-muted">
      <img src={portrait.src} alt={portrait.alt} width={760} height={760} loading="lazy"
        className="block h-full w-full rotate-90 object-contain object-center" />
    </figure>
  );
}

export function InnovatiFounderPreview({ container, story }: { container: string; story: Story }) {
  return (
    <section id="sobre" aria-labelledby="innovati-founder-title" className="scroll-mt-28 bg-white">
      <div className={`${container} grid items-center gap-8 py-14 md:grid-cols-[1.05fr_0.95fr] md:gap-x-16 md:py-20`}>
        <div className="min-w-0">
          <p className="wl-kicker text-[11px] font-bold uppercase tracking-[0.18em] text-[#254F87]">Quem cuida da sua viagem</p>
          <h2 id="innovati-founder-title" className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">
            Jussara, fundadora da Innovati Travel
          </h2>
          <div className="mt-6 inline-flex items-baseline gap-3 border-y border-[#254F87]/30 py-3 pr-6">
            <span className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">Desde</span>
            <span className="text-4xl font-extrabold leading-none tracking-tight text-[#254F87] md:text-5xl">2018</span>
          </div>
          <div className={`mt-6 space-y-4 ${BODY}`}>
            <p>Pode me chamar de Ju! Quando criança, eu passava horas estudando mapas e imaginando como seria conhecer aqueles lugares. Na adolescência, a agência de viagens da minha tia me mostrou de perto como era organizar uma viagem.</p>
            <p>Depois de mais de 25 anos trabalhando com tecnologia, decidi abrir minha própria agência de viagens em 2018. Hoje, na Innovati Travel, atendo viajantes de todo o Brasil e cuido de cada detalhe do planejamento, mesmo à distância.</p>
          </div>
          <Button asChild size="lg" className="mt-6 bg-[#254F87] text-white hover:bg-[#1C416F] hover:text-white">
            <Link to={agencyContextHref(INNOVATI_STORY_PATH)}>Conheça minha história <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
          </Button>
        </div>
        <FounderPortrait portrait={story.portrait} />
      </div>
    </section>
  );
}

export function InnovatiFounderStory({ story }: { story: Story }) {
  const headings = "text-xl font-semibold text-[#254F87]";
  return (
    <section className="wl-innovati-story bg-white" aria-labelledby="innovati-story-title">
      <SEO title="Quem somos | Innovati Travel" description="Conheça a história de Jussara, fundadora da Innovati Travel, e os valores que guiam a agência." />
      <div className={`${siteContainer(true)} py-14 md:py-20`}>
        <a href={agencySiteHref("/#sobre")} className="text-sm font-semibold text-[#254F87] underline-offset-4 hover:underline">Voltar à página inicial</a>
        <div className="mt-8 grid items-start gap-8 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-14">
          <div className="min-w-0">
            <p className="wl-kicker text-[11px] font-bold uppercase tracking-[0.18em] text-[#254F87]">Quem somos</p>
            <h1 id="innovati-story-title" className="mt-3 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">{story.title}</h1>
            <div data-agency-full-story className={`mt-6 max-w-[68ch] space-y-5 text-left ${BODY}`}>
              {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </div>
          <FounderPortrait portrait={story.portrait} />
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-6">
          <article className="rounded-2xl border border-[#F1DDCB] bg-[#FFF7EF] p-6 md:p-8">
            <h2 className={headings}>Valores</h2>
            <ul className={`mt-5 space-y-3 ${BODY}`}>
              {story.values.map((value) => (
                <li key={value} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#F88C0D]/20 text-[#254F87]">
                    <Check size={14} aria-hidden="true" />
                  </span>
                  <span>{value}</span>
                </li>
              ))}
            </ul>
          </article>
          <div className="grid gap-4 md:gap-6">
            <article className="rounded-2xl border border-border p-6">
              <h2 className={`flex items-center gap-2.5 ${headings}`}>
                <Target size={20} className="text-[#F88C0D]" aria-hidden="true" /> Missão
              </h2>
              <p className={`mt-3 ${BODY}`}>{story.mission}</p>
            </article>
            <article className="rounded-2xl border border-border p-6">
              <h2 className={`flex items-center gap-2.5 ${headings}`}>
                <Compass size={20} className="text-[#F88C0D]" aria-hidden="true" /> Visão
              </h2>
              <p className={`mt-3 ${BODY}`}>{story.vision}</p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
