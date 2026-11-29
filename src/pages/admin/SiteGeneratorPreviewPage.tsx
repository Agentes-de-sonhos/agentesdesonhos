import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { SEO } from "@/components/seo/SEO";
import { Button } from "@/components/ui/button";
import { AgencySiteLayout } from "@/components/whitelabel/AgencySiteLayout";
import { CircuitTimeline } from "@/components/whitelabel/CircuitTimeline";
import { loadGeneratorDrafts, GENERATOR_SECTION_LABELS } from "@/lib/siteGenerator";
import { buildGeneratorPreview } from "@/lib/siteGeneratorProfile";
import { registerGeneratorPreview } from "@/lib/siteGeneratorPreviewRegistry";
import NotFound from "@/pages/NotFound";
import europa from "@/assets/whitelabel/destino-europa.jpg";
import { BARDELLI_XCARET_REWRITES, GENERIC_XCARET_SLOTS } from "@/lib/adsBriefingPreview";
import { defaultOnSecondaryColor } from "@/lib/brandTheme";

const Home = lazy(() => import("@/pages/whitelabel/AgencySiteHome"));
const Xcaret = lazy(() => import("@/pages/whitelabel/XcaretLandingPage"));
const Visa = lazy(() => import("@/pages/whitelabel/UsVisaLandingPage"));
const Disney = lazy(() => import("@/pages/whitelabel/DisneyLandingPage"));
const Universal = lazy(() => import("@/pages/whitelabel/UniversalLandingPage"));
const Dmc = lazy(() => import("@/pages/whitelabel/DmcPortugalLandingPage"));
const Resorts = lazy(() => import("@/components/resorts-brasil/BrazilResortsMap").then((m) => ({ default: m.BrazilResortsMap })));
const Snow = lazy(() => import("@/pages/whitelabel/clubMedSnow/ClubMedSnowCollectionPage"));
const ResortPage = lazy(() => import("@/pages/whitelabel/AgencyResortPage"));
const SnowResort = lazy(() => import("@/pages/whitelabel/clubMedSnow/ClubMedSnowResortPage"));
const Cruises = lazy(() => import("@/pages/whitelabel/CruiseSeasonPage"));

export default function SiteGeneratorPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const draft = useMemo(() => user ? loadGeneratorDrafts(localStorage, user.id).find((d) => d.id === id) : null, [user?.id, id]);
  const value = useMemo(() => draft ? buildGeneratorPreview(draft) : null, [draft]);
  const [ready, setReady] = useState(false);
  const [path, setPath] = useState("/");
  const [notice, setNotice] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const host = window.location.hostname;
  const allowed = host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost") || host.startsWith("id-preview--") && host.endsWith(".lovable.app");
  useEffect(() => {
    const timer = window.setTimeout(() => setIntroDone(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);
  useLayoutEffect(() => {
    if (!value || !allowed) return;
    const cleanup = registerGeneratorPreview(value);
    const originalFetch = window.fetch;
    const originalOpen = window.open;
    const backend = import.meta.env.VITE_SUPABASE_URL;
    const flash = () => { setNotice(true); };
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(backend) && !url.startsWith(`${backend}/auth/v1/`)) return Promise.reject(new Error("Prévia isolada: consultas e envios desativados."));
      return originalFetch(input, init);
    };
    window.open = () => { flash(); return null; };
    const submit = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); flash(); };
    const click = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest("a") : null;
      if (!target) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const href = target.getAttribute("href") || "";
      if (href.startsWith("/") && !href.startsWith("//") || href.startsWith("#")) {
        const [next, hash] = href.split("#");
        setPath(next ? next.split("?")[0] : path);
        window.setTimeout(() => { if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: "auto" }); else window.scrollTo(0, 0); }, 250);
      } else flash();
    };
    document.addEventListener("submit", submit, true);
    document.addEventListener("click", click, true);
    const previousFavicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const previousHref = previousFavicon?.getAttribute("href");
    const favicon = previousFavicon || document.createElement("link");
    const icon = value.draft.identity.favicon || value.draft.identity.logo;
    if (icon) { favicon.rel = "icon"; favicon.href = icon; if (!previousFavicon) document.head.appendChild(favicon); }
    setReady(true);
    return () => {
      cleanup(); window.fetch = originalFetch; window.open = originalOpen;
      document.removeEventListener("submit", submit, true); document.removeEventListener("click", click, true);
      if (!previousFavicon) favicon.remove(); else if (previousHref) favicon.setAttribute("href", previousHref);
    };
  }, [value, allowed, path]);

  if (!allowed || !value) return <NotFound />;
  if (!ready) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;
  const d = value.draft;
  const localPage = (title: string, body: string) => <section className="mx-auto max-w-5xl px-5 py-16"><h1 className="text-3xl font-semibold">{title}</h1><p className="mt-7 whitespace-pre-line leading-7 text-muted-foreground">{body}</p></section>;
  let content = <Home info={value.info} noindex />;
  const resort = /^\/resorts-brasil\/([a-z0-9-]+)$/.exec(path)?.[1];
  const snowResort = /^\/club-med-neve\/([a-z0-9-]+)$/.exec(path)?.[1];
  const itinerary = d.itineraries.find((it) => path === `/roteiros/${it.id}`);
  if (path === "/xcaret") content = <Xcaret info={value.info} noindex slots={GENERIC_XCARET_SLOTS} textRewrites={BARDELLI_XCARET_REWRITES.map(([from, to]) => [from, to.replace(/Bardelli Viagens|Equipe Bardelli|Bardelli/g, value.info.agency_name || "a agência")])} />;
  else if (path === "/visto-americano") content = <Visa info={value.info} presentation />;
  else if (path === "/disney" || path === "/universal") {
    const consultant = path === "/disney" ? d.consultants.disney : d.consultants.universal;
    content = <>{(consultant.name || consultant.photo) && <div className="mx-auto flex max-w-6xl items-center gap-5 px-5 py-6">{consultant.photo && <img src={consultant.photo} alt={consultant.name || "Consultor"} className="h-20 w-20 rounded-full object-cover" />}<p className="text-lg font-semibold">{consultant.name ? `Oi, eu sou ${consultant.name}, vou te ajudar.` : "Consultoria para a sua viagem"}</p></div>}{path === "/disney" ? <Disney info={value.info} embedded /> : <Universal info={value.info} noindex embedded />}</>;
  }
  else if (path === "/dmc-portugal") content = <Dmc info={value.info} presentation />;
  else if (path === "/resorts-brasil") content = <div className="mx-auto max-w-6xl px-5 py-12"><Resorts resortHref={(slug) => `/resorts-brasil/${slug}`} /></div>;
  else if (resort) content = <ResortPage info={value.info} slug={resort} />;
  else if (path === "/club-med-neve") content = <Snow info={value.info} />;
  else if (snowResort) content = <SnowResort info={value.info} slugOverride={snowResort} />;
  else if (path === "/cruzeiros/temporada-brasileira-2026-2027") content = <Cruises info={value.info} />;
  else if (/^\/cruzeiros\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path)) content = localPage("Navios e cruzeiros", "Página do navio em preparação para esta prévia.");
  else if (path === "/blog") content = localPage("Blog", "Novos conteúdos serão publicados em breve.");
  else if (path === "/politicasdeprivacidade") content = localPage("Política de privacidade", d.footer.privacy || "Texto aguardando revisão da agência.");
  else if (path === "/termosdeuso") content = localPage("Termos de uso", d.footer.terms || "Texto aguardando revisão da agência.");
  else if (path === "/area-do-cliente") content = localPage("Área do Cliente", "Acesso externo bloqueado nesta prévia administrativa.");
  else if (itinerary) content = <><section className="relative"><img src={itinerary.gallery[0] || europa} alt={itinerary.title || "Roteiro"} className="h-96 w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" /><div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-10 text-background"><p className="text-sm font-medium">ROTEIROS ESPECIAIS</p><h1 className="mt-3 text-4xl font-semibold">{itinerary.title || "Roteiro em preparação"}</h1><p className="mt-3">Valores sob consulta</p></div></section><section className="mx-auto max-w-6xl px-5 py-12"><h2 className="text-3xl font-semibold">Seu roteiro, dia a dia</h2><CircuitTimeline days={itinerary.days.map((day, i) => ({ day: i + 1, weekday: "", title: day.title || "Dia em preparação", description: day.description || "Programação em revisão." }))} /><h2 className="mt-12 text-3xl font-semibold">Inclusões</h2><p className="mt-5 whitespace-pre-line leading-7 text-muted-foreground">{itinerary.inclusions || "Inclusões a confirmar."}</p><div className="mt-8 grid gap-4 sm:grid-cols-3">{itinerary.gallery.map((image, i) => <img key={i} src={image} alt={`${itinerary.title} · foto ${i + 1}`} className="aspect-[4/3] w-full object-cover" />)}</div></section></>;
  else if (path === "/roteiros") content = <section className="mx-auto max-w-6xl px-5 py-16"><h1 className="text-3xl font-semibold">Roteiros especiais</h1><div className="mt-8 grid gap-4 sm:grid-cols-2">{d.itineraries.map((it) => <Button key={it.id} variant="outline" className="h-auto whitespace-normal py-5" onClick={() => setPath(`/roteiros/${it.id}`)}>{it.title || "Roteiro em preparação"}</Button>)}</div></section>;
  else if (path !== "/") content = localPage("Página em preparação", "Esta página ainda não está disponível na prévia.");
  const colorTokens = (style: SiteGeneratorDraftStyle) => `--sg-kicker:${style.kicker};--sg-title:${style.title};--sg-subtitle:${style.subtitle};--sg-description:${style.description};--sg-button:${style.button};`;
  const rules = `.sg-preview{--sg-primary:${d.identity.primary};--sg-secondary:${d.identity.secondary};--sg-heading-font:'${d.identity.headingFont}';--sg-body-font:'${d.identity.bodyFont}';${colorTokens(d.identity.style)}}` + d.sections.map((s) => {
    if (!GENERATOR_SECTION_LABELS[s.key]) return "";
    const surface = s.background === "primary" ? "var(--sg-primary)" : s.background === "secondary" ? "var(--sg-secondary)" : "hsl(var(--card))";
    const onColor = s.background === "primary" || s.background === "secondary" ? defaultOnSecondaryColor(s.background === "primary" ? d.identity.primary : d.identity.secondary) : null;
    const contrast = onColor ? `--sg-title:${onColor};--sg-description:${onColor};--sg-kicker:${onColor};--sg-subtitle:${onColor};` : "";
    return `.sg-preview [data-generator-section="${s.key}"]{--sg-surface:${surface};${s.style ? colorTokens(s.style) : contrast}}` + (s.background === "soft" ? `.sg-preview [data-generator-section="${s.key}"]{--sg-surface:linear-gradient(180deg,hsl(var(--card)),color-mix(in srgb,var(--sg-primary) 1%,hsl(var(--card))));}` : "");
  }).join("");
  return <div className="sg-preview"><SEO noindex exactTitle title={`Prévia — ${value.info.agency_name}`} /><style>{rules}</style>{!introDone && d.identity.intro && d.identity.logo && path === "/" && <div className="pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-card motion-reduce:hidden" aria-hidden="true"><img src={d.identity.logo} alt="" className="h-32 w-48 animate-pulse object-contain" /></div>}<div role="status" className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-foreground px-4 py-2 text-xs text-background"><span>Prévia restrita · conteúdo editorial em revisão{notice ? " · ação externa bloqueada" : ""}</span>{path !== "/" && <Button size="sm" variant="secondary" onClick={() => setPath("/")}><ArrowLeft />Início</Button>}</div><Suspense fallback={<div className="grid min-h-64 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}><AgencySiteLayout info={value.info} navOverride={value.profile.headerNav}>{content}</AgencySiteLayout></Suspense></div>;
}
type SiteGeneratorDraftStyle = { kicker?: string; title?: string; subtitle?: string; description?: string; button?: string };