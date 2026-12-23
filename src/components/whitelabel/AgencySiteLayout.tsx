import { usesSiteStandard } from "@/lib/siteStandard";
import { CAR_RENTAL_PATH, CRUISES_PATH, TRAVEL_INSURANCE_PATH, cruisesLandingExcluded } from "@/lib/agencyServiceLandings";
import { withLunaSpecialty } from "@/lib/cruiseShips/lunaAgencyRelease";
import { isMundoSeoHost } from "@/lib/mundoSeo";
import { Link } from "react-router-dom";
import iataTidsSeal from "@/assets/paraiso/iata-tids.jpg.asset.json";
import { LIMITES100_LEGAL_DATA, isLimites100LegalPreviewActive } from "@/lib/agencyLegal/limites100LegalPreview";
import { Limites100LegalFooterPreview } from "@/components/whitelabel/Limites100LegalFooterPreview";
import { usePublicBlogStatus } from "@/hooks/usePublicBlog";
import { MessageCircle, MapPin, Menu, X, Phone, UserRound, Mail, Instagram, ChevronDown, ChevronRight, Clock } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { clientAreaHostname } from "@/lib/agencyDomains";
import { TripCartProvider } from "@/components/whitelabel/TripCart";
import { tenantRequestHostname } from "@/lib/agencySlugRouting";
import { CLIENT_AREA_SESSION_EVENT, readClientAreaAccount } from "@/lib/clientAreaAccess";
import { tripCartEnabled } from "@/lib/tripCart";

/**
 * Ao chegar na Home vinda de outra página com âncora (ex.: /#ingressos-orlando),
 * espera a seção ser montada e rola até ela, descontando o cabeçalho fixo.
 */
/** Conta do cliente aberta neste site (só para o menu); acompanha entrada e saída sem recarregar. */
function useClientAreaAccount(hostname: string) {
  const read = () =>
    typeof window === "undefined"
      ? { signedIn: false, name: "" }
      : readClientAreaAccount(tenantRequestHostname(
          window.location.hostname, hostname, clientAreaHostname(window.location.hostname, window.location.search),
        ));
  const [account, setAccount] = useState(read);
  useEffect(() => {
    const update = () => setAccount(read());
    update();
    window.addEventListener("storage", update);
    window.addEventListener(CLIENT_AREA_SESSION_EVENT, update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener(CLIENT_AREA_SESSION_EVENT, update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostname]);
  return account;
}

/** "Área do Cliente" ou a saudação de quem já está com a conta aberta neste site. */
function ClientAreaNavLabel({ hostname }: { hostname: string }) {
  const { name } = useClientAreaAccount(hostname);
  return <>{name ? `Olá, ${name}` : "Área do Cliente"}</>;
}

/**
 * Acesso do cliente em destaque no topo (sites com a cesta "Minha Viagem").
 * `compact` = ao lado do menu no celular; `menu` = primeiro item do menu aberto.
 */
function ClientAccountLink({ hostname, variant = "desktop", onNavigate }: {
  hostname: string; variant?: "desktop" | "compact" | "menu"; onNavigate?: () => void;
}) {
  const { signedIn, name } = useClientAreaAccount(hostname);
  const greeting = name ? `Olá, ${name}` : "Minha conta";
  if (variant === "menu") {
    return (
      <a
        href={agencySiteHref("/area-do-cliente")}
        onClick={onNavigate}
        data-testid="client-account-menu"
        className="mb-1 mt-2 flex min-h-[56px] items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-foreground"
      >
        <UserRound className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">{signedIn ? greeting : "Área do Cliente"}</span>
          <span className="block text-xs text-muted-foreground">
            {signedIn ? "Você está conectado · ver minhas viagens e pedidos" : "Entrar ou criar conta"}
          </span>
        </span>
      </a>
    );
  }
  const compact = variant === "compact";
  return (
    <a
      href={agencySiteHref("/area-do-cliente")}
      data-testid={compact ? "client-account-compact" : "client-account-link"}
      aria-label={signedIn ? `${greeting} — Área do Cliente` : "Área do Cliente — entrar ou criar conta"}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        signedIn ? "border-primary bg-primary text-primary-foreground hover:opacity-90" : "border-primary/40 text-primary hover:bg-primary/5"
      } ${compact ? "min-h-11 max-w-[6.5rem] px-2 text-xs sm:max-w-[8.5rem]" : "min-h-10 px-4 text-sm"}`}
    >
      <UserRound className={compact && signedIn ? "hidden h-4 w-4 shrink-0 sm:block" : "h-4 w-4 shrink-0"} aria-hidden="true" />
      <span className="truncate">{signedIn ? greeting : compact ? "Entrar" : "Área do Cliente"}</span>
    </a>
  );
}

function useHashScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const id = decodeURIComponent((hash || "").replace(/^#/, ""));
    if (!id) return;
    let tries = 0;
    let timer = 0;
    const tick = () => {
      const el = document.getElementById(id);
      if (el) {
        const rail = el.closest<HTMLElement>("[data-home-anchor-rail]");
        if (rail) {
          const left = rail.scrollLeft + el.getBoundingClientRect().left - rail.getBoundingClientRect().left;
          const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
          rail.scrollTo({ left, behavior });
        }
        const header = document.querySelector("header");
        const offset = (header?.getBoundingClientRect().height ?? 0) + 8;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
        return;
      }
      if (++tries < 60) timer = window.setTimeout(tick, 100);
    };
    timer = window.setTimeout(tick, 60);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);
}
import { BrandText } from "@/components/ui/brand-text";
import { Button } from "@/components/ui/button";
import {
  type AgencyDomainInfo,
  agencyDisplayName,
  agencyWhatsappNumber,
  agencyPublicSiteBrandInput,
  isCurtiSiteHostname,
  isImmHostname,
} from "@/lib/agencyDomains";
import {
  isEditorialTheme,
  isLuxuryTheme,
  siteContainer,
  siteThemeRootClass,
} from "@/lib/agencySiteTheme";
import { useAgencySiteThemeOnBody } from "@/lib/agencySitePortalTheme";
import { useAgencyBrandTheme } from "@/lib/useAgencyBrandTheme";
import {
  logoIncludesWordmark,
  resolveAgencyHeaderBrandPreset,
  resolveAgencySiteLogoUrl,
} from "@/lib/agencySiteBrand";
import { resolveSiteContacts } from "@/lib/agencySiteContacts";
import { resolveSiteProfile, type AgencySiteNavItem } from "@/lib/agencySiteProfile";
export type { AgencySiteNavItem } from "@/lib/agencySiteProfile";
import { AGENCY_HIGHLIGHTS_LABEL, sectionOverrideEnabled } from "@/lib/agencySiteConfig";
import { agencyContextHref, agencySiteHref } from "@/lib/agencyContextLink";
import { useAgencyBrowserTitle } from "@/hooks/useAgencyBrowserTitle";
import { AgencyAssistLauncher } from "@/components/whitelabel/AgencyAssistLauncher";
import { CadasturSeal, cadasturCertificateFor } from "@/components/whitelabel/CadasturSeal";

/** Selo Cadastur: somente agências com certificado cadastrado no componente compartilhado. */
const showCadastur = (hostname?: string | null) => cadasturCertificateFor(hostname) !== null;

export const NAV_LINKS: AgencySiteNavItem[] = [
  { label: "Início", to: "/" },
  { label: "Solicitações", to: "/#solicitacoes" },
  { label: "Experiências", to: "/#campanhas" },
  { label: "Ofertas", to: "/ofertas" },
  { label: "Sobre", to: "/#sobre" },
  { label: "Atendimento", to: "/#atendimento" },
  { label: "Área do Cliente", to: "/area-do-cliente" },
];

/**
 * Navegação efetiva do hostname: quando o perfil desativa a seção de ofertas,
 * o link "/ofertas" também sai do menu (config declarativa, sem condicional
 * por agência). Nenhum tenant atual é afetado — o default mantém o link.
 */
/** Link "Blog" só com o módulo ativo e ao menos um artigo publicado. */
export function withBlogLink(nav: AgencySiteNavItem[], show: boolean, hideWhenEmpty = false): AgencySiteNavItem[] {
  if (!show) return hideWhenEmpty ? nav.filter((l) => l.to !== "/blog") : nav;
  if (nav.some((l) => l.to === "/blog")) return nav;
  const i = nav.findIndex((l) => /area-do-cliente/.test(l.to));
  const item = { label: "Blog", to: "/blog" } as AgencySiteNavItem;
  return i >= 0 ? [...nav.slice(0, i), item, ...nav.slice(i)] : [...nav, item];
}

export function withCruiseSeasonLink(nav: AgencySiteNavItem[], show = true): AgencySiteNavItem[] {
  const path = "/cruzeiros/temporada-brasileira-2026-2027";
  const containsPath = (items: AgencySiteNavItem[]): boolean => items.some(item => item.to === path || containsPath(item.children ?? []));
  if (!show || containsPath(nav)) return nav;
  const i = nav.findIndex(item => /ofertas|sobre|atendimento|area-do-cliente/.test(item.to));
  const link = {label: "Cruzeiros 26/27", to: path};
  return i >= 0 ? [...nav.slice(0,i), link, ...nav.slice(i)] : [...nav,link];
}

/**
 * Página geral de cruzeiros (/cruzeiros) no menu principal de todos os sites
 * reais: ao lado de Locação de carro e Seguro viagem quando existem, senão antes
 * de Ofertas/Sobre. Fora: agências com fluxo próprio (100 Limites) e endereços
 * sintéticos de prévia, cujo menu é declarado no próprio perfil.
 */
export function withCruisesLink(nav: AgencySiteNavItem[], hostname?: string | null): AgencySiteNavItem[] {
  const host = (hostname ?? "").trim().toLowerCase();
  if (!host.includes(".") || host.endsWith(".local") || cruisesLandingExcluded({ hostname: host }) || resolveSiteProfile(host).key === "editorialDmc") return nav;
  if (nav.some(item => item.to === CRUISES_PATH)) return nav;
  const beside = nav.findIndex(item => item.to === CAR_RENTAL_PATH || item.to === TRAVEL_INSURANCE_PATH);
  const i = beside >= 0 ? beside : nav.findIndex(item => /ofertas|sobre|atendimento|area-do-cliente/.test(item.to));
  const link = { label: "Cruzeiros", to: CRUISES_PATH };
  return i >= 0 ? [...nav.slice(0, i), link, ...nav.slice(i)] : [...nav, link];
}

export function siteNavLinks(hostname?: string | null): AgencySiteNavItem[] {
  const profile = resolveSiteProfile(hostname);
  const showSeason = profile.cruiseSeasonInNav !== false;
  if (profile.nav?.length) return withCruisesLink(withLunaSpecialty(withCruiseSeasonLink(profile.nav, showSeason), hostname), hostname);
  const offersEnabled = sectionOverrideEnabled(profile.sections?.offers);
  return withCruisesLink(withCruiseSeasonLink(NAV_LINKS.filter((l) => offersEnabled || l.to !== "/ofertas"), showSeason), hostname);
}

/** Segundo nível à direita no desktop; acessível também por foco e Enter. */
function AgencyDesktopFlyout({ item }: { item: AgencySiteNavItem }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="relative"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse" && !event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }}
    >
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-[15px] text-foreground/75 transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <span className={item.label === "Grupos Elas Viajam 2027" ? "whitespace-nowrap" : undefined}>{item.label}</span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
      <div id={id} hidden={!open} className="absolute left-full top-0 z-[60] min-w-max pl-2">
        <div className="rounded-xl border border-border/60 bg-background shadow-lg">
          {item.children?.map((child) => child.children?.length ? (
            <AgencyDesktopFlyout key={child.to} item={child} />
          ) : (
            <a key={child.to} href={agencySiteHref(child.to)}
              className="block whitespace-nowrap px-4 py-3 text-[15px] text-foreground/75 hover:bg-muted/60 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">{child.label}</a>
          ))}
        </div>
      </div>
    </div>
  );
}

function AgencyMobileSubLink({ item, close }: { item: AgencySiteNavItem; close: () => void }) {
  if (item.children?.length) return (
    <details className="group/orlando">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 py-2.5 text-[15px] text-foreground/75 [&::-webkit-details-marker]:hidden">
        {item.label}<ChevronDown className="h-4 w-4 transition-transform group-open/orlando:rotate-180" aria-hidden="true" />
      </summary>
      <div className="flex flex-col border-l border-border/60 pl-3">
        {item.children.map((child) => <AgencyMobileSubLink key={child.to} item={child} close={close} />)}
      </div>
    </details>
  );
  return <a href={agencySiteHref(item.to)} onClick={close} className="min-h-[44px] py-2.5 text-[15px] text-foreground/65">{item.label}</a>;
}

export function AgencyBrandBar({
  info,
  navOverride,
}: {
  info: AgencyDomainInfo;
  /** Só o SiteLab passa: menu restrito às seções realmente na página. */
  navOverride?: AgencySiteNavItem[];
}) {
  const [open, setOpen] = useState(false);
  const name = agencyDisplayName(info);
  const editorial = isEditorialTheme(info.hostname);
  const logoUrl = resolveAgencySiteLogoUrl(info);
  const headerBrand = resolveAgencyHeaderBrandPreset(info.hostname);
  const headerLogoUrl = headerBrand.logoUrl ?? logoUrl;
  const blogStatus = usePublicBlogStatus(navOverride || resolveSiteProfile(info.hostname).presentation ? null : info.hostname).data;
  const navProfile = resolveSiteProfile(info.hostname);
  const headerLinks = navOverride ?? withBlogLink((navProfile.headerNav ? withCruisesLink(withLunaSpecialty(navProfile.headerNav, info.hostname), info.hostname) : siteNavLinks(info.hostname)), !navProfile.hideHeaderBlog && !!(blogStatus?.enabled && blogStatus?.has_posts), usesSiteStandard(navProfile.key));
  const isHighlightsLink = (item: AgencySiteNavItem) => /^\/?#destinos$/.test(item.to) && !item.children?.length;
  const navAll = headerLinks.map((item) => isHighlightsLink(item) ? { ...item, label: AGENCY_HIGHLIGHTS_LABEL } : item);
  if (!navOverride && sectionOverrideEnabled(navProfile.sections?.destinations) && !navAll.some(isHighlightsLink)) {
    const before = navAll.findIndex(({ to }, index) => index > 0 && ["/#sobre", "/blog", "/area-do-cliente"].includes(to));
    navAll.splice(before >= 0 ? before : navAll.length, 0, { label: AGENCY_HIGHLIGHTS_LABEL, to: "/#destinos" });
  }

  /** Acesso do cliente em destaque: nos sites com a cesta (todos, menos os excluídos). */
  const accountHighlight = tripCartEnabled(info);
  const karibuHeader = ["karibuBriefing21", "karibuOfficial"].includes(resolveSiteProfile(info.hostname).key);
  /** Celular: todo site com certificado mostra o selo ao lado de "Entrar" e do menu (padrão Karibu). */
  const showMobileCadastur = showCadastur(info.hostname);

  if (editorial) {
    const mainLinks = navAll.filter((l) => l.to !== "/area-do-cliente");
    return (
      <header className={`sticky top-0 z-40 ${navProfile.key === "luxuryCurated" ? "bg-white" : `backdrop-blur ${navProfile.key === "editorialDmc" ? "bg-card/95" : "bg-background/95"}`}`}>
        <div
          className={`${siteContainer(true)} flex items-center justify-between gap-1.5 md:gap-6 ${karibuHeader ? "h-[88px] md:h-24" : headerBrand.headerClassName}`}
        >
          <Link to={resolveSiteProfile(info.hostname).presentation ? agencySiteHref("/") : agencyContextHref("/")} className="flex min-w-0 items-center gap-3">
            {resolveSiteProfile(info.hostname).textualWordmark ? (
              <span className="text-lg font-semibold text-foreground md:text-xl"><BrandText>{name}</BrandText></span>
            ) : headerLogoUrl ? (
              <img
                src={headerLogoUrl}
                alt={`Logo ${name}`}
                className={karibuHeader ? "h-14 w-auto max-w-[104px] object-contain md:h-16 md:max-w-[160px]" : `${headerBrand.logoClassName} min-w-0 max-md:object-left`}
              />
            ) : (
              <span className="grid h-12 w-12 place-items-center rounded-lg bg-foreground text-lg font-bold text-background">
                {name.slice(0, 1).toUpperCase()}
              </span>
            )}
            {/* Logotipos que já contêm o nome da marca não repetem o wordmark. */}
            {!resolveSiteProfile(info.hostname).presentation && !resolveSiteProfile(info.hostname).textualWordmark && !headerBrand.logoOnly && !(headerLogoUrl && logoIncludesWordmark(info.hostname)) && (
              <span className="truncate text-lg font-bold tracking-tight text-foreground md:text-xl">
                <BrandText>{name}</BrandText>
              </span>
            )}
          </Link>


          <nav className={`hidden items-center lg:flex ${resolveSiteProfile(info.hostname).navDensity === "compact" ? "gap-4 xl:gap-5" : "gap-8"}`}>
            {mainLinks.map((l) =>
              l.children?.length ? (
                /* Submenu: abre no hover e também no foco por teclado. */
                <div key={l.to} className="group relative">
                  <a
                    href={agencySiteHref(l.to)}
                    className="flex items-center gap-1 text-[15px] font-medium text-foreground/70 transition-colors hover:text-foreground"
                  >
                    {l.label}
                    <ChevronDown className="h-4 w-4 opacity-70" />
                  </a>
                  <div className="wl-nav-submenu invisible absolute left-0 top-full z-50 min-w-[13rem] pt-3 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <div className={`${l.children.some((child) => child.children?.length) ? "overflow-visible" : "overflow-hidden"} rounded-xl border border-border/60 bg-background shadow-lg`}>
                      {l.children.map((c) => c.children?.length ? <AgencyDesktopFlyout key={c.to} item={c} /> : (
                        <a
                          key={c.to}
                          href={agencySiteHref(c.to)}
                          className="block px-4 py-3 text-[15px] text-foreground/75 transition-colors hover:bg-muted/60 hover:text-foreground"
                        >
                          {c.label}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <a
                  key={l.to}
                  href={agencySiteHref(l.to)}
                  {...(/^https?:/.test(l.to) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="text-[15px] font-medium text-foreground/70 transition-colors hover:text-foreground"
                >
                  {l.label}
                </a>
              ),
            )}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            {accountHighlight ? <ClientAccountLink hostname={info.hostname} /> : (
            <a
              href={agencySiteHref("/area-do-cliente")}
              className="whitespace-nowrap text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ClientAreaNavLabel hostname={info.hostname} />
            </a>
            )}
            {/paraisoviagens\.com$/i.test(info.hostname ?? "") ? (
              <div className="flex items-center gap-2.5">
                <img src={iataTidsSeal.url} alt="Selo IATA TIDS — número 96303771" title="IATA 96303771" className="h-9 w-9 rounded-full object-contain" />
                <CadasturSeal hostname={info.hostname} className="h-7 w-auto object-contain" />
              </div>
            ) : (
              showCadastur(info.hostname) && <CadasturSeal hostname={info.hostname} className={karibuHeader ? "block h-9 w-auto object-contain" : "h-7 w-auto object-contain"} />
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
            {showMobileCadastur && (
              <div data-testid="mobile-cadastur" className="flex items-center md:hidden">
                <CadasturSeal hostname={info.hostname} className="block h-[30px] w-auto object-contain" />
              </div>
            )}
            {accountHighlight && (
              <div className="md:hidden">
                <ClientAccountLink hostname={info.hostname} variant="compact" />
              </div>
            )}
            <button
              type="button"
              className="-mr-2 flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-foreground lg:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label="Abrir menu"
              aria-expanded={open}
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {open && (
          <div className={`border-t border-border/60 bg-background lg:hidden ${navAll.some((item) => item.children?.some((child) => child.children?.length)) ? "max-h-[70dvh] overflow-y-auto" : ""}`}>
            <nav className={`${siteContainer(true)} flex flex-col py-2`}>
              {accountHighlight && <ClientAccountLink hostname={info.hostname} variant="menu" onNavigate={() => setOpen(false)} />}
              {navAll.map((l) => (
                <div key={l.to} className="flex flex-col">
                  <a
                    href={agencySiteHref(l.to)}
                    {...(/^https?:/.test(l.to) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    onClick={() => setOpen(false)}
                    className="min-h-[52px] py-3.5 text-[15px] font-medium text-foreground/80"
                  >
                    {l.label}
                  </a>
                  {l.children?.length ? (
                    <div className="mb-2 flex flex-col border-l border-border/60 pl-3">
                      {l.children.map((c) => (
                        <AgencyMobileSubLink key={c.to} item={c} close={() => setOpen(false)} />
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </nav>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className={`mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 ${headerBrand.headerClassName}`}>
        <Link to={resolveSiteProfile(info.hostname).presentation ? agencySiteHref("/") : agencyContextHref("/")} className="flex items-center gap-3 min-w-0">
          {headerLogoUrl ? (
            <img src={headerLogoUrl} alt={`Logo ${name}`} className={headerBrand.logoClassName} />
          ) : (
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground font-semibold">
              {name.slice(0, 1).toUpperCase()}
            </span>
          )}
          {!headerBrand.logoOnly && (
            <span className="truncate text-base font-semibold text-foreground">
              <BrandText>{name}</BrandText>
            </span>
          )}
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navAll.map((l) => (
            <a
              key={l.to}
              href={agencySiteHref(l.to)}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          className="md:hidden rounded-lg p-2 text-foreground"
          onClick={() => setOpen((v) => !v)}
          aria-label="Abrir menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border/60 bg-background md:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col px-4 py-2">
            {navAll.map((l) => (
              <a
                key={l.to}
                href={agencySiteHref(l.to)}
                onClick={() => setOpen(false)}
                className="py-3 text-sm text-foreground/80"
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

export function AgencyFooter({
  info,
  noWhatsapp = false,
  navOverride,
}: {
  info: AgencyDomainInfo;
  noWhatsapp?: boolean;
  navOverride?: AgencySiteNavItem[];
}) {
  const jeFooter = resolveSiteProfile(info.hostname).key === "jeViagensOfficial";
  const name = jeFooter ? "JE VIAGENS" : agencyDisplayName(info);
  /* Páginas de oferta: nenhum atalho para WhatsApp (contato só pelo formulário). */
  const wa = noWhatsapp ? null : agencyWhatsappNumber(info);
  const location = jeFooter ? "Santo André · SP" : [info.city, info.state].filter(Boolean).join(" · ");
  const editorial = isEditorialTheme(info.hostname);
  const luxury = isLuxuryTheme(info.hostname);
  const logoUrl = resolveAgencySiteLogoUrl(info);
  /* Paraíso: rodapé com selos IATA/Cadastur e endereço no lugar da descrição. */
  const paraisoFooter = /paraisoviagens\.com$/i.test(info.hostname ?? "");
  /* Canais extras declarativos (e-mail público / Instagram) — vazio por padrão. */
  const contacts = resolveSiteContacts(info.hostname);
  const profile = resolveSiteProfile(info.hostname);
  const footer = profile.footer;
  const footerWhatsapp = noWhatsapp || footer?.whatsappHidden ? null : footer?.whatsapp?.replace(/\D/g, "") || wa;
  const blogStatus = usePublicBlogStatus(navOverride || resolveSiteProfile(info.hostname).presentation ? null : info.hostname).data;
  const navAll = navOverride ?? withBlogLink(siteNavLinks(info.hostname), !!(blogStatus?.enabled && blogStatus?.has_posts), usesSiteStandard(profile.key));

  if (luxury) {
    const navLinks = (isMundoSeoHost(info.hostname) ? navAll.flatMap(l => [l, ...(l.children ?? []).filter(child => ["/disney", "/universal", "/resorts-brasil"].includes(child.to))]) : navAll).filter((l) => l.to !== "/" && l.to !== "/area-do-cliente");
    const legalLinks = [
      { label: "Política de Privacidade", to: "/politicasdeprivacidade" },
      { label: "Termos de Uso", to: "/termosdeuso" },
    ];
    return (
      <footer id="rodape" className="wl-luxury-footer">
        <div className={`${siteContainer(true)} grid gap-12 py-16 md:grid-cols-[minmax(0,2fr)_minmax(0,0.75fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:gap-10`}>
          <div>
            <div className="flex flex-wrap items-center gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`Logo ${name}`}
                  loading="lazy"
                  className="h-16 w-auto max-w-[260px] object-contain md:h-[72px] md:max-w-[300px]"
                />
              ) : (
                <p className="text-lg font-bold tracking-tight text-[hsl(var(--wl-ink))]">
                  <BrandText>{name}</BrandText>
                </p>
              )}
              {paraisoFooter && (
                <div className="flex items-start gap-3 border-l border-[hsl(var(--wl-ink)_/_0.15)] pl-4">
                  <div className="group flex flex-col items-center gap-1.5" title="Número IATA 96303771">
                    <img
                      src={iataTidsSeal.url}
                      alt="Selo IATA TIDS — Travel Industry Designator Service"
                      loading="lazy"
                      className="h-14 w-14 rounded-full object-contain md:h-16 md:w-16"
                    />
                    <span
                      aria-label="Número IATA 96303771"
                      className="cursor-default text-[10px] font-medium tracking-wide text-[hsl(var(--wl-ink)_/_0.7)] transition-transform duration-200 ease-out group-hover:scale-125 group-hover:text-[hsl(var(--wl-ink))]"
                    >
                      IATA 96303771
                    </span>
                  </div>
                  {/* Centralizado apenas na altura da imagem do selo IATA, não no número. */}
                  <div className="flex h-14 items-center md:h-16">
                    <CadasturSeal lazy hostname={info.hostname} className="h-11 w-auto object-contain md:h-12" />
                  </div>


                </div>
              )}
            </div>
            {!paraisoFooter && (
              <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-[hsl(var(--wl-ink)_/_0.85)]">
                {footer?.description ?? "Consultoria de viagens com acompanhamento do primeiro contato ao retorno."}
              </p>
            )}
            {(footer?.address || location || footer?.hours) && (
              <div className="mt-5 flex flex-col gap-3 text-sm leading-relaxed text-[hsl(var(--wl-ink)_/_0.85)] md:flex-row md:items-start md:gap-5">
                {(footer?.address || location) && (
                  <p className="flex flex-[1.35] items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 wl-accent-icon" aria-hidden="true" />
                    <span>{footer?.address ?? location}</span>
                  </p>
                )}
                {footer?.hours && (
                  <p className="flex flex-1 items-start justify-start gap-2 border-t border-[hsl(var(--wl-ink)_/_0.12)] pt-3 md:justify-end md:border-l md:border-t-0 md:pl-5 md:pt-0 md:text-right">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 wl-accent-icon" aria-hidden="true" />
                    <span>{footer.hours}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="text-center md:text-left">
            <p className="wl-footer-title text-[11px] font-bold uppercase tracking-[0.18em]">Navegação</p>
            <ul className="mt-5 space-y-3">
              {navLinks.map((l) => (
                <li key={l.to}>
                  <a
                    href={agencySiteHref(l.to)}
                    className="inline-block py-0.5 text-[15px] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="text-center md:text-left">
            <p className="wl-footer-title text-[11px] font-bold uppercase tracking-[0.18em]">Atendimento</p>
            <ul className="mt-5 space-y-3">
              {footerWhatsapp && (!footer?.phone || footer?.phoneHidden) ? (
                <li>
                  <a
                    href={`https://wa.me/${footerWhatsapp.startsWith("55") ? footerWhatsapp : `55${footerWhatsapp}`}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 py-0.5 text-[15px] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 wl-accent-icon" aria-hidden="true" /> Falar no WhatsApp
                  </a>
                </li>
              ) : null}
              {(!footer?.phoneHidden && (footer?.phone || info.phone)) ? (
                <li>
                  <a href={`tel:+55${(footer?.phone ?? info.phone ?? "").replace(/\D/g, "")}`} className="inline-flex items-center gap-2 py-0.5 text-[15px] hover:text-[hsl(var(--wl-ink))]">
                    <Phone className="h-4 w-4 shrink-0 wl-accent-icon" aria-hidden="true" /> {footer?.phone ?? info.phone}
                  </a>
                </li>
              ) : null}
              {footer?.email ? (
                <li>
                  <a href={`mailto:${footer.email}`} className="inline-flex items-center gap-2 py-0.5 text-[15px] hover:text-[hsl(var(--wl-ink))]">
                    <Mail className="h-4 w-4 shrink-0 wl-accent-icon" aria-hidden="true" /> {footer.email}
                  </a>
                </li>
              ) : null}
              <li>
                <a
                  href={agencySiteHref("/area-do-cliente")}
                  className="inline-flex items-center gap-2 py-0.5 text-[15px] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                >
                  <UserRound className="h-4 w-4 shrink-0 wl-accent-icon" aria-hidden="true" /> Área do Cliente
                </a>
              </li>
            </ul>
          </div>

          <div className="text-center md:text-left">
            <p className="wl-footer-title text-[11px] font-bold uppercase tracking-[0.18em]">Legal</p>
            <ul className="mt-5 space-y-3">
              {footer?.legalName && <li className="text-[15px] text-[hsl(var(--wl-ink)_/_0.85)]">{footer.legalName}</li>}
              {footer?.cnpj && <li className="text-[15px] text-[hsl(var(--wl-ink)_/_0.85)]">CNPJ {footer.cnpj}</li>}
              {legalLinks.map((l) => (
                <li key={l.to}>
                  {footer?.legalLinksDisabled ? (
                    <span aria-disabled="true" className="inline-block cursor-default select-none py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.55)]">{l.label}</span>
                  ) : (
                    <a
                      href={agencySiteHref(l.to)}
                      className="inline-block py-0.5 text-[15px] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                    >
                      {l.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="wl-footer-divider border-t">
          <div className={`${siteContainer(true)} py-6 text-xs wl-footer-copyright`}>
            © {new Date().getFullYear()} <BrandText>{name}</BrandText>. Todos os direitos reservados.
          </div>
        </div>
      </footer>
    );
  }

  if (editorial) {
    const navLinks = (isMundoSeoHost(info.hostname) ? navAll.flatMap(l => [l, ...(l.children ?? []).filter(child => ["/disney", "/universal", "/resorts-brasil"].includes(child.to))]) : navAll).filter((l) => l.to !== "/" && l.to !== "/area-do-cliente");
    const legalLinks = [
      { label: "Política de Privacidade", to: "/politicasdeprivacidade" },
      { label: "Termos de Uso", to: "/termosdeuso" },
    ];
    /**
     * Acabamento host-scoped do rodapé: rodapé branco e logotipo sem moldura
     * (arte transparente), no mesmo tamanho do cabeçalho. Outros tenants
     * mantêm exatamente o acabamento atual.
     */
    // 100 Limites: mesmo acabamento limpo da Destinos com a Ju, sobre o degradê bege.
    // Bardelli (apresentação): mesmo rodapé em degradê branco → cinza claro do tema.
    const sandPlainFooter = profile.key === "editorialDmc" || profile.key === "bardelliPresentation" || profile.key === "dricaPresentation" || profile.key === "dricaOfficial" || profile.key === "curtiViagensBriefing20" || profile.key === "curtiViagensOfficial" || profile.key === "essyaCurtiPreview" || profile.key === "essyaOfficial";
    const legalPreview = isLimites100LegalPreviewActive(info.hostname);
    const plainFooter = profile.key === "editorialRose" || sandPlainFooter;
    const footerShellClass = sandPlainFooter
      ? "wl-alt-gradient border-t border-[hsl(var(--wl-ink)_/_0.1)] text-[hsl(var(--wl-ink))]"
      : plainFooter
      ? "border-t border-[hsl(var(--wl-ink)_/_0.1)] bg-background text-[hsl(var(--wl-ink))]"
      : "wl-soft-gradient-footer bg-[var(--brand-tertiary,hsl(var(--wl-sand)))] text-[hsl(var(--wl-ink))]";
    const footerBottomClass = sandPlainFooter
      ? "border-t border-[hsl(var(--wl-ink)_/_0.1)] bg-[hsl(var(--wl-sand))]"
      : plainFooter
      ? "border-t border-[hsl(var(--wl-ink)_/_0.1)] bg-background"
      : "border-t border-[var(--brand-border,hsl(var(--wl-ink)_/_0.12))] bg-[var(--brand-tertiary,hsl(var(--wl-sand)))]";
    /**
     * Logotipos de prévias específicas sem moldura/sombra, na mesma caixa
     * do cabeçalho. Demais tenants seguem com o acabamento atual.
     */
    const karibu = profile.key === "karibuBriefing21" || profile.key === "karibuOfficial";
    const bagagemOfficial = profile.key === "bagagemNaMaoOfficial";
    const plainFooterLogo = profile.key === "dreamTripBriefing13" || bagagemOfficial || profile.key === "shoppingOfficial" || profile.key === "innovatiOfficial" || karibu || usesSiteStandard(profile.key) || plainFooter || profile.key === "mundoEmCoresBriefing14" || profile.key === "pristurBriefing22" || profile.key === "pristurOfficial" || profile.key === "immOfficial";
    const siteStandard = usesSiteStandard(profile.key);
    const footerLogoClass = jeFooter || profile.key === "jeViagensBriefing30"
      ? resolveAgencyHeaderBrandPreset(info.hostname).logoClassName
      : siteStandard
        ? "wl-bagagem-footer-logo h-16 w-auto max-w-full object-contain"
        : profile.key === "pristurBriefing22" || profile.key === "pristurOfficial"
          ? "h-[72px] w-auto max-w-[300px] object-contain"
          : plainFooterLogo
            ? resolveAgencyHeaderBrandPreset(info.hostname).logoClassName
            : "h-12 w-auto max-w-[200px] object-contain";
    return (
      <footer id="rodape" className={karibu && !siteStandard ? `${footerShellClass} wl-karibu-footer` : footerShellClass}>
        <div className={`${siteContainer(true)} grid gap-12 py-16 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.75fr)_minmax(0,1.35fr)_minmax(0,0.75fr)] md:gap-10`}>

          <div>
            <div className="flex flex-wrap items-center gap-4">
            {logoUrl ? (
              plainFooterLogo ? (
                <img src={logoUrl} alt={`Logo ${name}`} loading="lazy" className={footerLogoClass} />
              ) : (
                <span className="inline-flex rounded-lg bg-white p-3 shadow-[0_1px_2px_hsl(0_0%_0%/0.35)]">
                  <img
                    src={logoUrl}
                    alt={`Logo ${name}`}
                    loading="lazy"
                    className={footerLogoClass}
                  />
                </span>
              )
            ) : (
              <p className="text-lg font-bold tracking-tight text-[hsl(var(--wl-ink))]">
                <BrandText>{name}</BrandText>
              </p>
            )}
            {bagagemOfficial ? (
              <div className="inline-flex shrink-0 items-center gap-3" aria-label="Selos da agência">
                <CadasturSeal lazy hostname={info.hostname} className="h-11 w-auto object-contain" />
                <img src="/bagagem-na-mao/selo-amigo-do-autista.png" alt="Selo Profissional Amigo do Autista, Incluir Treinamentos" loading="lazy" width={52} height={52} className="size-[52px] shrink-0 object-contain" />
              </div>
            ) : showCadastur(info.hostname) && <CadasturSeal lazy hostname={info.hostname} className="h-11 w-auto object-contain" /> }
            </div>
            {footer?.descriptionHidden ? null : (
              <p className="mt-5 max-w-sm whitespace-pre-line text-[15px] leading-relaxed text-[hsl(var(--wl-ink)_/_0.75)]">
                {footer?.description ?? "Consultoria de viagens com acompanhamento do primeiro contato ao retorno."}
              </p>
            )}
            {/* Com a descrição oculta (opt-in), o horário sobe para o espaço abaixo do logotipo. */}
            {footer?.hours && (
              <p className={`${footer?.descriptionHidden ? "mt-5 max-w-sm" : "mt-3"} flex items-start gap-2 whitespace-pre-line text-sm text-[hsl(var(--wl-ink)_/_0.75)]`}>
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" /> <span>{footer.hours}</span>
              </p>
            )}
            {(footer?.address || (footer?.showLocation !== false && location)) && (
              <p className="mt-6 flex items-center gap-2 text-sm text-[hsl(var(--wl-ink)_/_0.75)]">
                <MapPin className="h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" /> {legalPreview ? "Atendimento online em Lisboa, Portugal" : footer?.address ?? location}
              </p>
            )}
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--wl-ink)_/_0.7)]">Navegação</p>
            <ul className="mt-5 space-y-3">
              {navLinks.map((l) => (
                <li key={l.to}>
                  <a
                    href={agencySiteHref(l.to)}
                    className="inline-block py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="wl-footer-contact">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--wl-ink)_/_0.7)]">Atendimento</p>
            <ul className="mt-5 space-y-3">
              {footerWhatsapp ? (
                <li>
                  <a
                    href={`https://wa.me/${footerWhatsapp.startsWith("55") ? footerWhatsapp : `55${footerWhatsapp}`}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" /> {footer?.whatsappLabel ?? (footer?.whatsapp ? `WhatsApp ${footer.whatsapp}` : "Falar no WhatsApp")}
                  </a>
                </li>
              ) : null}
              {(!footer?.phoneHidden && (footer?.phone || info.phone)) ? (
                <li className="flex items-center gap-2 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)]">
                  <Phone className="h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" /> {footer?.phone ?? info.phone}
                </li>
              ) : null}
              {(footer?.email || contacts.email) ? (
                <li>
                  <a
                    href={`mailto:${footer?.email ?? contacts.email}`}
                    className="inline-flex items-center gap-2 py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" />
                    <span className={profile.textualWordmark ? "min-w-0 break-all" : "whitespace-nowrap"}>{footer?.email ?? contacts.email}</span>
                  </a>
                </li>
              ) : null}
              {(footer?.instagram || contacts.instagram) ? (
                <li>
                  <a
                    href={footer?.instagram ?? contacts.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                  >
                    <Instagram className="h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" />
                    {footer?.instagramLabel ?? contacts.instagramLabel ?? "Instagram"}
                  </a>
                </li>
              ) : null}
              <li>
                <a
                  href={agencySiteHref("/area-do-cliente")}
                  className="inline-flex items-center gap-2 py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                >
                  <UserRound className="h-4 w-4 shrink-0 text-[hsl(var(--wl-ink)_/_0.7)]" aria-hidden="true" /> Área do Cliente
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--wl-ink)_/_0.7)]">Legal</p>
            <ul className="mt-5 space-y-3">
              {footer?.legalName && <li className="text-[15px] text-[hsl(var(--wl-ink)_/_0.8)]">{footer.legalName}</li>}
              {footer?.cnpj && <li className="text-[15px] text-[hsl(var(--wl-ink)_/_0.8)]">CNPJ {footer.cnpj}</li>}
              {legalLinks.map((l) => (
                <li key={l.to}>
                  {footer?.legalLinksDisabled ? (
                    <span aria-disabled="true" className="inline-block cursor-default select-none py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.55)]">{l.label}</span>
                  ) : (
                    <a
                      href={agencySiteHref(l.to)}
                      className="inline-block py-0.5 text-[15px] text-[hsl(var(--wl-ink)_/_0.8)] transition-colors hover:text-[hsl(var(--wl-ink))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--wl-ink))]"
                    >
                      {l.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        {legalPreview && <Limites100LegalFooterPreview />}
        <div className={footerBottomClass}>
          <div className={`${siteContainer(true)} wl-footer-copyright py-6 text-xs text-[hsl(var(--wl-ink)_/_0.65)]`}>
            © {new Date().getFullYear()} <BrandText>{legalPreview ? LIMITES100_LEGAL_DATA.tradeName : name}</BrandText>. Todos os direitos reservados.
          </div>
        </div>
      </footer>

    );
  }


  return (
    <footer id="rodape" className="border-t border-border/60 bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div className="space-y-3">
          {logoUrl ? (
            <img src={logoUrl} alt={`Logo ${name}`} className="h-10 w-auto max-w-[160px] object-contain" />
          ) : null}
          <p className="text-sm font-semibold text-foreground">
            <BrandText>{name}</BrandText>
          </p>
          {location && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" /> {location}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">Atendimento</p>
          {wa ? (
            <Button asChild variant="outline" size="sm">
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="mr-2 h-4 w-4" /> Falar no WhatsApp
              </a>
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Solicite seu atendimento pelo formulário de contato.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            <a className="hover:text-foreground" href={agencySiteHref("/area-do-cliente")}>Área do Cliente</a>
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">Institucional</p>
          <p className="text-sm text-muted-foreground">
            <a className="hover:text-foreground" href={agencySiteHref("/politicasdeprivacidade")}>Política de Privacidade</a>
          </p>
          <p className="text-sm text-muted-foreground">
            <a className="hover:text-foreground" href={agencySiteHref("/termosdeuso")}>Termos de Uso</a>
          </p>
        </div>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} <BrandText>{name}</BrandText>. Todos os direitos reservados.
      </div>
    </footer>
  );
}

export function AgencySiteLayout({
  info,
  children,
  noWhatsapp = false,
  navOverride,
}: {
  info: AgencyDomainInfo;
  children: React.ReactNode;
  noWhatsapp?: boolean;
  /** Exclusivo do SiteLab Base (apresentação comercial). */
  navOverride?: AgencySiteNavItem[];
}) {
  useHashScroll();
  // As paletas específicas da IMM e da Curti acompanham as páginas internas.
  useAgencyBrandTheme(isImmHostname(info.hostname) || isCurtiSiteHostname(info.hostname) ? agencyPublicSiteBrandInput(info) : null);
  // Propaga o tema do tenant para o `body`, para que Dialog/Popover/Select/
  // Calendar renderizados em portal herdem os tokens da agência.
  useAgencySiteThemeOnBody(info.hostname);
  useAgencyBrowserTitle(info.hostname);
  return (
    <div className={`min-h-screen bg-background ${siteThemeRootClass(info.hostname)}`}>
      <AgencyBrandBar info={info} navOverride={navOverride} />
      <TripCartProvider info={info}><main>{children}</main></TripCartProvider>
      {!noWhatsapp && isMundoSeoHost(info.hostname) && <AgencyAssistLauncher info={info} />}
      <AgencyFooter info={info} noWhatsapp={noWhatsapp} navOverride={navOverride} />
      {!noWhatsapp && !isMundoSeoHost(info.hostname) && <AgencyAssistLauncher info={info} />}
    </div>
  );
}
