/**
 * Central configuration of the white-label agency home.
 *
 * Everything the agency will be able to enable/hide/reorder in the future lives
 * here (single source of truth), so no section is hardcoded across components.
 * Copy is institutional and never invents agency data (CNPJ, address, prices,
 * testimonials, team names): those only render when the profile provides them.
 */

import dmcAcolhimentoLisboa from "@/assets/whitelabel/100-limites/dmc-acolhimento-lisboa.jpg";

export const AGENCY_HIGHLIGHTS_LABEL = "Destaques";

export type AgencySectionKey =
  | "highlights"
  | "dmc"
  | "signature"
  | "authority"
  | "destinations"
  | "modules"
  | "flights"
  | "offers"
  | "about"
  | "differentials"
  | "credentials"
  | "concierge"
  | "team"
  | "testimonials"
  | "faq"
  | "newsletter"
  | "avaliacoes"
  | "resorts"
  | "orlando"
  | "sports"
  | "blog";

export interface AgencySectionConfig {
  key: AgencySectionKey;
  label: string;
  enabled: boolean;
  order: number;
}

/** MVP defaults — optional sections (team, testimonials) stay off until real data exists. */
export const DEFAULT_SECTIONS: AgencySectionConfig[] = [
  // Faixa editorial B2B (DMC): exclusiva/configurável por agência — desativada por padrão.
  { key: "dmc", label: "Seção B2B / DMC", enabled: false, order: 0 },
  // Assinatura editorial de posicionamento (curta) — genérica, off por padrão.
  { key: "signature", label: "Assinatura editorial", enabled: false, order: 0.5 },
  { key: "authority", label: "Autoridade editorial", enabled: false, order: 4.5 },
  { key: "flights", label: "Passagens aéreas", enabled: false, order: 0.9 },
  { key: "offers", label: "Ofertas em destaque", enabled: true, order: 1 },
  { key: "destinations", label: "Descoberta de destinos", enabled: true, order: 2 },
  { key: "highlights", label: "Destaques", enabled: true, order: 3 },
  { key: "modules", label: "Módulos temáticos", enabled: true, order: 4 },
  { key: "about", label: "Apresentação da agência", enabled: true, order: 5 },
  { key: "differentials", label: "Diferenciais", enabled: true, order: 6 },
  // Associações/selos verificados — genérica, off por padrão (só com dado real).
  { key: "credentials", label: "Credenciais e conexões", enabled: false, order: 6.5 },
  { key: "concierge", label: "Atendimento concierge", enabled: true, order: 7 },
  { key: "team", label: "Equipe e consultores", enabled: false, order: 8 },
  { key: "testimonials", label: "Depoimentos", enabled: false, order: 9 },
  { key: "faq", label: "Perguntas frequentes", enabled: true, order: 10 },
  { key: "avaliacoes", label: "Avaliações do Google", enabled: false, order: 10.5 },
  // Vitrine de resorts do Brasil (mapa + lista) — opcional, off por padrão.
  { key: "resorts", label: "Resorts do Brasil", enabled: false, order: 3.5 },
  // Ingressos de Orlando (galeria + solicitação em etapas) — opcional, off por padrão.
  { key: "orlando", label: "Ingressos de Orlando", enabled: false, order: 4.2 },
  // Turismo esportivo (eventos + pilares) — opcional, off por padrão.
  { key: "sports", label: "Turismo esportivo", enabled: false, order: 4.6 },
  // Vitrine de artigos do blog — opcional, off por padrão.
  { key: "blog", label: "Blog", enabled: false, order: 9.5 },
  { key: "newsletter", label: "Newsletter", enabled: true, order: 11 },
];

/** Override por seção: booleano simples (legado) ou ajuste de enabled/order. */
export type AgencySectionOverride = boolean | { enabled?: boolean; order?: number };

/** Leitura segura do override (aceita as duas formas). */
export function sectionOverrideEnabled(
  o: AgencySectionOverride | undefined,
  fallback = true,
): boolean {
  if (typeof o === "boolean") return o;
  if (o && typeof o === "object") return o.enabled ?? fallback;
  return fallback;
}

export function resolveSections(
  overrides?: Partial<Record<AgencySectionKey, AgencySectionOverride>>,
): AgencySectionConfig[] {
  return DEFAULT_SECTIONS.map((section) => {
    const o = overrides?.[section.key];
    if (typeof o === "boolean") return { ...section, enabled: o };
    if (o && typeof o === "object") {
      return {
        ...section,
        enabled: o.enabled ?? section.enabled,
        order: o.order ?? section.order,
      };
    }
    return { ...section };
  })
    .filter((section) => section.enabled)
    .sort((a, b) => a.order - b.order);
}

/**
 * Slot de imagem resolvido pela camada de apresentação (config fica sem assets).
 * Mapeamento central em `AgencySiteHome` — nunca imports espalhados.
 */
export type AgencyImageSlot =
  | "jeCalifornia" | "jeChina"
  | "karibuGuarajuba" | "karibuTurquia" | "karibuValleNevado" | "karibuMarrocos"
  | "innovatiGramadoPortico" | "innovatiJalapaoFervedouro" | "innovatiJalapao" | "innovatiMscSeaview" | "innovatiIguacu" | "innovatiNorthAmerica" | "bagagemOrlandoMarcia" | "praia"
  | "arenaRafaelSnow"
  | "arenaIberostarLicensed" | "arenaNoronha" | "arenaMontanhas" | "arenaVarennaLicensed" | "arenaRafaelMickey" | "arenaMontBlanc" | "arenaMatterhorn" | "arenaPuntaCana"
  | "arenaAlpesUser" | "arenaSuicaUser" | "arenaVenezaUser" | "arenaResortsUser" | "arenaCaribeUser"
  | "dricaLondon" | "capitaisItalia" | "dricaJapan" | "dricaPrague"
  | "litoral" | "resort" | "cruzeiro" | "europa" | "europaCastelo" | "parques"
  | "immMachuPicchu" | "immViennaNight" | "immLesteEuropeu" | "immCruise" | "immDisneyCastle"
  | "bardelliDisneyDestiny" | "bardelliNannaiMuroAlto"
  | "bagagemDisneyCruise" | "bagagemCanada" | "bagagemIberostarWaves" | "bagagemPisa" | "bagagemPisaHero" | "bagagemCasteloCinderela" | "bagagemMendozaVendimia"
  | "caribeMexico" | "curtiCaribe" | "curtiBrasil" | "curtiCruzeiros" | "curtiNovaYork" | "orlandoMagicKingdom" | "portugalBelem" | "fernandoNoronha" | "cancun" | "mendoza" | "cruzeiroDisneyWish" | "nordesteResort" | "iberostarPraiaDoForte"
  | "heroVarenna" | "heroSantoriniShip" | "heroMundoGrupoVideo" | "heroMundoEuropaVideo" | "heroMundoEuropaFoto" | "heroMundoGrupoFoto" | "mundoGreciaVanessa" | "mundoNclDestaque" | "mundoClubMedNeve" | "heroMundoDesenhadaVideo" | "heroMundoPlacasFoto" | "heroAirportTraveler" | "heroJuMagicKingdom" | "curtiHolambra" | "essyaMural"
  | "requinteSafari" | "requinteNeve"
  | "dreamTripPorto" | "dreamTripNatal" | "dreamTripRio" | "dreamTripBuenosAires" | "dreamTripSantiago" | "dreamTripCancun"
  | "dreamTripBannerPorto" | "dreamTripBannerMiami" | "dreamTripBannerSaona"
  | "safari" | "douro" | "villa" | "gastronomia" | "brasil" | "luademel" | "paraisoFounders" | "paraisoAmalfi" | "paraisoLago" | "paraisoTanzania" | "paraisoEslovenia"
  | "destinosStorefrontFront" | "destinosStorefrontSide"
  | "norteafrica" | "escandinavia" | "grupos" | "amanda100Limites"
  | "pristurHeroDisney" | "pristurHeroCruzeiros" | "pristurHeroCaribe" | "pristurPuntaCana" | "pristurGramado" | "pristurDisneyPartners";

export interface AgencyModule {
  key: string;
  title: string;
  text: string;
  /** Pre-selected service tab of the Central de Solicitações. */
  service: string;
  image: AgencyImageSlot;
  enabled: boolean;
  order: number;
}

/** Thematic/campaign modules — ready to be enabled, hidden and reordered per agency. */
export const DEFAULT_MODULES: AgencyModule[] = [
  { key: "resorts", title: "Resorts e all inclusive", text: "Estadias com tudo incluído, ideais para descansar sem se preocupar com nada.", service: "hospedagem", image: "resort", enabled: true, order: 1 },
  { key: "cruzeiros", title: "Cruzeiros", text: "Itinerários pelo Caribe, Mediterrâneo, Europa e costa brasileira.", service: "cruzeiros", image: "cruzeiro", enabled: true, order: 2 },
  { key: "circuitos", title: "Circuitos e multidestinos", text: "Vários destinos em uma só viagem, com logística resolvida.", service: "pacotes", image: "europa", enabled: true, order: 3 },
  { key: "orlando", title: "Orlando", text: "Parques, ingressos, hotéis e transfers organizados dia a dia.", service: "ingressos", image: "parques", enabled: true, order: 4 },
  { key: "parques", title: "Parques e ingressos", text: "Atrações, shows e experiências com datas e horários conferidos.", service: "ingressos", image: "parques", enabled: true, order: 5 },
  { key: "lua-de-mel", title: "Lua de mel", text: "Roteiros românticos com mimos e detalhes combinados antecipadamente.", service: "pacotes", image: "litoral", enabled: true, order: 6 },
  { key: "familia", title: "Viagens em família", text: "Hospedagens e roteiros pensados para crianças e diferentes idades.", service: "pacotes", image: "resort", enabled: true, order: 7 },
  { key: "disney-universal", title: "Disney e Universal", text: "Planejamento completo de parques, filas, refeições e deslocamentos.", service: "ingressos", image: "parques", enabled: true, order: 8 },
  { key: "comandatuba", title: "Comandatuba", text: "Experiência all inclusive no litoral da Bahia, com apoio na programação.", service: "hospedagem", image: "litoral", enabled: true, order: 9 },
];

/**
 * Módulos temáticos de uma agência. `source` permite que um perfil substitua
 * integralmente o conjunto (conteúdo por perfil, não só liga/desliga); sem
 * `source`, os defaults continuam valendo.
 */
export function resolveModules(
  overrides?: Partial<Record<string, boolean>>,
  source?: AgencyModule[],
): AgencyModule[] {
  return (source?.length ? source : DEFAULT_MODULES)
    .map((m) => ({ ...m, enabled: overrides?.[m.key] ?? m.enabled }))
    .filter((m) => m.enabled)
    .sort((a, b) => a.order - b.order);
}

export interface AgencyHighlight {
  title: string;
  text: string;
  service: string;
  cta: string;
  /** Foto horizontal opcional exibida no topo do card editorial. */
  image?: string;
  imageAlt?: string;
}

/* ------------------------------- HERO / BANNERS ------------------------------ */

export interface AgencyHeroSlide {
  kicker?: string;
  imageCredit?: { author: string; source: string; license: string; licenseUrl: string };
  title: string;
  /** `{agency}` is replaced by the agency display name. */
  subtitle: string;
  /** Imagem editorial opcional por slide; ausente preserva o fallback atual. */
  image?: AgencyImageSlot;
  /** Recorte responsivo opcional da foto, resolvido pela apresentação. */
  focalPoint?: "varenna" | "santoriniShip" | "airportTraveler" | "juMagicKingdom" | "bagagemOrlando" | "bagagemPisa" | "amandaRight" | "mundoGrupoFaces" | "mundoPlacas";
  /** Limita a largura do texto quando o assunto principal ocupa a direita. */
  textWidth?: "narrowLeft";
  order: number;
  enabled: boolean;
}

/** Hard limits of the hero carousel: 1 to 5 banners per agency. */
export const HERO_MIN_SLIDES = 1;
export const HERO_MAX_SLIDES = 5;

/**
 * Default banners of the white-label hero. Kept here (single source of truth) so
 * the home component has no hardcoded copy.
 *
 * KNOWN LIMITATION (MVP): there is no admin panel yet to persist per-agency
 * banners; `resolveHeroSlides` already accepts overrides, so a future settings
 * table/panel only needs to feed them in.
 */
export const DEFAULT_HERO_SLIDES: AgencyHeroSlide[] = [
  {
    title: "Sua próxima viagem começa com quem entende de viagem",
    subtitle: "Planejamento completo, atendimento humano e acompanhamento em cada etapa com a {agency}.",
    order: 1,
    enabled: true,
  },
  {
    title: "Roteiros sob medida, do primeiro voo ao último passeio",
    subtitle: "Aéreo, hospedagem, transfers, ingressos e seguro organizados em um só lugar.",
    order: 2,
    enabled: true,
  },
  {
    title: "Solicite seu atendimento personalizado",
    subtitle: "Conte o que você imagina e receba uma proposta clara, com valores e condições.",
    order: 3,
    enabled: true,
  },
];

export interface ResolvedHeroSlide {
  kicker?: string;
  imageCredit?: AgencyHeroSlide["imageCredit"];
  title: string;
  subtitle: string;
  image?: string | null;
  focalPoint?: AgencyHeroSlide["focalPoint"];
  textWidth?: AgencyHeroSlide["textWidth"];
}

/**
 * Resolves the hero slides for one agency: applies optional overrides, keeps the
 * 1–5 range and interpolates the agency name. `coverImageUrl` is the real agency
 * cover when the profile has one (never an invented asset).
 */
export function resolveHeroSlides(
  agencyName: string,
  coverImageUrl?: string | null,
  overrides?: AgencyHeroSlide[],
  fallbackImage?: string | null,
  imageSlots?: Partial<Record<AgencyImageSlot, string>>,
): ResolvedHeroSlide[] {
  const source = (overrides?.length ? overrides : DEFAULT_HERO_SLIDES)
    .filter((s) => s.enabled && s.title.trim())
    .sort((a, b) => a.order - b.order)
    .slice(0, HERO_MAX_SLIDES);

  const list = source.length ? source : DEFAULT_HERO_SLIDES.slice(0, HERO_MIN_SLIDES);

  return list.map((s) => ({
    kicker: s.kicker,
    imageCredit: s.imageCredit,
    title: s.title.replace(/\{agency\}/g, agencyName),
    subtitle: s.subtitle.replace(/\{agency\}/g, agencyName),
    image: (s.image ? imageSlots?.[s.image] : undefined) ?? coverImageUrl ?? fallbackImage ?? null,
    focalPoint: s.focalPoint,
    textWidth: s.textWidth,
  }));
}

export const DEFAULT_HIGHLIGHTS: AgencyHighlight[] = [
  { title: "Roteiro sob medida", text: "Você conta a ideia da viagem e recebe uma proposta desenhada para o seu perfil.", service: "pacotes", cta: "Solicitar roteiro" },
  { title: "Aéreo com estratégia", text: "Comparação de rotas, datas e tarifas para encontrar a melhor combinação.", service: "aereo", cta: "Cotar passagens" },
  { title: "Viagem protegida", text: "Seguro adequado ao destino e à duração, explicado antes de contratar.", service: "seguro", cta: "Cotar seguro" },
];

export interface AgencyDifferential {
  title: string;
  text: string;
  /** Semantic icon slot (resolved by the presentation layer, never repeated). */
  icon: "consultivo" | "conferido" | "acompanhamento" | "fornecedores";
  /** Opt-in: round photo replacing the icon. */
  avatar?: { src: string; alt: string };
  /** Opt-in: credentials gallery opened in a modal. */
  gallery?: { label: string; items: { src: string; alt: string }[] };
}

export const DEFAULT_DIFFERENTIALS: AgencyDifferential[] = [
  { title: "Atendimento consultivo", text: "Cada proposta nasce do seu perfil, do seu momento e do seu orçamento.", icon: "consultivo" },
  { title: "Reservas conferidas", text: "Documentos, prazos e coberturas revisados antes de qualquer confirmação.", icon: "conferido" },
  { title: "Acompanhamento na viagem", text: "Suporte no período da viagem, com todos os dados sempre à mão.", icon: "acompanhamento" },
  { title: "Fornecedores selecionados", text: "Operadoras e serviços escolhidos com critério, não por catálogo.", icon: "fornecedores" },
];

/**
 * Converte caracteres Unicode estilizados (matemáticos negrito/itálico, sans,
 * monoespaçado e fullwidth) de volta para letras e números ASCII, sem alterar
 * acentuação normal nem o conteúdo do texto.
 */
function foldStyledUnicode(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const cp = ch.codePointAt(0)!;
      // Dígitos e letras de largura total.
      if (cp >= 0xff21 && cp <= 0xff3a) return String.fromCharCode(cp - 0xff21 + 65);
      if (cp >= 0xff41 && cp <= 0xff5a) return String.fromCharCode(cp - 0xff41 + 97);
      if (cp >= 0xff10 && cp <= 0xff19) return String.fromCharCode(cp - 0xff10 + 48);
      if (cp < 0x1d400 || cp > 0x1d7ff) return ch;
      // Blocos de dígitos matemáticos (5 variantes de 10 dígitos).
      if (cp >= 0x1d7ce) return String.fromCharCode(((cp - 0x1d7ce) % 10) + 48);
      // Blocos alfabéticos de 52 caracteres (A-Z seguido de a-z).
      const offset = (cp - 0x1d400) % 52;
      return offset < 26
        ? String.fromCharCode(offset + 65)
        : String.fromCharCode(offset - 26 + 97);
    })
    .join("");
}

/**
 * Normaliza texto institucional resolvido do perfil: remove emojis/pictogramas e
 * caracteres Unicode estilizados, preservando integralmente o conteúdo factual.
 */
export function normalizeInstitutionalText(text?: string | null): string {
  if (!text) return "";
  return foldStyledUnicode(text)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/gu, "")
    // Espaços finos/estilizados removidos junto com os pictogramas: recompõe
    // a separação entre número e palavra (ex.: "+15anos" -> "+15 anos").
    .replace(/(\d)(?=[a-zà-ú]{3,})/gi, "$1 ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^[ \t]+|[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* --------------------------- DESTINOS / INSPIRAÇÕES -------------------------- */

export interface AgencyDestination {
  key: string;
  image: AgencyImageSlot;
  title: string;
  label: string;
  text: string;
  service: string;
  /** Link opcional para uma página interna (ex.: circuito); substitui o pedido de proposta. */
  href?: string;
  /** Opt-in: "contain" mostra a foto inteira com texto em área separada (sem cobrir pessoas). */
  imageFit?: "contain";
  /** Foco opcional da foto dentro do recorte do card. */
  imagePosition?: string;
  /** Texto opcional do link quando `href` não é um circuito. */
  ctaLabel?: string;
  enabled: boolean;
  order: number;
}

/**
 * Editorial inspiration cards (NEVER prices or commercial promises). Used for the
 * discovery section and as an elegant fallback while the agency has no published
 * showcase offers.
 */
export const DEFAULT_DESTINATIONS: AgencyDestination[] = [
  { key: "litoral", image: "litoral", label: "Praias", title: "Litoral brasileiro", text: "Do Nordeste ao Sul, com hospedagens escolhidas a dedo.", service: "pacotes", enabled: true, order: 1 },
  { key: "resorts", image: "resort", label: "All inclusive", title: "Resorts e all inclusive", text: "Descanso com tudo incluído e programação para todas as idades.", service: "hospedagem", enabled: true, order: 2 },
  { key: "cruzeiros", image: "cruzeiro", label: "Cruzeiros", title: "Cruzeiros marítimos", text: "Itinerários, cabines e categorias explicados com clareza.", service: "cruzeiros", enabled: true, order: 3 },
  { key: "europa", image: "europa", label: "Multidestinos", title: "Europa e circuitos", text: "Vários destinos em uma viagem, com logística resolvida.", service: "pacotes", enabled: true, order: 4 },
  { key: "parques", image: "parques", label: "Família", title: "Parques e atrações", text: "Ingressos, filas e deslocamentos organizados dia a dia.", service: "ingressos", enabled: true, order: 5 },
];

export function resolveDestinations(
  overrides?: Partial<Record<string, boolean>>,
  source?: AgencyDestination[],
): AgencyDestination[] {
  return (source?.length ? source : DEFAULT_DESTINATIONS)
    .map((d) => ({ ...d, enabled: overrides?.[d.key] ?? d.enabled }))
    .filter((d) => d.enabled)
    .sort((a, b) => a.order - b.order);
}

export const DEFAULT_FAQ = [
  {
    q: "Solicitar um orçamento tem algum custo?",
    a: "Não. A solicitação é gratuita e sem compromisso: você conta o que imagina e recebe uma proposta personalizada para avaliar.",
  },
  {
    q: "Em quanto tempo recebo a resposta?",
    a: "O retorno acontece dentro do horário de atendimento, pelo canal que você escolher no formulário. Pedidos mais complexos podem levar um pouco mais para serem montados com calma.",
  },
  {
    q: "Posso pedir mais de um serviço?",
    a: "Sim. Você pode enviar solicitações diferentes (aéreo, hospedagem, transfer, seguro, entre outros) ou pedir um pacote completo em uma única solicitação.",
  },
  {
    q: "Como acompanho a minha viagem depois de fechar?",
    a: "Tudo fica reunido na Área do Cliente: orçamento, roteiro, carteira de viagem com vouchers e faturas, sempre pelos links enviados pelo seu consultor.",
  },
  {
    q: "Meus dados estão protegidos?",
    a: "Sim. Os dados informados são usados apenas para o atendimento da sua solicitação, conforme a Política de Privacidade.",
  },
];

/* ------------------------------ SEÇÃO B2B / DMC ------------------------------ */

export interface AgencyDmcConfig {
  kicker: string;
  title: string;
  text: string;
  /** Lista de serviços B2B (ícone resolvido pela camada de apresentação). */
  services: { key: string; label: string }[];
  cta: string;
  /** Mensagem enviada ao WhatsApp real da agência (nunca telefone hardcoded). */
  whatsappMessage: string;
  note: string;
  /** Ajustes visuais opcionais e declarativos; o padrão escuro permanece intacto. */
  presentation?: {
    surface?: "dark" | "light";
    imageUrl?: string;
  };
}

/**
 * Conteúdo B2B por hostname. Seção exclusiva: só aparece nos sites white label
 * cujos hostnames estiverem listados aqui (hoje, apenas a 100 Limites Viagens).
 */
export const DMC_BY_HOSTNAME: Record<string, AgencyDmcConfig> = (() => {
  const cemLimites: AgencyDmcConfig = {
    kicker: "TAMBÉM EM PORTUGAL · DMC",
    title: "DMC em Portugal",
    text: "Com a Amanda em Lisboa, a 100 Limites oferece serviços receptivos em Portugal para viajantes e agências parceiras: transfers, passeios, roteiros e apoio local, organizados sob medida para cada grupo.",
    services: [
      { key: "transfers", label: "Transfers privativos" },
      { key: "passeios", label: "Passeios e experiências" },
      { key: "roteiros", label: "Roteiros personalizados" },
      { key: "acompanhamento", label: "Acompanhamento local" },
    ],
    cta: "Conhecer serviços em Portugal",
    whatsappMessage:
      "Olá, Amanda! Gostaria de solicitar um orçamento de serviços da DMC em Portugal.",
    note: "Cuidamos dos seus passageiros em parceria com sua agência, respeitando o relacionamento que você construiu com eles.",
    presentation: {
      surface: "light",
      imageUrl: dmcAcolhimentoLisboa,
    },
  };
  return {
    "100limites.tur.br": cemLimites,
    "www.100limites.tur.br": cemLimites,
  };
})();

/** Config B2B/DMC da agência do hostname atual, ou null quando não habilitada. */
export function resolveDmc(hostname?: string | null): AgencyDmcConfig | null {
  const host = (hostname || "").trim().toLowerCase().replace(/:\d+$/, "");
  return DMC_BY_HOSTNAME[host] ?? null;
}
