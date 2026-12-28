import { CAR_RENTAL_PATH, TRAVEL_INSURANCE_PATH } from "@/lib/agencyServiceLandings";
import { BAGAGEM_DISNEY_MENU } from "@/lib/cruiseShips/disneyAgencyRelease";
import bagagemClubMedVideo from "@/assets/whitelabel/club-med-all-inclusive-ski-vacations.mp4.asset.json";
import { generatorPreviewContext } from "@/lib/siteGeneratorPreviewRegistry";
import exploraMonaco from "@/assets/paraiso/explora-monaco.jpg";
import exploraVideo from "@/assets/paraiso/explora-i-desktop.mp4.asset.json";
import momentFamily from "@/assets/100limites-moment-family.jpg";
import momentHoneymoon from "@/assets/100limites-moment-honeymoon.jpg";
import momentFriends from "@/assets/100limites-moment-friends.jpg";
/**
 * Perfis editoriais dos sites White Label.
 *
 * Separação explícita de responsabilidades:
 *   1. PERFIL (este arquivo) — quais seções existem, em que ordem e com qual conteúdo;
 *   2. TEMA (`agencySiteTheme.ts`) — tokens, fontes, cores e acabamento;
 *   3. DADOS REAIS da agência — sempre vindos do cadastro (`AgencyDomainInfo`).
 *
 * A engine (`AgencySiteHome`) é única e compartilhada: ela consome o perfil
 * resolvido pelo hostname e nunca contém condicionais de domínio no JSX.
 */
import xcaretPanorama from "@/assets/whitelabel/xcaret/xcaret-panorama.webp.asset.json";
import julianaXcaretAtXplor from "@/assets/whitelabel/xcaret/juliana-xplor-sign.webp.asset.json";
import xpertsXcaretBadge from "@/assets/whitelabel/xcaret/xperts-xcaret-badge.webp.asset.json";
import destinosXcaretCover from "@/assets/whitelabel/destinos-xcaret-capa-v3.png.asset.json";
import xcaretSnorkel from "@/assets/whitelabel/xcaret/xcaret-snorkel.webp.asset.json";
import xcaretXoximilco from "@/assets/whitelabel/xcaret/xoximilco.webp.asset.json";
import amandaLariniPerfil from "@/assets/whitelabel/100-limites/amanda-larini-perfil.png.asset.json";
import destinosStorefrontFront from "@/assets/whitelabel/destinos-com-a-ju/storefront-front-v2.png.asset.json";
import {
  type AgencyDestination,
  type AgencyDifferential,
  type AgencyDmcConfig,
  type AgencyHeroSlide,
  type AgencyHighlight,
  type AgencyImageSlot,
  type AgencyModule,
  type AgencySectionKey,
  type AgencySectionOverride,
} from "@/lib/agencySiteConfig";
import { sitelabSectionOverrides } from "@/lib/agencySiteCatalog";
import { EDITORIAL_DMC, EDITORIAL_ROSE } from "@/lib/agencyReferenceProfiles";
import { REQUINTE_PREVIEW_PROFILE, REQUINTE_OFFICIAL_PROFILE } from "@/lib/requinteBriefingPreview";
import { VIAJE_NA_MAGIA_PREVIEW_PROFILE, VIAJE_NA_MAGIA_OFFICIAL_PROFILE, ROTEIROS_DA_TERRA_PREVIEW_PROFILE, RB_TOUR_PREVIEW_PROFILE, JE_VIAGENS_PREVIEW_PROFILE, JE_VIAGENS_OFFICIAL_PROFILE, BLESSING_PREVIEW_PROFILE } from "@/lib/adsBriefingPreview";
import { CHICAGO_PILOT_PATH } from "@/lib/broadway/chicagoRequest";
import { ADS_PREVIEW_PROFILE, DRICA_VIAGENS_PREVIEW_PROFILE, MUNDO_EM_CORES_PREVIEW_PROFILE, VIAJAR_TIRISMO_PREVIEW_PROFILE, BARDELLI_MUNDO_PREVIEW_PROFILE, BARDELLI_IMM_PREVIEW_PROFILE, BARDELLI_PRESENTATION_PROFILE, BARDELLI_OFFICIAL_PROFILE, DRICA_PRESENTATION_PROFILE, DRICA_OFFICIAL_PROFILE, BAGAGEM_NA_MAO_PREVIEW_PROFILE, CURTI_VIAGENS_PREVIEW_PROFILE, CURTI_VIAGENS_OFFICIAL_PROFILE, KARIBU_PREVIEW_PROFILE, ESSYA_CURTI_PREVIEW_PROFILE, ESSYA_OFFICIAL_PROFILE, PRISTUR_PREVIEW_PROFILE, ARENA_PREVIEW_PROFILE, INNOVATI_PREVIEW_PROFILE, SHOPPING_PREVIEW_PROFILE, IMM_OFFICIAL_PROFILE, DREAM_TRIP_PREVIEW_PROFILE } from "@/lib/adsBriefingPreview";

export type AgencySiteProfileKey =
  | "classic"
  | "editorialDmc"
  | "luxuryCurated"
  | "editorialRose"
  | "faeCurated"
  /** Casa Nova Tur — viagens planejadas com acompanhamento (Novo Hamburgo/RS). */
  | "casaNovaCurated"
  /** Essyatur — atendimento próximo, famílias/parques, luxo (São Paulo/SP). */
  | "essyaCurated"
  /** Laboratório visual neutro (SiteLab Base): estrutura editorial, conteúdo demo. */
  | "siteLabBase"
  /** Fixture FICTÍCIA da prévia técnica ADS (ads-email-test-v1), só host sintético. */
  | "adsEmailTestV1"
  /** Rascunho técnico isolado do briefing 14; não vinculado a domínio público. */
  | "mundoEmCoresBriefing14"
  /** Rascunho técnico isolado do briefing 16; não vinculado a domínio público. */
  | "dricaViagensBriefing16"
  | "viajarTirismoBriefing17"
  /** Bardelli Viagens — padrão ouro (São Paulo/SP), prévia em /preview. */
  | "bardelliCurated"
  | "dricaPresentation"
  | "dricaOfficial"
  | "bardelliMundoPreview"
  | "bardelliImmPreview"
  | "bardelliPresentation"
  /** Rascunho técnico isolado do briefing 19 (Bagagem na Mão); sem domínio público. */
  | "bagagemNaMaoBriefing19"
  | "bagagemNaMaoOfficial"
  | "immOfficial"
  /** Rascunho técnico isolado do briefing 20 (Curti Viagens); sem domínio público. */
  | "curtiViagensBriefing20"
  | "curtiViagensOfficial"
  /** Rascunho técnico isolado do briefing 21 (Karibu); sem domínio público, vínculo pendente. */
  | "karibuBriefing21"
  | "karibuOfficial"
  | "bardelliMundoOfficial"
  | "pristurBriefing22"
  | "pristurOfficial"
  | "shoppingBriefing25"
  | "requinteBriefing26"
  /** Requinte Turismo — site oficial em requinteturismo.com.br (modelo padrão). */
  | "requinteOfficial"
  | "dreamTripBriefing13"
  | "viajeNaMagiaBriefing27"
  /** Viaje na Magia — site oficial em viajenamagia.com.br (modelo padrão). */
  | "viajeNaMagiaOfficial"
  | "roteirosDaTerraBriefing28"
  | "rbTourBriefing29"
  | "jeViagensBriefing30"
  | "jeViagensOfficial"
  | "blessingBriefing31"
  | "shoppingOfficial"
  | "arenaBriefing23"
  | "arenaOfficial"
  | "innovatiBriefing24"
  | "innovatiOfficial"
  /** Prévia Essyatur na estrutura da Curti (host sintético). */
  | "essyaCurtiPreview"
  /** Essyatur — site oficial em essyatur.com.br (estrutura da Curti). */
  | "essyaOfficial"
;

/** Seção editorial curta de posicionamento (genérica, reutilizável). */
export interface AgencySignatureContent {
  kicker: string;
  title: string;
  text: string;
  continuation?: { title: string; text: string };
}

/** Associações, selos e credenciais verificadas (nunca inventadas). */
export interface AgencyCredentialsContent {
  kicker: string;
  title: string;
  text: string;
  items: { key: string; name: string; text: string }[];
  /** Opt-in: substitui a lista da coluna direita por um logotipo fornecido pela agência. */
  logo?: "luxpertsForbes";
}

export interface AgencySectionCopy {
  kicker?: string;
  title?: string;
  subtitle?: string;
  cta?: string;
  /**
   * Superfície opcional da seção. Ausente preserva o fundo padrão de marca;
   * "navy" reaproveita o azul editorial já usado na seção de cruzeiros.
   */
  surface?: "navy";
  /** Mantém o título em uma única linha em telas largas. */
  titleSingleLine?: boolean;
  /** Nota curta abaixo do conteúdo da seção. */
  note?: string;
  /** Botão extra ao final da seção (abre a solicitação do serviço indicado). */
  extraCta?: { label: string; service: string };
}


export interface AgencyAuthorityContent {
  /** Cabeçalho decorativo opcional que abre a seção (ex.: "Cruzeiros"). */
  sectionLabel?: string;
  /** Galeria opcional de companhias, exibida após o conteúdo. */
  companies?: { title: string; items: { name: string; logo: string }[] };
  kicker: string;
  title: string;
  paragraphs: string[];
  cta: string;
  service: string;
  image?: AgencyImageSlot;
  /** Vídeo editorial opcional; ausente preserva a imagem compartilhada. */
  video?: "disneyWishCruise" | "legendOfTheSeas" | "mscWorldAmerica" | "norwegianLuna";
  /**
   * Galeria editorial de vídeos (companhia/navio). Quando definida, o media da
   * seção vira galeria navegável com o nome do navio sob o vídeo.
   */
  videos?: { key: string; label: string; video?: "disneyWishCruise" | "legendOfTheSeas" | "mscWorldAmerica" | "norwegianLuna"; image?: AgencyImageSlot }[];
}

export interface AgencyFooterContent {
  description?: string;
  /** Oculta a frase abaixo do logotipo; o horário (se houver) ocupa esse espaço. */
  descriptionHidden?: boolean;
  whatsapp?: string;
  /** Oculta a linha de WhatsApp no rodapé sem afetar os demais canais. */
  whatsappHidden?: boolean;
  /** Texto exibido no link do WhatsApp; sem ele, o número entra no rótulo. */
  whatsappLabel?: string;
  phone?: string;
  /** Esconde a linha de telefone mesmo quando o cadastro da agência tem número. */
  phoneHidden?: boolean;
  email?: string;
  instagram?: string;
  instagramLabel?: string;
  address?: string;
  /** Horário de atendimento exibido abaixo do endereço (opt-in por tenant). */
  hours?: string;
  legalName?: string;
  cnpj?: string;
  /** Exibe a cidade/UF do cadastro quando não há endereço editorial. */
  showLocation?: boolean;
  /** Mantém os itens legais visíveis, mas sem clique (opt-in por tenant). */
  legalLinksDisabled?: boolean;
}


export interface AgencyHeroPresentation {
  kicker?: string;
  cta?: { label: string; service: string };
  /** Respeita quebras explícitas no título sem impor nowrap aos demais slides. */
  preserveTitleLineBreaks?: boolean;
  /** Posicionamento opcional do CTA e da navegação; o padrão permanece inline. */
  actionsPlacement?: "inline" | "right";
  /** Peso do título dos banners; ausente mantém o peso forte compartilhado. */
  titleWeight?: "regular";
  /** Contraste reforçado à esquerda para fotos claras. */
  overlay?: "strongLeft" | "none";
}

export interface AgencySiteNavItem {
  label: string;
  to: string;
  children?: AgencySiteNavItem[];
}

export interface AgencySiteProfile {
  key: AgencySiteProfileKey;
  /** Opt-in for an unconfirmed brand: plain agency name, no invented logo. */
  textualWordmark?: boolean;
  /** Reduz os vãos verticais entre as seções deste perfil. */
  compactSectionSpacing?: boolean;
  /** Alterna o fundo das seções da home: branco, degradê suave, branco… */
  alternateSurfaces?: boolean;
  /** Menu próprio do perfil (substitui o menu padrão quando definido). */
  nav?: AgencySiteNavItem[];
  headerNav?: AgencySiteNavItem[];
  /** Não injeta o Blog automaticamente no menu principal. */
  hideHeaderBlog?: boolean;
  /** Reduz o intervalo entre links quando o menu editorial tem mais itens. */
  navDensity?: "default" | "compact";
  /**
   * Opt-out do link automático "Cruzeiros 26/27" no menu. O default é incluir
   * (nenhum tenant muda); perfis que não vendem a temporada retiram o item.
   */
  cruiseSeasonInNav?: boolean;
  /**
   * Perfil DEMONSTRATIVO (laboratório): libera conteúdo de exemplo em seções
   * normalmente condicionadas a dados reais e ativa a chrome do catálogo.
   * Nenhum tenant real usa esta marcação.
   */
  demo?: boolean;
  /** Full illustrative content, only on an isolated technical presentation. */
  presentation?: boolean;
  visaHome?: boolean;
  /** Ativa/oculta/reordena seções sobre os defaults compartilhados. */
  sections?: Partial<Record<AgencySectionKey, AgencySectionOverride>>;
  /** Conteúdo B2B/DMC do próprio perfil (tenants reais resolvem por hostname). */
  dmc?: AgencyDmcConfig;
  /** Equipe/consultores apresentados na seção "team". */
  team?: { key: string; name: string; role: string; text: string }[];
  /** Depoimentos publicados na seção "testimonials". */
  testimonials?: { key: string; quote: string; author: string; context?: string }[];
  /** Pontos do atendimento humano exibidos na seção "concierge". */
  conciergePoints?: { key: string; title: string; text: string }[];
  hero?: AgencyHeroSlide[];
  /** Apresentação opcional do hero; ausente preserva os fallbacks da engine. */
  heroPresentation?: AgencyHeroPresentation;
  /** Rótulo opcional do WhatsApp no concierge (fallback compartilhado intacto). */
  conciergeWhatsappLabel?: string;
  /** Oculta os botões de ação da seção "concierge" (mantém o conteúdo). */
  hideConciergeActions?: boolean;
  /** Oculta só o botão de WhatsApp do concierge, mantendo a chamada principal. */
  hideConciergeWhatsapp?: boolean;
  /** Oculta o botão de WhatsApp das perguntas frequentes, caindo para a Central. */
  hideFaqWhatsapp?: boolean;


  /** Slot de imagem de fallback do hero (resolvido na apresentação). */
  heroImage?: string;
  destinations?: AgencyDestination[];
  /** Embaralha a ordem das inspirações a cada carregamento (padrão: ordem declarada). */
  randomizeDestinations?: boolean;
  modules?: AgencyModule[];
  /** Optional photo-above/content-below campaign cards; absent preserves overlays. */
  campaignCardPresentation?: "photoAbove";
  /** Replaces the first modules section with a snow catalogue introduction, opt-in only. */
  clubMedSnowHome?: { enabled: boolean; videoUrl: string };
  /** Opt-in: mantém a ordem configurada dos destinos (sem sorteio). */
  destinationsFixedOrder?: boolean;
  /** Opt-in: créditos de fotos licenciadas exibidos uma vez abaixo da galeria de destinos. */
  destinationCredits?: { title: string; author: string; source: string; license: string; licenseUrl: string }[];
  highlights?: AgencyHighlight[];
  differentials?: AgencyDifferential[];
  faq?: { q: string; a: string }[];
  signature?: AgencySignatureContent;
  /** Destaque editorial opt-in de produto parceiro (renderizado após "highlights"). */
  partnerSpotlight?: {
    kicker: string;
    title: string;
    text: string;
    points: string[];
    cta: string;
    url: string;
    image: string;
    imageAlt: string;
    video?: string;
    subtext?: string;
    stats?: { icon: "bed" | "waves" | "dining" | "wine" | "users"; value: string; label: string }[];
    note?: string;
  };
  authority?: AgencyAuthorityContent;
  seo?: { title: string; description: string; canonical?: string };
  reviewsCopy?: { kicker: string; title: string; subtitle: string };
  footer?: AgencyFooterContent;
  credentials?: AgencyCredentialsContent;
  /** Títulos/subtítulos por seção (fallback: textos padrão da engine). */
  copy?: Partial<Record<AgencySectionKey, AgencySectionCopy>>;
  /** Overrides de texto para a Central de Solicitações. */
  requestCenter?: {
    title?: string;
    support?: string;
    notice?: string;
    submitLabel?: string;
    /** Onde o título aparece; o padrão mantém título e apoio dentro do card. */
    titlePlacement?: "inside-card" | "above-card";
  };
  /** Conteúdo institucional da seção "about" quando o perfil define a redação. */
  about?: {
    kicker?: string;
    title?: string;
    /** Linha de apoio opcional, entre o selo e o texto institucional. */
    lead?: string;
    text?: string;
    image?: AgencyImageSlot;
    images?: { src: string; alt: string; position?: string; aspect?: "square" | "landscape" }[];
    /** Texto integral aprovado e apresentado em parágrafos, com os blocos institucionais intactos. */
    fullStory?: {
      title: string;
      paragraphs: string[];
      portrait: { src: string; alt: string };
      values: string[];
      mission: string;
      vision: string;
    };
    /** Opt-in: mural panorâmico navegável (arrastar/setas, em loop) no lugar das fotos. */
    mural?: { src: string; alt: string };
    /** Selo tipográfico factual (ex.: "Desde 1997") com apoio curto. */
    badge?: { value: string; label?: string; weight?: "medium" };
    /** Fatos institucionais confirmados, apresentados separadamente. */
    facts?: string[];
    /** Opt-in: bloco editorial sobre a origem do nome da agência, logo abaixo dos fatos; ausente não renderiza nada. */
    meaning?: { kicker: string; title: string; text: string; closing?: string };
    /** Linha de fechamento do texto institucional (ex.: "Consultoria exclusiva · Experiências sob medida"). */
    tagline?: string;
    /** Personal travel repertoire, informational only; absent renders no strip. */
    visitedDestinations?: { title: string; names: string[]; presentation?: "list" | "flags" };
    /** Oculta o painel de imagem quando não existe retrato real autorizado. */
    media?: "default" | "hidden";
    /** "title": no desktop, a foto começa na linha do título e acompanha a altura do texto. */
    mediaAlign?: "title";
    /** Exibe a cidade/UF do cadastro sob o texto institucional. */
    showLocation?: boolean;
    /** Nome exibido em "Atendimento com"; ausente mantém o nome do cadastro. */
    ownerName?: string;
    /** Credencial oficial confirmada (selo + texto), exibida antes da assinatura. */
    credential?: { src: string; alt: string; title: string; text: string };
  };
  /** Parceiros confirmados da agência, exibidos depois das avaliações. */
  partners?: { name: string; logo: string }[];
  /** Etapas opcionais do atendimento; ausente mantém os quatro textos atuais. */
  conciergeSteps?: string[];
  /** Opt-in: "Como funciona" só com os cards numerados (sem bloco de etapas escuro). */
  conciergeNumberedCards?: boolean;
  /** "Experiência em destaque": quando ativa, ocupa a posição da seção "modules". */
  featuredExperience?: AgencyFeaturedExperience;
  /** Mapa de Resorts do Brasil (opcional): página /resorts-brasil e/ou seção na home. Ausente = desligado. */
  resortsMap?: { enabled: boolean; showOnHome?: boolean };
  /** Textos e link do grupo de WhatsApp do pop-up "Receba novidades" (cadastro do banco tem prioridade). */
  inspirationDialog?: { groupUrl?: string; title?: string; description?: string; submitLabel?: string; notice?: string };
  /** Chamada compacta de consultoria de visto (opcional), logo após os destinos. */
  visaConsult?: { kicker?: string; title: string; text: string; cta: string };
  /** Faixa opcional de redes sociais logo após "Receba novidades". */
  whatsappChannels?: { group: string; contact: string };
  socialStrip?: { title: string; links: { network: "instagram" | "facebook" | "tiktok" | "youtube"; url: string }[] };
  /** Convite direto ao grupo no card editorial (sem formulário intermediário). */
  newsletterDirectGroupUrl?: string;
  /** Opcional: card do grupo de novidades em degradê claro com foto à direita. */
  newsletterMedia?: { src: string; alt: string };
}

export interface AgencyFeaturedImage {
  src: string;
  alt: string;
  position?: string;
  /** "contain" preserva montagens completas; ausente mantém o recorte padrão. */
  fit?: "cover" | "contain";
}
export interface AgencyFeaturedExperience {
  enabled: boolean;
  id?: string;
  kicker?: string;
  title: string;
  description: string;
  mainImage: AgencyFeaturedImage;
  consultantImage?: AgencyFeaturedImage | null;
  badge?: AgencyFeaturedImage | null;
  secondaryImages?: AgencyFeaturedImage[];
  /** Opcional: galeria com troca automática no lugar da imagem principal. */
  gallery?: AgencyFeaturedImage[];
  /** Intervalo da galeria em ms (padrão 6000). */
  galleryIntervalMs?: number;
  /** Opt-in: galeria no formato Stories (barras de progresso no topo). */
  galleryStyle?: "default" | "stories";
  highlights?: string[];
  ctaLabel?: string;
  /** URL da landing; null mantém o botão inativo, sem link fictício. */
  ctaHref?: string | null;
  align?: "left" | "right";
  /**
   * Opt-in por agência: no celular, a foto entra entre o título e os parágrafos
   * (em vez de vir depois deles). No desktop nada muda.
   */
  mobileGalleryAboveText?: boolean;
}

/* ------------------------------ PERFIS ------------------------------ */

const CLASSIC: AgencySiteProfile = { key: "classic" };

const PARAISO_NAV: AgencySiteNavItem[] = [
  { label: "Início", to: "/" },
  {
    label: "Experiências",
    to: "/#destaques",
    children: [
      { label: "Inspirações", to: "/#novidades" },
      { label: "EXPLORA I · Grande Prêmio de Mônaco 2027", to: "/#explora-monaco" },
    ],
  },
  {
    label: "Sobre",
    to: "/#sobre",
    children: [
      { label: "Nossa trajetória", to: "/#sobre" },
      { label: "Credenciais", to: "/#credenciais" },
      { label: "FAQ", to: "/#faq" },
    ],
  },
  { label: "Grupo WhatsApp", to: "https://chat.whatsapp.com/H65S2OtR73Q3PnAGH6sCoT" },
  { label: "Área do Cliente", to: "/area-do-cliente" },
];

/** Paraíso Viagens — curadoria de luxo, sem DMC e sem depoimentos. */
const LUXURY_CURATED: AgencySiteProfile = {
  key: "luxuryCurated",
  newsletterMedia: { src: "/paraiso/aurora-boreal.webp", alt: "Aurora boreal sobre um fiorde nevado, com uma cabana iluminada à margem" },
  // A Paraíso não trabalha a temporada nacional de cruzeiros: sem o item
  // automático "Cruzeiros 26/27" no menu (pedido de Fernando, 18/11/2026).
  cruiseSeasonInNav: false,
  nav: PARAISO_NAV,
  hideHeaderBlog: true,
  headerNav: PARAISO_NAV.flatMap((item) => {
    if (item.to === "/") return [item, { label: "Destaques", to: "/#destinos" }];
    if (item.label === "Experiências") return [{
      ...item,
      label: "Especialidades",
      children: [
        { label: "Destaques", to: "/#destinos" },
        ...(item.children ?? []).filter((child) => child.to === "/#explora-monaco"),
        { label: "Brasil Sofisticado", to: "https://brasil.paraisoviagens.com/" },
      ],
    }];
    if (item.to !== "/#sobre") return [item];
    return [{ ...item, children: item.children?.map((child) =>
      child.to === "/#faq" ? { ...child, label: "Perguntas frequentes" } : child,
    ) }];
  }),
  // Mantém a Central de Solicitações no atendimento; o FAQ tem o campo
  // direto padronizado do site com o WhatsApp público da agência.
  hideConciergeWhatsapp: true,
  partnerSpotlight: {
    kicker: "O NAVIO · EXPLORA JOURNEYS",
    title: "EXPLORA I · Grande Prêmio de Mônaco 2027",
    text: "Viva o fim de semana mais glamouroso da Fórmula 1 a bordo do EXPLORA I, atracado no Porto Hercule, a cerca de 150 metros do F1 Paddock Club, de 2 a 7 de junho de 2027. Vistas panorâmicas do oceano em todas as 456 suítes, entre as mais espaçosas de sua categoria.",
    subtext: "Suítes com janelas do chão ao teto e terraços privativos à beira-mar.",
    points: ["Apenas Suíte", "Suíte com Arquibancada", "Suíte com Paddock Club"],
    stats: [
      { icon: "bed", value: "456", label: "Suítes de frente para o mar" },
      { icon: "waves", value: "5", label: "Piscinas aquecidas" },
      { icon: "dining", value: "6", label: "Restaurantes" },
      { icon: "wine", value: "12", label: "Bares e lounges" },
      { icon: "users", value: "1,25:1", label: "Hóspedes por anfitrião" },
    ],
    cta: "Explorar a experiência Mônaco 2027",
    url: "https://explorajourneysbrasil.com.br/paraisoviagens",
    image: exploraMonaco,
    imageAlt: "Navio EXPLORA I navegando em alto-mar",
    video: exploraVideo.url,
    note: "Página oficial da parceria Explora Journeys Brasil · abre em nova aba.",
  },
  // Rodapé institucional (dados públicos do CNPJ e do site oficial da agência).
  footer: {
    phone: "(48) 3222-8022",
    email: "atendimento@paraisoviagens.com",
    address: "Av. Prof. Othon Gama D’Eça, 900 — Torre 1, sala 803 — Centro — Florianópolis/SC — CEP 88015-240",
    hours: "Atendimento: seg. a qui. das 9h às 18h30 · sex. das 9h às 18h",
    legalName: "Garcez e Paraíso Agência de Turismo Ltda.",
    cnpj: "01.848.030/0001-15",
  },

  sections: {
    dmc: { enabled: false },
    testimonials: { enabled: false },
    team: { enabled: false },
    signature: { enabled: true, order: 1 },
    destinations: { order: 2 },
    // "Coleções de experiências" retirada a pedido da agência.
    modules: { enabled: false, order: 3 },
    highlights: { order: 4 },
    // Vitrine própria "Brasil Sofisticado" logo após "Destaques".
    resorts: { enabled: true, order: 2.5 },
    differentials: { order: 5 },
    about: { order: 6 },
    credentials: { enabled: true, order: 7 },
    // "Viagem personalizada" unificada em "Como cuidamos de cada viagem".
    concierge: { enabled: false, order: 8 },
    faq: { order: 9 },
    newsletter: { order: 10 },
    // Ofertas reais continuam possíveis, mas nunca lideram a página de luxo.
    offers: { order: 11 },
  },
  heroImage: "luxo",
  heroPresentation: {
    kicker: "CURADORIA DE VIAGENS · DESDE 2011",
    cta: { label: "Planejar minha viagem", service: "pacotes" },
    overlay: "strongLeft",
  },
  hero: [
    // Foto enviada pelo dono da agência para o primeiro slide do banner.
    {
      image: "paraisoAmalfi",
      title: "Viagens extraordinárias começam nos detalhes",
      subtitle:
        "Roteiros personalizados, hotéis excepcionais e experiências escolhidas, uma a uma, para a sua forma de viajar.",
      order: 1,
      enabled: true,
    },
    {
      image: "paraisoTanzania",
      title: "O mundo, vivido no seu ritmo",
      subtitle:
        "Das águas cristalinas do Mediterrâneo às paisagens mais remotas: cada jornada nasce de uma curadoria atenta ao seu tempo.",
      order: 2,
      enabled: true,
    },
    {
      image: "paraisoEslovenia",
      title: "Planejamento próximo. Experiências memoráveis.",
      subtitle:
        "Da aurora boreal às praias mais exclusivas: conte o que você imagina e a {agency} desenha cada detalhe.",
      order: 3,
      enabled: true,
    },
  ],
  signature: {
    kicker: "CURADORIA PARAÍSO",
    title: "O verdadeiro luxo está em cada detalhe da viagem.",
    text:
      "Mais do que escolher lugares, criamos conexões entre o seu momento, o seu estilo e experiências que realmente fazem sentido.",
  },
  destinations: [
    { key: "safari", image: "safari", label: "Natureza", title: "Safáris e natureza extraordinária", text: "Botsuana é uma das referências desse repertório: acampamentos com poucas acomodações, guias experientes e encontros que não se repetem.", service: "pacotes", enabled: true, order: 1 },
    { key: "douro", image: "douro", label: "Cultura e gastronomia", title: "Europa com cultura e gastronomia", text: "Do Vale do Douro às cidades históricas: vinhos, mesas memoráveis e um ritmo de viagem pensado com calma.", service: "pacotes", enabled: true, order: 2 },
    { key: "cruzeiros-premium", image: "cruzeiro", label: "Navegação", title: "Cruzeiros premium e expedições", text: "Navios menores, itinerários bem escolhidos e expedições para quem quer ir além do roteiro comum.", service: "cruzeiros", enabled: true, order: 3 },
    { key: "villas", image: "villa", label: "Hospedagem", title: "Hotéis, resorts e villas excepcionais", text: "Endereços selecionados por localização, serviço e atmosfera — não por catálogo.", service: "hospedagem", enabled: true, order: 4 },
    { key: "brasil", image: "brasil", label: "Brasil", title: "Brasil sofisticado", text: "Vilas de praia, pousadas autorais e experiências brasileiras com o mesmo cuidado de uma viagem internacional.", service: "pacotes", enabled: true, order: 5 },
  ],
  modules: [
    { key: "hoteis-villas", title: "Hotéis, resorts e villas", text: "Seleção criteriosa de endereços, com o serviço e a atmosfera conferidos antes de indicar.", service: "hospedagem", image: "villa", enabled: true, order: 1 },
    { key: "safaris", title: "Safáris e natureza", text: "Jornadas de natureza planejadas com parceiros especializados e ritmo confortável.", service: "pacotes", image: "safari", enabled: true, order: 2 },
    { key: "cruzeiros-expedicoes", title: "Cruzeiros premium e expedições", text: "Itinerários, cabines e categorias explicados com transparência.", service: "cruzeiros", image: "cruzeiro", enabled: true, order: 3 },
    { key: "gastronomia", title: "Gastronomia e vinhos", text: "Mesas, vinícolas e experiências que valem uma viagem inteira.", service: "pacotes", image: "gastronomia", enabled: true, order: 4 },
    { key: "celebracoes", title: "Lua de mel e celebrações", text: "Momentos marcantes organizados com discrição e atenção aos detalhes.", service: "pacotes", image: "luademel", enabled: true, order: 5 },
    { key: "familia-conforto", title: "Viagens em família com conforto", text: "Roteiros equilibrados para diferentes idades, sem abrir mão do conforto.", service: "pacotes", image: "brasil", enabled: true, order: 6 },
    { key: "europa-personalizada", title: "Europa personalizada", text: "Cidades, campo e vinhedos combinados no seu tempo.", service: "pacotes", image: "douro", enabled: true, order: 7 },
    { key: "parques-orlando", title: "Parques e Orlando", text: "Planejamento completo de parques, ingressos, hotéis e deslocamentos.", service: "ingressos", image: "parques", enabled: true, order: 8 },
  ],
  highlights: [
    { title: "Roteiros desenhados para cada viajante", text: "O ponto de partida é sempre o seu momento, o seu estilo e o tempo que você tem.", service: "pacotes", cta: "Começar a planejar" },
    { title: "Seleção criteriosa de hospedagens", text: "Indicamos endereços que conhecemos ou avaliamos com critério, explicando o porquê de cada escolha.", service: "hospedagem", cta: "Falar sobre hospedagem" },
    { title: "Parceiros especializados", text: "Operadoras, receptivos e guias escolhidos pela especialidade em cada destino.", service: "pacotes", cta: "Solicitar proposta" },
  ],
  differentials: [
    { title: "1. Escuta", text: "Uma conversa sobre quem viaja, o tempo disponível, o que você quer viver e o que prefere evitar.", icon: "consultivo" },
    { title: "2. Proposta comentada", text: "Opções de roteiro e hospedagem apresentadas com o porquê de cada escolha, para você decidir com clareza.", icon: "conferido" },
    { title: "3. Reservas e detalhes", text: "Serviços confirmados com os parceiros de cada destino e documentos organizados antes do embarque.", icon: "fornecedores" },
    { title: "4. Acompanhamento", text: "Presença durante a viagem e uma conversa no retorno, para a próxima ser ainda melhor.", icon: "acompanhamento" },
  ],
  about: {
    kicker: "QUEM DESENHA A SUA VIAGEM",
    title: "Uma trajetória construída desde 2011.",
    text:
      "À frente da Paraíso, Mariana e Daniela unem repertório, escuta e cuidado para desenhar viagens personalizadas. Cada proposta passa pelo olhar delas antes de chegar até você.",
    // Foto enviada pelo dono da agência para a seção "Quem desenha a sua viagem".
    image: "paraisoFounders",
    facts: ["Atuação desde 2011", "Atendimento conduzido por Mariana e Daniela", "Integrante da comunidade LUXPERTS"],
    badge: { value: "Desde 2011", label: "Experiência e cuidado em cada etapa." },
  },
  inspirationDialog: {
    groupUrl: "https://chat.whatsapp.com/H65S2OtR73Q3PnAGH6sCoT",
    title: "Entre no grupo de inspirações",
    description: "Preencha seus dados. Ao confirmar, você será direcionado automaticamente para o grupo de WhatsApp da Paraíso Viagens.",
    submitLabel: "Confirmar e entrar no grupo",
    notice: "Ao confirmar, você autoriza o contato da agência e será levado ao grupo de WhatsApp.",
  },
  credentials: {
    kicker: "CREDENCIAIS E CONEXÕES",
    title: "Uma rede que amplia o repertório da curadoria.",
    text:
      "A Paraíso integra a comunidade LUXPERTS, que reúne agências brasileiras selecionadas e conectadas ao turismo de luxo, com acesso a parceiros, treinamentos e hotéis de referência.",
    logo: "luxpertsForbes",
    items: [
      {
        key: "luxperts",
        name: "LUXPERTS",
        // Reconhecimento da COMUNIDADE, nunca endosso individual da agência. Sem selo até haver autorização.
        text: "Comunidade de agências brasileiras de turismo de luxo. A comunidade LUXPERTS é reconhecida como “Endorsed by Forbes Travel Guide”; o reconhecimento é da comunidade, não uma certificação individual da Paraíso.",
      },
    ],
  },
  conciergeSteps: [
    "Escolha o serviço na Central de Solicitações",
    "Conte destino, datas e quem viaja",
    "Receba uma proposta comentada",
    "Decida com calma e siga acompanhado",
  ],
  faq: [
    {
      q: "O que torna uma viagem personalizada?",
      a: "A viagem parte do seu contexto: quem viaja, quanto tempo tem, o que quer viver e o que prefere evitar. A partir disso desenhamos roteiro, hospedagens e experiências, explicando cada escolha.",
    },
    {
      q: "A Paraíso também organiza viagens em família e resorts?",
      a: "Sim. Além de roteiros autorais, planejamos viagens em família, resorts e destinos tradicionais, sempre com o mesmo critério de seleção e acompanhamento.",
    },
    {
      q: "É possível solicitar apenas aéreo ou hospedagem?",
      a: "Sim. Você pode solicitar um serviço isolado — aéreo, hospedagem, transfer, seguro, ingressos — ou o planejamento completo da viagem.",
    },
    {
      q: "Como funciona o atendimento e o acompanhamento?",
      a: "Você envia a sua solicitação pela Central, conversamos para entender os detalhes e apresentamos uma proposta clara. Confirmada a viagem, seguimos acompanhando antes, durante e depois.",
    },
    {
      q: "Qual é o horário de atendimento da Paraíso?",
      a: "Atendemos de segunda a quinta-feira, das 9h às 18h30, e às sextas-feiras, das 9h às 18h. Solicitações enviadas à noite, aos fins de semana ou feriados são respondidas a partir do dia útil seguinte.",
    },
    {
      q: "Como começo a planejar?",
      a: "Basta enviar uma solicitação pela Central ou falar pelo WhatsApp com o que você já imagina. A partir daí conduzimos o planejamento com você.",
    },
  ],
  copy: {
    destinations: {
      title: "Inspirações para viajar além do óbvio",
      subtitle:
        "Referências editoriais que guiam a nossa curadoria. Escolha uma e conversamos sobre como ela pode virar a sua viagem.",
    },
    modules: {
      kicker: "INSPIRAÇÃO",
      title: "Coleções de experiências",
      subtitle: "Oito maneiras de viajar que acompanhamos de perto. Escolha a que mais conversa com o seu momento.",
    },
    highlights: {
      kicker: "EXPERTISE",
      title: "A curadoria Paraíso",
      subtitle: "O que nos orienta ao escolher cada roteiro, hotel e parceiro.",
    },
    differentials: {
      kicker: "PROCESSO",
      title: "Como cuidamos de cada viagem",
      subtitle: "Quatro etapas, do primeiro contato ao retorno para casa.",
      note: "Conte-nos o que você imagina: escolha o serviço na Central de Solicitações e a Paraíso retorna com uma proposta comentada.",
      extraCta: { label: "Começar pela Central de Solicitações", service: "pacotes" },
    },
    concierge: {
      kicker: "VIAGEM PERSONALIZADA",
      title: "Comece pela Central de Solicitações",
      subtitle:
        "Escolha o serviço — viagem completa, hospedagem, aéreo, cruzeiro e outros — e conte o que imagina. A Paraíso retorna com uma proposta comentada.",
      cta: "Abrir a Central de Solicitações",
    },
    newsletter: {
      kicker: "GRUPO DE INSPIRAÇÕES NO WHATSAPP",
      title: "Receba inspirações para a sua próxima viagem",
      subtitle:
        "Informe seu nome, WhatsApp e e-mail. Depois de enviar, você será direcionado para o grupo de WhatsApp da Paraíso Viagens, onde compartilhamos destinos, experiências e oportunidades selecionadas.",
      cta: "Quero entrar no grupo",
    },
    faq: {
      title: "Perguntas frequentes",
    },
  },
};

/**
 * Preset ESTRUTURAL compartilhado da família "curadoria sob medida": mesma
 * ordem de seções, densidade e tipos de módulos, sem conteúdo de marca.
 * Reutilizado por tenants editoriais (Faé) e pelo laboratório (SiteLab Base).
 */
const CURATED_SECTIONS: NonNullable<AgencySiteProfile["sections"]> = {
  dmc: { enabled: false },
  testimonials: { enabled: false },
  team: { enabled: false },
  credentials: { enabled: false },
  signature: { enabled: true, order: 1 },
  destinations: { order: 2 },
  modules: { order: 3 },
  highlights: { order: 4 },
  differentials: { order: 5 },
  about: { order: 6 },
  concierge: { order: 7 },
  faq: { order: 8 },
  newsletter: { order: 9 },
  offers: { order: 10 },
};

/**
 * Faé Viagens — viagens sob medida com curadoria humana. Sem DMC, depoimentos,
 * equipe ou credenciais (nada é inventado): apenas conteúdo factual da marca.
 */
const FAE_CURATED: AgencySiteProfile = {
  key: "faeCurated",
  sections: { ...CURATED_SECTIONS },
  heroImage: "fae",

  hero: [
    {
      title: "Viagens sob medida, planejadas com cuidado",
      subtitle:
        "Roteiros autênticos, experiências escolhidas a dedo e atendimento próximo do primeiro contato ao retorno.",
      order: 1,
      enabled: true,
    },
    {
      title: "Curadoria humana, do início ao fim",
      subtitle:
        "Conversamos, entendemos o seu momento e desenhamos a viagem que combina com você — sem pacote pronto.",
      order: 2,
      enabled: true,
    },
    {
      title: "Experiência e confiança desde 2003",
      subtitle:
        "Uma trajetória construída viagem por viagem, com planejamento atento e acompanhamento em cada etapa.",
      order: 3,
      enabled: true,
    },
  ],
  signature: {
    kicker: "CURADORIA FAÉ",
    title: "Cada viagem começa por uma boa conversa.",
    text:
      "Entender quem viaja é o que permite escolher os destinos, as hospedagens e o ritmo certos. É esse cuidado que transforma um roteiro em uma experiência.",
  },
  destinations: [
    { key: "europa-cultural", image: "europa", label: "Cultura", title: "Europa com tempo para viver", text: "Cidades históricas, museus, vilas e estradas cênicas combinadas no seu ritmo, com deslocamentos bem pensados.", service: "pacotes", enabled: true, order: 1 },
    { key: "norte-africa", image: "norteafrica", label: "Culturas", title: "Norte da África e culturas milenares", text: "Medinas, deserto e tradições vivas em roteiros conduzidos por parceiros locais experientes.", service: "pacotes", enabled: true, order: 2 },
    { key: "escandinavia", image: "escandinavia", label: "Natureza", title: "Escandinávia e paisagens do Norte", text: "Fiordes, auroras e cidades tranquilas para quem busca natureza com conforto e boa logística.", service: "pacotes", enabled: true, order: 3 },
    { key: "gastronomia-vinhos", image: "gastronomia", label: "Gastronomia", title: "Gastronomia e vinhos", text: "Mesas, mercados e vinícolas escolhidos como parte do roteiro — não como passeio avulso.", service: "pacotes", enabled: true, order: 4 },
    { key: "brasil-autentico", image: "brasil", label: "Brasil", title: "Brasil autêntico", text: "Praias, serras e vilas brasileiras planejadas com o mesmo critério de uma viagem internacional.", service: "pacotes", enabled: true, order: 5 },
  ],
  modules: [
    { key: "roteiros-sob-medida", title: "Roteiros sob medida", text: "Do primeiro rascunho ao roteiro final: cada escolha é explicada e ajustada com você.", service: "pacotes", image: "europa", enabled: true, order: 1 },
    { key: "grupos-acompanhados", title: "Grupos e viagens acompanhadas", text: "Saídas em grupo com organização cuidadosa, ritmo equilibrado e apoio durante toda a viagem.", service: "pacotes", image: "grupos", enabled: true, order: 2 },
    { key: "cultura-historia", title: "Viagens culturais e históricas", text: "Museus, cidades históricas e experiências locais conduzidas por quem conhece o destino.", service: "pacotes", image: "norteafrica", enabled: true, order: 3 },
    { key: "natureza-paisagens", title: "Natureza e grandes paisagens", text: "Trilhas, fiordes e cenários marcantes com logística bem resolvida.", service: "pacotes", image: "escandinavia", enabled: true, order: 4 },
    { key: "gastronomia", title: "Gastronomia e vinhos", text: "Mesas e vinícolas integradas ao roteiro, com reservas feitas antecipadamente.", service: "pacotes", image: "gastronomia", enabled: true, order: 5 },
    { key: "hospedagem-selecionada", title: "Hospedagens selecionadas", text: "Endereços escolhidos por localização, serviço e atmosfera — com o porquê de cada indicação.", service: "hospedagem", image: "villa", enabled: true, order: 6 },
    { key: "aereo-seguro", title: "Aéreo e seguro viagem", text: "Rotas, conexões e coberturas explicadas com transparência antes de decidir.", service: "aereo", image: "litoral", enabled: true, order: 7 },
    { key: "cruzeiros", title: "Cruzeiros", text: "Itinerários, cabines e categorias comparados de forma clara.", service: "cruzeiros", image: "cruzeiro", enabled: true, order: 8 },
  ],
  highlights: [
    { title: "Roteiros desenhados para cada viajante", text: "A viagem nasce da conversa: seu tempo, seu ritmo e o que você quer viver.", service: "pacotes", cta: "Começar a planejar" },
    { title: "Seleção criteriosa de hospedagens", text: "Indicamos endereços com critério e explicamos cada escolha antes de você decidir.", service: "hospedagem", cta: "Falar sobre hospedagem" },
    { title: "Parceiros especializados", text: "Operadoras, receptivos e guias escolhidos pela especialidade em cada destino.", service: "pacotes", cta: "Solicitar proposta" },
  ],
  differentials: [
    { title: "Curadoria humana em cada etapa", text: "Nada de roteiro automático: o planejamento é conduzido por pessoas que ouvem você.", icon: "consultivo" },
    { title: "Planejamento conferido nos detalhes", text: "Horários, conexões, traslados e reservas revisados antes da confirmação.", icon: "conferido" },
    { title: "Parceiros locais de confiança", text: "Fornecedores escolhidos pela especialidade no destino, não por volume.", icon: "fornecedores" },
    { title: "Acompanhamento antes, durante e depois", text: "Você tem com quem falar em qualquer momento da viagem.", icon: "acompanhamento" },
  ],
  about: {
    kicker: "QUEM PLANEJA A SUA VIAGEM",
    title: "Uma trajetória construída desde 2003.",
    text:
      "A Faé Viagens é especialista em viagens sob medida: curadoria humana de experiências, roteiros autênticos e atendimento personalizado, com o cuidado de quem acompanha cada etapa da jornada.",
    image: "europa",
    badge: { value: "Desde 2003", label: "Experiência e cuidado em cada viagem." },
  },
  faq: [
    {
      q: "O que é uma viagem sob medida?",
      a: "É uma viagem desenhada a partir do seu contexto: quem viaja, quanto tempo tem, o que quer viver e o que prefere evitar. A partir disso montamos roteiro, hospedagens e experiências, explicando cada escolha.",
    },
    {
      q: "A Faé organiza viagens em grupo?",
      a: "Sim. Além dos roteiros individuais e em família, organizamos grupos e viagens acompanhadas, com ritmo equilibrado e apoio durante todo o percurso.",
    },
    {
      q: "É possível solicitar apenas um serviço, como aéreo ou hospedagem?",
      a: "Sim. Você pode solicitar um serviço isolado — aéreo, hospedagem, transfer, seguro, ingressos — ou o planejamento completo da viagem.",
    },
    {
      q: "Como funciona o atendimento?",
      a: "Você envia a sua solicitação pela Central, conversamos para entender os detalhes e apresentamos uma proposta clara. Confirmada a viagem, seguimos acompanhando antes, durante e depois.",
    },
    {
      q: "Como começo a planejar?",
      a: "Basta enviar uma solicitação pela Central ou falar pelo WhatsApp contando o que você já imagina. A partir daí conduzimos o planejamento com você.",
    },
  ],
  copy: {
    destinations: {
      title: "Inspirações para a sua próxima viagem",
      subtitle:
        "Referências que guiam a nossa curadoria. Escolha uma e conversamos sobre como ela pode virar a sua viagem.",
    },
    modules: {
      title: "Como podemos planejar com você",
      subtitle: "Temas que acompanhamos de perto. Escolha um e conte o que você imagina.",
    },
    highlights: {
      title: "A curadoria Faé",
      subtitle: "Três princípios que orientam cada viagem que desenhamos.",
    },
    differentials: {
      title: "Como cuidamos de cada viagem",
      subtitle: "O que sustenta a experiência, do primeiro contato ao retorno.",
    },
    concierge: {
      kicker: "ATENDIMENTO PERSONALIZADO",
      title: "Um consultor dedicado à sua viagem",
      subtitle:
        "Conversamos, entendemos o seu momento e desenhamos as opções. Você decide com todas as informações à mão.",
      cta: "Planeje sua viagem",
    },
    newsletter: {
      kicker: "INSPIRAÇÕES",
      title: "Receba inspirações de viagem",
      subtitle:
        "Deixe o seu contato e o canal preferido: enviamos ideias de destinos e experiências alinhadas ao seu jeito de viajar.",
      cta: "Quero receber inspirações",
    },
    faq: {
      title: "Perguntas frequentes",
    },
  },
};

/**
 * Casa Nova Tur — atendimento próximo, planejamento sob medida e suporte antes,
 * durante e depois. Sem DMC, depoimentos, equipe ou credenciais: nenhum dado
 * de mercado, número ou parceria é inventado.
 */
const CASA_NOVA_CURATED: AgencySiteProfile = {
  key: "casaNovaCurated",
  sections: { ...CURATED_SECTIONS, offers: { enabled: false } },
  heroImage: "praia",
  hero: [
    {
      title: "A viagem dos seus sonhos começa aqui",
      subtitle:
        "Planejamento personalizado, com segurança nas escolhas e acompanhamento do primeiro contato ao retorno.",
      order: 1,
      enabled: true,
    },
    {
      title: "Cada detalhe planejado com você",
      subtitle:
        "Conversamos para entender o seu momento e organizamos a viagem no seu ritmo, com tudo explicado antes de decidir.",
      order: 2,
      enabled: true,
    },
    {
      title: "Você tem com quem falar em qualquer etapa",
      subtitle:
        "Antes, durante e depois da viagem: atendimento próximo e transparente para viajar tranquilo.",
      order: 3,
      enabled: true,
    },
  ],
  signature: {
    kicker: "CASA NOVA TUR",
    title: "Não vendemos apenas pacotes. Planejamos experiências que marcam histórias.",
    text:
      "O planejamento começa por uma conversa: quem viaja, quando, com quem e o que você quer viver. A partir daí, cada escolha é apresentada com clareza — hospedagem, roteiro, deslocamentos e valores.",
  },
  destinations: [
    { key: "resorts-brasil", image: "resort", label: "Brasil", title: "Resorts no Brasil", text: "Estadias com estrutura completa e programação para todas as idades, escolhidas por localização e serviço.", service: "hospedagem", enabled: true, order: 1 },
    { key: "cruzeiros", image: "cruzeiro", label: "Cruzeiros", title: "Cruzeiros", text: "Itinerários, cabines e categorias comparados de forma clara antes de você decidir.", service: "cruzeiros", enabled: true, order: 2 },
    { key: "orlando-parques", image: "parques", label: "Família", title: "Orlando e parques", text: "Parques, ingressos, hotéis e deslocamentos organizados dia a dia.", service: "ingressos", enabled: true, order: 3 },
    { key: "europa", image: "europa", label: "Internacional", title: "Europa e roteiros internacionais", text: "Cidades, trajetos e hospedagens combinados em um roteiro coerente e no seu ritmo.", service: "pacotes", enabled: true, order: 4 },
    { key: "lua-de-mel", image: "luademel", label: "Casais", title: "Lua de mel", text: "Destinos e experiências pensados para a viagem mais especial do casal.", service: "pacotes", enabled: true, order: 5 },
    { key: "familia", image: "brasil", label: "Família", title: "Viagens em família", text: "Hospedagens e roteiros pensados para crianças e diferentes idades.", service: "pacotes", enabled: true, order: 6 },
  ],
  modules: [
    { key: "nacionais-internacionais", title: "Viagens nacionais e internacionais", text: "Do primeiro rascunho ao roteiro final, com aéreo, hospedagem e traslados integrados.", service: "pacotes", image: "europa", enabled: true, order: 1 },
    { key: "resorts", title: "Resorts e hospedagens", text: "Endereços indicados por localização, estrutura e adequação ao perfil da viagem.", service: "hospedagem", image: "resort", enabled: true, order: 2 },
    { key: "cruzeiros", title: "Cruzeiros", text: "Comparação transparente de itinerários, cabines e o que está incluído.", service: "cruzeiros", image: "cruzeiro", enabled: true, order: 3 },
    { key: "parques-ingressos", title: "Parques e ingressos", text: "Atrações, ingressos e horários conferidos antes da confirmação.", service: "ingressos", image: "parques", enabled: true, order: 4 },
    { key: "roteiros-personalizados", title: "Roteiros personalizados", text: "Viagens desenhadas sob medida, com cada etapa explicada e ajustada com você.", service: "pacotes", image: "litoral", enabled: true, order: 5 },
    { key: "experiencias-especiais", title: "Experiências especiais", text: "Lua de mel, comemorações e datas marcantes planejadas com cuidado.", service: "pacotes", image: "luademel", enabled: true, order: 6 },
    { key: "aereo-seguro", title: "Aéreo e seguro viagem", text: "Rotas, conexões e coberturas apresentadas com transparência.", service: "aereo", image: "brasil", enabled: true, order: 7 },
  ],
  highlights: [
    { title: "Planejamento sob medida", text: "A viagem nasce da conversa: seu tempo, seu ritmo e o que você quer viver.", service: "pacotes", cta: "Começar a planejar" },
    { title: "Escolhas com segurança", text: "Hospedagens, roteiros e serviços conferidos antes de qualquer confirmação.", service: "hospedagem", cta: "Falar sobre hospedagem" },
    { title: "Acompanhamento completo", text: "Suporte antes, durante e depois — sempre com alguém para responder.", service: "pacotes", cta: "Solicitar proposta" },
  ],
  differentials: [
    { title: "Atendimento próximo", text: "Você fala com quem realmente planeja a sua viagem.", icon: "consultivo" },
    { title: "Transparência em cada etapa", text: "Valores, condições e o que está incluído sempre explicados antes de decidir.", icon: "conferido" },
    { title: "Planejamento sob medida", text: "Nada de pacote pronto: o roteiro é construído a partir do seu contexto.", icon: "fornecedores" },
    { title: "Suporte antes, durante e depois", text: "Documentos, vouchers e imprevistos acompanhados em toda a jornada.", icon: "acompanhamento" },
  ],
  about: {
    kicker: "SOBRE A CASA NOVA TUR",
    title: "Viagens planejadas com cuidado, do começo ao fim.",
    text:
      "A Casa Nova Tur organiza viagens nacionais e internacionais, cruzeiros, parques e roteiros personalizados. O atendimento é próximo e transparente: entendemos o que você quer viver, apresentamos as opções com clareza e acompanhamos cada etapa da viagem.",
    image: "resort",
  },
  faq: [
    {
      q: "Como funciona o atendimento?",
      a: "Você envia uma solicitação pela Central ou pelo WhatsApp, conversamos para entender os detalhes e apresentamos uma proposta clara. Confirmada a viagem, seguimos acompanhando antes, durante e depois.",
    },
    {
      q: "Vocês organizam viagens em família?",
      a: "Sim. Hospedagens, roteiros e deslocamentos são pensados para o grupo que viaja, considerando crianças e diferentes idades.",
    },
    {
      q: "É possível solicitar apenas um serviço?",
      a: "Sim. Você pode pedir apenas aéreo, hospedagem, transfer, seguro ou ingressos, ou o planejamento completo da viagem.",
    },
    {
      q: "Como funciona o planejamento de cruzeiros e parques?",
      a: "Comparamos itinerários, cabines, categorias e ingressos, explicando o que está incluído em cada opção antes da decisão.",
    },
    {
      q: "Como começo a planejar?",
      a: "Basta enviar uma solicitação pela Central ou falar pelo WhatsApp contando a ideia inicial da viagem.",
    },
  ],
  copy: {
    destinations: {
      title: "Inspirações para a sua próxima viagem",
      subtitle: "Escolha um tema e conversamos sobre como ele pode virar a sua viagem.",
    },
    modules: {
      title: "Como podemos planejar com você",
      subtitle: "Serviços que acompanhamos de perto, do pedido à volta para casa.",
    },
    highlights: {
      title: "Como planejamos",
      subtitle: "Três princípios que orientam cada viagem que organizamos.",
    },
    differentials: {
      title: "Nossos diferenciais",
      subtitle: "O que sustenta a experiência, do primeiro contato ao retorno.",
    },
    concierge: {
      kicker: "ATENDIMENTO PERSONALIZADO",
      title: "Um consultor dedicado à sua viagem",
      subtitle: "Conversamos, entendemos o seu momento e apresentamos as opções com clareza.",
      cta: "Planeje sua viagem",
    },
    newsletter: {
      kicker: "INSPIRAÇÕES",
      title: "Receba inspirações de viagem",
      subtitle: "Deixe o seu contato e o canal preferido para receber ideias de destinos.",
      cta: "Quero receber inspirações",
    },
    faq: { title: "Perguntas frequentes" },
  },
};

/**
 * SiteLab Base — CATÁLOGO MESTRE do template. Mantém a mesma engine e a mesma
 * linguagem editorial de `CURATED_SECTIONS`, mas liga TODAS as seções do
 * catálogo (`sitelabSectionOverrides`) com conteúdo puramente demonstrativo:
 * nenhum nome, ano de fundação, selo ou alegação factual de agência real.
 */
const SITE_LAB_BASE: AgencySiteProfile = {
  key: "siteLabBase",
  demo: true,
  /** Derivado da fonte única: um item novo no catálogo já aparece aqui. */
  sections: sitelabSectionOverrides(),
  heroImage: "praia",
  hero: [
    {
      title: "Viagens sob medida, planejadas com cuidado",
      subtitle:
        "Modelo de demonstração: roteiros autênticos, experiências selecionadas e atendimento próximo em cada etapa.",
      order: 1,
      enabled: true,
    },
    {
      title: "Curadoria humana, do início ao fim",
      subtitle:
        "Conteúdo de exemplo para avaliar layout, densidade e ritmo das seções deste modelo base.",
      order: 2,
      enabled: true,
    },
    {
      title: "Atendimento próximo em cada etapa",
      subtitle:
        "Texto demonstrativo, sem dados de agência: a marca real substitui este conteúdo na publicação.",
      order: 3,
      enabled: true,
    },
  ],
  signature: {
    kicker: "MODELO BASE",
    title: "Cada viagem começa por uma boa conversa.",
    text:
      "Conteúdo de demonstração usado para validar a linguagem visual do modelo: entender quem viaja orienta destinos, hospedagens e ritmo da viagem.",
  },
  destinations: [
    { key: "europa-cultural", image: "europa", label: "Cultura", title: "Europa com tempo para viver", text: "Exemplo de destino cultural: cidades históricas, museus e estradas cênicas no seu ritmo.", service: "pacotes", enabled: true, order: 1 },
    { key: "litoral-brasil", image: "litoral", label: "Praias", title: "Litoral brasileiro", text: "Exemplo de destino de praia, com hospedagens escolhidas por localização e serviço.", service: "pacotes", enabled: true, order: 2 },
    { key: "escandinavia", image: "escandinavia", label: "Natureza", title: "Paisagens do Norte", text: "Exemplo de destino de natureza: fiordes, auroras e cidades tranquilas com boa logística.", service: "pacotes", enabled: true, order: 3 },
    { key: "gastronomia-vinhos", image: "gastronomia", label: "Gastronomia", title: "Gastronomia e vinhos", text: "Exemplo de tema gastronômico: mesas, mercados e vinícolas integrados ao roteiro.", service: "pacotes", enabled: true, order: 4 },
    { key: "resorts", image: "resort", label: "All inclusive", title: "Resorts e all inclusive", text: "Exemplo de estadia com tudo incluído e programação para diferentes idades.", service: "hospedagem", enabled: true, order: 5 },
  ],
  modules: [
    { key: "roteiros-sob-medida", title: "Roteiros sob medida", text: "Bloco demonstrativo: do primeiro rascunho ao roteiro final, com cada escolha explicada.", service: "pacotes", image: "europa", enabled: true, order: 1 },
    { key: "grupos-acompanhados", title: "Grupos e viagens acompanhadas", text: "Bloco demonstrativo de saídas em grupo, com ritmo equilibrado e apoio na viagem.", service: "pacotes", image: "grupos", enabled: true, order: 2 },
    { key: "cultura-historia", title: "Viagens culturais", text: "Bloco demonstrativo de museus, cidades históricas e experiências locais.", service: "pacotes", image: "norteafrica", enabled: true, order: 3 },
    { key: "natureza-paisagens", title: "Natureza e grandes paisagens", text: "Bloco demonstrativo de trilhas e cenários marcantes com logística resolvida.", service: "pacotes", image: "escandinavia", enabled: true, order: 4 },
    { key: "gastronomia", title: "Gastronomia e vinhos", text: "Bloco demonstrativo de mesas e vinícolas com reservas antecipadas.", service: "pacotes", image: "gastronomia", enabled: true, order: 5 },
    { key: "hospedagem-selecionada", title: "Hospedagens selecionadas", text: "Bloco demonstrativo de endereços escolhidos por localização, serviço e atmosfera.", service: "hospedagem", image: "villa", enabled: true, order: 6 },
    { key: "aereo-seguro", title: "Aéreo e seguro viagem", text: "Bloco demonstrativo de rotas, conexões e coberturas explicadas com transparência.", service: "aereo", image: "litoral", enabled: true, order: 7 },
    { key: "cruzeiros", title: "Cruzeiros", text: "Bloco demonstrativo de itinerários, cabines e categorias apresentados com clareza.", service: "cruzeiros", image: "cruzeiro", enabled: true, order: 8 },
    { key: "resorts", title: "Resorts e all inclusive", text: "Bloco demonstrativo de estadias com tudo incluído e programação para todas as idades.", service: "hospedagem", image: "resort", enabled: true, order: 9 },
    { key: "circuitos", title: "Circuitos e multidestinos", text: "Bloco demonstrativo de vários destinos em uma só viagem, com logística resolvida.", service: "pacotes", image: "europa", enabled: true, order: 10 },
    { key: "orlando-parques", title: "Orlando, parques e ingressos", text: "Bloco demonstrativo de parques, ingressos e deslocamentos organizados dia a dia.", service: "ingressos", image: "parques", enabled: true, order: 11 },
    { key: "lua-de-mel", title: "Lua de mel e celebrações", text: "Bloco demonstrativo de roteiros para datas marcantes, com detalhes combinados antes.", service: "pacotes", image: "luademel", enabled: true, order: 12 },
    { key: "familia", title: "Viagens em família", text: "Bloco demonstrativo de hospedagens e roteiros pensados para diferentes idades.", service: "pacotes", image: "brasil", enabled: true, order: 13 },
  ],
  /* Blocos normalmente condicionados a dados reais — aqui apenas exemplos. */
  dmc: {
    kicker: "EXEMPLO — EXCLUSIVO PARA AGÊNCIAS DE VIAGENS",
    title: "Bloco B2B / DMC de demonstração",
    text:
      "Exemplo de faixa para agências com operação receptiva: serviços locais, apoio a outras agências e coordenação de experiências no destino. O conteúdo real de cada operação substitui este texto.",
    services: [
      { key: "transfers", label: "Transfers privativos (exemplo)" },
      { key: "passeios", label: "Passeios e experiências (exemplo)" },
      { key: "roteiros", label: "Roteiros personalizados (exemplo)" },
      { key: "acompanhamento", label: "Acompanhamento local (exemplo)" },
      { key: "guias", label: "Guias e parceiros (exemplo)" },
      { key: "concierge", label: "Concierge no destino (exemplo)" },
    ],
    cta: "Falar sobre uma parceria",
    whatsappMessage: "Exemplo de mensagem: gostaria de conhecer os serviços B2B deste modelo.",
    note: "Texto demonstrativo: o cliente final continua sendo da agência parceira.",
  },
  credentials: {
    kicker: "CREDENCIAIS E CONEXÕES (EXEMPLO)",
    title: "Espaço para associações, selos e redes reais.",
    text:
      "Exemplo de bloco de credenciais. Em um site publicado, aqui entram apenas associações, certificações e redes verificáveis da agência.",
    items: [
      { key: "associacao", name: "Associação do setor (exemplo)", text: "Espaço para uma associação real da qual a agência participa." },
      { key: "rede", name: "Rede de curadoria (exemplo)", text: "Espaço para comunidades e redes de agências das quais a agência faz parte." },
      { key: "certificacao", name: "Certificação (exemplo)", text: "Espaço para certificações e formações comprovadas da equipe." },
    ],
  },
  team: [
    { key: "consultor-1", name: "Consultor(a) — exemplo", role: "Consultoria de viagens", text: "Espaço para apresentar quem atende o cliente, com especialidades e destinos de referência." },
    { key: "consultor-2", name: "Consultor(a) — exemplo", role: "Roteiros e grupos", text: "Espaço para o segundo integrante da equipe: função, experiência e temas que domina." },
    { key: "consultor-3", name: "Consultor(a) — exemplo", role: "Atendimento e pós-venda", text: "Espaço para quem acompanha documentos, vouchers e o suporte durante a viagem." },
  ],
  testimonials: [
    { key: "dep-1", quote: "Depoimento de exemplo: o planejamento chegou pronto, explicado e sem surpresas.", author: "Cliente (exemplo)", context: "Viagem em família" },
    { key: "dep-2", quote: "Depoimento de exemplo: ter alguém para falar durante a viagem fez toda a diferença.", author: "Cliente (exemplo)", context: "Europa" },
    { key: "dep-3", quote: "Depoimento de exemplo: cada escolha do roteiro foi justificada antes de decidirmos.", author: "Cliente (exemplo)", context: "Lua de mel" },
  ],
  conciergePoints: [
    { key: "escuta", title: "Escuta antes da pesquisa", text: "A conversa vem primeiro: quem viaja, quando, com quem e o que quer viver." },
    { key: "curadoria", title: "Curadoria além do preço", text: "As opções são comparadas por localização, serviço, horários e adequação ao perfil." },
    { key: "planejamento", title: "Planejamento integrado", text: "Aéreo, hospedagem, traslados, ingressos e seguro combinados em um roteiro coerente." },
    { key: "contato", title: "Alguém com quem falar", text: "Um consultor responsável acompanha o antes, o durante e o depois da viagem." },
    { key: "organizacao", title: "Organização na Área do Cliente", text: "Orçamento, roteiro, vouchers e documentos reunidos em um só lugar." },
  ],
  highlights: [
    { title: "Roteiros desenhados para cada viajante", text: "Texto de exemplo: a viagem nasce da conversa — seu tempo, seu ritmo e o que você quer viver.", service: "pacotes", cta: "Começar a planejar" },
    { title: "Seleção criteriosa de hospedagens", text: "Texto de exemplo: endereços indicados com critério e o porquê de cada escolha.", service: "hospedagem", cta: "Falar sobre hospedagem" },
    { title: "Parceiros especializados", text: "Texto de exemplo: operadoras, receptivos e guias escolhidos pela especialidade no destino.", service: "pacotes", cta: "Solicitar proposta" },
  ],
  differentials: [
    { title: "Curadoria humana em cada etapa", text: "Texto de exemplo: planejamento conduzido por pessoas, sem roteiro automático.", icon: "consultivo" },
    { title: "Planejamento conferido nos detalhes", text: "Texto de exemplo: horários, conexões, traslados e reservas revisados antes da confirmação.", icon: "conferido" },
    { title: "Parceiros locais de confiança", text: "Texto de exemplo: fornecedores escolhidos pela especialidade, não por volume.", icon: "fornecedores" },
    { title: "Acompanhamento antes, durante e depois", text: "Texto de exemplo: sempre há com quem falar em qualquer momento da viagem.", icon: "acompanhamento" },
  ],
  about: {
    kicker: "SOBRE ESTE MODELO",
    title: "Um modelo base para viagens sob medida.",
    text:
      "Ambiente de demonstração do modelo editorial: viagens sob medida, curadoria humana e atendimento próximo. Os textos e imagens são de exemplo e serão substituídos pelo conteúdo real de cada agência.",
    image: "europa",
    badge: { value: "Modelo base", label: "Conteúdo de demonstração, sem dados reais." },
  },
  faq: [
    {
      q: "O que é uma viagem sob medida?",
      a: "Resposta de exemplo: é uma viagem desenhada a partir do seu contexto — quem viaja, quanto tempo tem e o que quer viver — com roteiro, hospedagens e experiências explicados.",
    },
    {
      q: "É possível organizar viagens em grupo?",
      a: "Resposta de exemplo: sim, além de roteiros individuais e em família, este modelo prevê grupos e viagens acompanhadas.",
    },
    {
      q: "É possível solicitar apenas um serviço?",
      a: "Resposta de exemplo: sim — aéreo, hospedagem, transfer, seguro ou ingressos isolados, ou o planejamento completo.",
    },
    {
      q: "Como funciona o atendimento?",
      a: "Resposta de exemplo: a solicitação chega pela Central, a conversa detalha o pedido e a proposta é apresentada com clareza.",
    },
    {
      q: "Como começar a planejar?",
      a: "Resposta de exemplo: enviando uma solicitação pela Central ou pelo WhatsApp com a ideia inicial da viagem.",
    },
  ],
  copy: {
    destinations: {
      title: "Inspirações para a sua próxima viagem",
      subtitle:
        "Exemplos de referência para a curadoria. Escolha um e veja como o fluxo de solicitação se comporta.",
    },
    modules: {
      title: "Como podemos planejar com você",
      subtitle: "Temas de demonstração. Escolha um e conte o que você imagina.",
    },
    highlights: {
      title: "Curadoria sob medida",
      subtitle: "Três princípios de exemplo que orientam cada viagem desenhada.",
    },
    differentials: {
      title: "Como cuidamos de cada viagem",
      subtitle: "O que sustenta a experiência, do primeiro contato ao retorno.",
    },
    concierge: {
      kicker: "ATENDIMENTO PERSONALIZADO",
      title: "Um consultor dedicado à sua viagem",
      subtitle:
        "Conteúdo de demonstração: conversamos, entendemos o momento e apresentamos as opções.",
      cta: "Planeje sua viagem",
    },
    newsletter: {
      kicker: "INSPIRAÇÕES",
      title: "Receba inspirações de viagem",
      subtitle:
        "Formulário de demonstração: deixe o contato e o canal preferido para receber ideias de destinos.",
      cta: "Quero receber inspirações",
    },
    faq: {
      title: "Perguntas frequentes",
    },
  },
};

/**
 * Essyatur — conteúdo do briefing oficial. Sem prêmios, números, depoimentos
 * ou certificações: somente o que a agência informou.
 */
const ESSYA_CURATED: AgencySiteProfile = {
  key: "essyaCurated",
  nav: [
    { label: "Início", to: "/" },
    { label: "Sobre a Essyatur", to: "/#sobre" },
    { label: "Experiências", to: "/#destinos" },
    { label: "Serviços", to: "/#campanhas" },
    { label: "Inspirações", to: "/#novidades" },
    { label: "Dúvidas Frequentes", to: "/#faq" },
    { label: "Contato", to: "/#atendimento" },
    { label: "Área do Cliente", to: "/area-do-cliente" },
  ],
  sections: {
    dmc: { enabled: false },
    testimonials: { enabled: false },
    team: { enabled: false },
    credentials: { enabled: false },
    offers: { enabled: false },
    newsletter: { enabled: false },
    signature: { enabled: true, order: 1 },
    about: { order: 2 },
    differentials: { order: 3 },
    destinations: { order: 4 },
    modules: { order: 5 },
    highlights: { order: 6 },
    concierge: { order: 7 },
    faq: { order: 8 },
  },
  heroImage: "praia",
  hero: [
    {
      title: "Viaje com segurança e um roteiro feito para você",
      subtitle:
        "Atendimento próximo e personalizado, com suporte antes, durante e depois da viagem.",
      order: 1,
      enabled: true,
    },
    {
      title: "Orlando, cruzeiros e experiências para toda a família",
      subtitle:
        "Planejamento cuidadoso para famílias com crianças, famílias multigeracionais e casais.",
      order: 2,
      enabled: true,
    },
    {
      title: "Viagens sob medida, do primeiro contato ao retorno",
      subtitle:
        "Você fala direto com quem planeja a sua viagem, pelo WhatsApp.",
      order: 3,
      enabled: true,
    },
  ],
  signature: {
    kicker: "ESSYATUR",
    title: "Atendimento próximo para viagens realmente personalizadas.",
    text:
      "Cada viagem começa por uma conversa: quem viaja, o que desejam viver e o equilíbrio certo entre qualidade e investimento. A partir daí, a Essyatur desenha o roteiro e acompanha cada etapa.",
  },
  about: {
    kicker: "SOBRE A ESSYATUR",
    title: "Cristiane Serro Azul e um atendimento feito por especialistas.",
    text:
      "À frente da Essyatur, Cristiane Serro Azul, sócia administradora, atende pessoalmente os clientes, com os sócios, desde 2020. A vivência frequente nos destinos vendidos e as capacitações especializadas orientam cada indicação. Em qualquer imprevisto, o responsável acompanha o caso até a solução.",
    image: "resort",
    badge: { value: "Desde 2020", label: "Atendimento direto pela proprietária e sócios." },
  },
  differentials: [
    { title: "Atendimento por especialista", text: "Você fala direto com quem planeja a sua viagem, sem intermediários.", icon: "consultivo" },
    { title: "Roteiros realmente personalizados", text: "Cada roteiro nasce do perfil de quem viaja, nunca de um pacote pronto.", icon: "fornecedores" },
    { title: "Curadoria criteriosa", text: "Hotéis, serviços e experiências escolhidos com critério e vivência nos destinos.", icon: "conferido" },
    { title: "Suporte durante toda a viagem", text: "Antes, durante e depois: imprevistos acompanhados até a solução.", icon: "acompanhamento" },
  ],
  destinations: [
    { key: "familias-criancas", image: "parques", label: "Famílias", title: "Famílias com crianças", text: "Parques, hotéis e ritmo de viagem pensados para os pequenos.", service: "pacotes", enabled: true, order: 1 },
    { key: "multigeracionais", image: "resort", label: "Famílias", title: "Famílias multigeracionais", text: "Roteiros confortáveis que funcionam para avós, pais e netos juntos.", service: "pacotes", enabled: true, order: 2 },
    { key: "casais", image: "luademel", label: "Casais", title: "Casais", text: "Viagens a dois, com experiências escolhidas para o momento do casal.", service: "pacotes", enabled: true, order: 3 },
    { key: "luxo-exclusivas", image: "villa", label: "Luxo", title: "Luxo e experiências exclusivas", text: "Hotéis e experiências selecionados para uma viagem memorável.", service: "hospedagem", enabled: true, order: 4 },
  ],
  modules: [
    { key: "orlando", title: "Orlando", text: "Parques, ingressos, hotéis e deslocamentos organizados para a família.", service: "ingressos", image: "parques", enabled: true, order: 1 },
    { key: "cruzeiros", title: "Cruzeiros", text: "Navios, itinerários e cabines comparados com clareza.", service: "cruzeiros", image: "cruzeiro", enabled: true, order: 2 },
    { key: "europa", title: "Europa", text: "Cidades, campo e experiências combinadas no seu ritmo.", service: "pacotes", image: "europa", enabled: true, order: 3 },
    { key: "america-do-sul", title: "América do Sul", text: "Roteiros próximos, com natureza, cultura e gastronomia.", service: "pacotes", image: "douro", enabled: true, order: 4 },
    { key: "caribe-mexico", title: "Caribe e México", text: "Praias e resorts escolhidos para cada perfil de viajante.", service: "hospedagem", image: "litoral", enabled: true, order: 5 },
    { key: "brasil-eua-canada", title: "Brasil, Estados Unidos e Canadá", text: "Destinos nacionais e na América do Norte planejados sob medida.", service: "pacotes", image: "brasil", enabled: true, order: 6 },
  ],
  highlights: [
    { title: "Orlando e famílias", text: "Planejamento completo de parques e hospedagem para aproveitar cada dia com as crianças.", service: "ingressos", cta: "Planejar Orlando" },
    { title: "Cruzeiros", text: "Escolha do navio, do roteiro e da cabine com orientação de especialista.", service: "cruzeiros", cta: "Falar sobre cruzeiros" },
    { title: "Sob medida e experiências exclusivas", text: "Roteiros personalizados com hotéis e experiências de alto padrão.", service: "pacotes", cta: "Solicitar proposta" },
  ],
  conciergePoints: [
    { key: "conversa", title: "1. Conversa inicial", text: "Pelo WhatsApp ou pelo formulário, entendemos quem viaja e o que desejam." },
    { key: "proposta", title: "2. Proposta personalizada", text: "Apresentamos opções equilibrando qualidade e investimento." },
    { key: "suporte", title: "3. Suporte antes, durante e depois", text: "Acompanhamos a viagem inteira e cuidamos de qualquer imprevisto até a solução." },
  ],
  faq: [
    { q: "Como funciona o atendimento?", a: "O atendimento é feito diretamente pela proprietária e sócios, pelo WhatsApp. Entendemos o seu perfil, apresentamos uma proposta personalizada e acompanhamos toda a viagem." },
    { q: "Vocês planejam viagens para famílias com crianças?", a: "Sim. Famílias com crianças e famílias multigeracionais estão entre as especialidades da Essyatur, incluindo Orlando e parques." },
    { q: "E se acontecer um imprevisto durante a viagem?", a: "O responsável pela sua viagem acompanha o caso até a solução. O suporte vale antes, durante e depois da viagem." },
    { q: "Quais destinos vocês atendem?", a: "Orlando, cruzeiros, Europa, América do Sul, Caribe e México, além de Brasil, Estados Unidos e Canadá." },
    { q: "Como começo a planejar?", a: "Envie uma solicitação pelo formulário do site ou fale pelo WhatsApp contando a ideia inicial da viagem." },
  ],
  copy: {
    destinations: { title: "Experiências por perfil", subtitle: "Viagens pensadas para quem viaja com você." },
    modules: { title: "Destinos e serviços", subtitle: "Os destinos e produtos em que a Essyatur é especialista." },
    highlights: { title: "Inspirações", subtitle: "Orlando, cruzeiros e viagens sob medida." },
    differentials: { title: "Por que viajar com a Essyatur", subtitle: "Segurança e suporte em cada etapa." },
    concierge: {
      kicker: "COMO FUNCIONA",
      title: "Suporte antes, durante e depois da viagem",
      subtitle: "Um atendimento próximo, do primeiro contato ao retorno.",
      cta: "Solicitar minha viagem",
    },
    faq: { title: "Dúvidas frequentes" },
  },
};

const PROFILE_BY_HOSTNAME: Record<string, AgencySiteProfileKey> = {
  "arenatravelgroup.com.br": "arenaOfficial",
  "www.arenatravelgroup.com.br": "arenaOfficial",

  "100limites.tur.br": "editorialDmc",
  "www.100limites.tur.br": "editorialDmc",
  "paraisoviagens.com": "luxuryCurated",
  "www.paraisoviagens.com": "luxuryCurated",
  "destinoscomaju.com.br": "editorialRose",
  "www.destinoscomaju.com.br": "editorialRose",
  "faeviagens.com.br": "faeCurated",
  "www.faeviagens.com.br": "faeCurated",
  /** Host sintético do laboratório — nunca aponta para tenants reais. */
  "sitelab.local": "siteLabBase",
  /** Host técnico de prévia da Casa Nova Tur (o domínio real não é vinculado). */
  "casanovatur.demo.local": "casaNovaCurated",
  "essyatur.com.br": "essyaOfficial",
  "www.essyatur.com.br": "essyaOfficial",
  /** Host sintético da prévia ADS — nunca aponta para tenants reais. */
  "ads-email-test-v1.demo.local": "adsEmailTestV1",
  /** Host sintético do rascunho briefing-14 — domínio público ainda não vinculado. */
  "briefing-14-v1.preview.local": "mundoEmCoresBriefing14",
  "omundoemcores.com.br": "mundoEmCoresBriefing14",
  "www.omundoemcores.com.br": "mundoEmCoresBriefing14",
  /** Host sintético do rascunho briefing-16 — domínio público permanece intacto. */
  "briefing-16-v1.preview.local": "dricaViagensBriefing16",
  /** Host sintético do rascunho briefing-17 — vinculação de domínio pendente. */
  "briefing-17-v1.preview.local": "viajarTirismoBriefing17",
  "drica-presentation.preview.local": "dricaPresentation",
  "bardelli-mundo.preview.local": "bardelliMundoPreview",
  "bardelli-imm.preview.local": "bardelliImmPreview",
  "bardelli-presentation.preview.local": "bardelliPresentation",
  /** Host sintético do rascunho briefing-19 — cadastro real sem domínio; nada é vinculado. */
  "briefing-19-v1.preview.local": "bagagemNaMaoBriefing19",
  "bagagemnamao.com.br": "bagagemNaMaoOfficial",
  "www.bagagemnamao.com.br": "bagagemNaMaoOfficial",
  "immturismo.com.br": "immOfficial",
  "www.immturismo.com.br": "immOfficial",
  "imm-passagens-v1.preview.local": "immOfficial",
  /** Host sintético do rascunho briefing-20 — nada é vinculado ao cadastro real. */
  "briefing-20-v1.preview.local": "curtiViagensBriefing20",
  "curtiviagens.com.br": "curtiViagensOfficial",
  "www.curtiviagens.com.br": "curtiViagensOfficial",
  /** Host sintético do rascunho briefing-21 — sem cadastro encontrado por CNPJ; nada vinculado. */
  "briefing-21-v1.preview.local": "karibuBriefing21",
  "kaributurismo.com.br": "karibuOfficial",
  "www.kaributurismo.com.br": "karibuOfficial",
  "briefing-22-v1.preview.local": "pristurBriefing22",
  "pristur.com.br": "pristurOfficial",
  "www.pristur.com.br": "pristurOfficial",
  "briefing-23-v1.preview.local": "arenaBriefing23",
  "briefing-24-v1.preview.local": "innovatiBriefing24",
  "innovati.tur.br": "innovatiOfficial",
  "www.innovati.tur.br": "innovatiOfficial",
  "briefing-25-v1.preview.local": "shoppingBriefing25",
  "briefing-26-v1.preview.local": "requinteBriefing26",
  "requinteturismo.com.br": "requinteOfficial",
  "www.requinteturismo.com.br": "requinteOfficial",
  "briefing-13-v1.preview.local": "dreamTripBriefing13",
  "briefing-27-v1.preview.local": "viajeNaMagiaBriefing27",
  "viajenamagia.com.br": "viajeNaMagiaOfficial",
  "www.viajenamagia.com.br": "viajeNaMagiaOfficial",
  "briefing-28-v1.preview.local": "roteirosDaTerraBriefing28",
  "briefing-29-v1.preview.local": "rbTourBriefing29",
  "briefing-30-v1.preview.local": "jeViagensBriefing30",
  "jeviagens.tur.br": "jeViagensOfficial",
  "www.jeviagens.tur.br": "jeViagensOfficial",
  "briefing-31-v1.preview.local": "blessingBriefing31",
  "shoppingviagens.com.br": "shoppingOfficial",
  "www.shoppingviagens.com.br": "shoppingOfficial",
  "essya-curti-v1.preview.local": "essyaCurtiPreview",
  "dricaviagens.com.br": "dricaOfficial",
  "www.dricaviagens.com.br": "dricaOfficial",
  "bardelliviagens.com.br": "bardelliMundoOfficial",
  "www.bardelliviagens.com.br": "bardelliMundoOfficial",
};

const ELAS_VIAJAM_SPECIALTY: AgencySiteNavItem = { label: "Grupos Elas Viajam 2027", to: "/circuitos/tailandia-2027", children: [
          { label: "Tailândia", to: "/circuitos/tailandia-2027" },
          { label: "Mendoza & Vendimia", to: "/circuitos/mendoza-vendimia-2027" },
          { label: "Egito & Nilo", to: "/circuitos/egito-nilo-2027" },
          { label: "Tunísia", to: "/circuitos/tunisia-2027" },
          { label: "Singapura & Bali", to: "/circuitos/singapura-bali-2027" },
        ] };
// Item compartilhado pelas agências aprovadas; acesso da página é validado por perfil.
const GRUPO_JAPAO_SPECIALTY: AgencySiteNavItem = { label: "Grupo Japão 2027", to: "/circuitos/grupo-japao-2027" };

const PROFILES: Record<AgencySiteProfileKey, AgencySiteProfile> = {
  classic: CLASSIC,
  editorialDmc: EDITORIAL_DMC,
  luxuryCurated: LUXURY_CURATED,
  editorialRose: EDITORIAL_ROSE,
  faeCurated: FAE_CURATED,
  casaNovaCurated: CASA_NOVA_CURATED,
  essyaCurated: ESSYA_CURATED,
  siteLabBase: SITE_LAB_BASE,
  adsEmailTestV1: ADS_PREVIEW_PROFILE,
  mundoEmCoresBriefing14: MUNDO_EM_CORES_PREVIEW_PROFILE,
  dricaViagensBriefing16: DRICA_VIAGENS_PREVIEW_PROFILE,
  viajarTirismoBriefing17: VIAJAR_TIRISMO_PREVIEW_PROFILE,
  bardelliCurated: BARDELLI_OFFICIAL_PROFILE,
  bardelliMundoPreview: BARDELLI_MUNDO_PREVIEW_PROFILE,
  bardelliImmPreview: BARDELLI_IMM_PREVIEW_PROFILE,
  bardelliPresentation: BARDELLI_PRESENTATION_PROFILE,
  dricaPresentation: DRICA_PRESENTATION_PROFILE,
  dricaOfficial: DRICA_OFFICIAL_PROFILE,
  bagagemNaMaoBriefing19: BAGAGEM_NA_MAO_PREVIEW_PROFILE,
  immOfficial: IMM_OFFICIAL_PROFILE,
  bagagemNaMaoOfficial: {
    ...BAGAGEM_NA_MAO_PREVIEW_PROFILE,
    key: "bagagemNaMaoOfficial",
    navDensity: "compact",
    demo: false,
    presentation: false,
    heroPresentation: { ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.heroPresentation, actionsPlacement: "right" },
    hero: [
      { kicker: "ORLANDO EM FAMÍLIA", title: "Mais tempo nos parques. Menos correria entre eles.", subtitle: "Disney, Universal, ingressos e hospedagem no mesmo planejamento, com dias de descanso entre os parques e atenção às idades das crianças.", image: "bagagemOrlandoMarcia", focalPoint: "bagagemOrlando", order: 1, enabled: true },
      { kicker: "DISNEY CRUISE LINE", title: "Dos parques ao navio, sem apertar o roteiro", subtitle: "A Márcia ajuda a escolher navio, cabine e porto de embarque e a encaixar o cruzeiro antes ou depois dos dias em Orlando.", image: "cruzeiroDisneyWish", order: 2, enabled: true },
      { kicker: "EUROPA SOB MEDIDA", title: "A Europa no seu ritmo", subtitle: "Da primeira conversa ao embarque, a Márcia monta seu roteiro pela Europa com você, da escolha das cidades aos dias livres para descobrir cada lugar no seu ritmo.", image: "bagagemPisaHero", focalPoint: "bagagemPisa", order: 3, enabled: true },
    ],
    requestCenter: {
      ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.requestCenter,
      title: "O que você deseja planejar?",
      notice: "Cada proposta é feita sob medida, considerando seu perfil, suas preferências e o ritmo da sua viagem.",
      submitLabel: "Solicitar",
    },
    nav: BAGAGEM_NA_MAO_PREVIEW_PROFILE.nav?.map((item) => item.label === "Especialidades" ? { ...item, to: "/#ingressos-orlando" } : item),
    headerNav: [
      { label: "Início", to: "/" },
      { label: "Destaques", to: "/#destinos" },
      { label: "Especialidades", to: "/#ingressos-orlando", children: [
        { label: "Orlando", to: "/#ingressos-orlando", children: [
          { label: "Disney", to: "/disney" },
          { label: "Guiamento remoto nos parques da Disney", to: "/guiamento-remoto-disney" },
          { label: "Universal", to: "/universal" },
          { label: "Parques e experiências", to: "/#ingressos-orlando" },
        ] },
        { label: "Cruzeiros", to: "/cruzeiros/disney-cruise-line/disney-magic", children: [
          BAGAGEM_DISNEY_MENU,
          { label: "Temporada Brasileira 2026/2027", to: "/#autoridade" },
        ] },
        ELAS_VIAJAM_SPECIALTY,
        GRUPO_JAPAO_SPECIALTY,
        { label: "Resorts no Brasil", to: "/#resorts" },
        { label: "Club Med na Neve", to: "/#campanhas" },
      ] },
      { label: "Locação de carro", to: CAR_RENTAL_PATH },
      { label: "Seguro viagem", to: TRAVEL_INSURANCE_PATH },
      { label: "Blog", to: "/blog" },
      { label: "Sobre", to: "/#sobre", children: [
        { label: "Quem somos", to: "/#sobre" },
        { label: "Perguntas frequentes", to: "/#faq" },
      ] },
    ],
    socialStrip: {
      title: "Siga-nos nas redes",
      links: [
        { network: "instagram", url: "https://www.instagram.com/bagagemnamaoviagens/" },
        { network: "facebook", url: "https://www.facebook.com/bagagemnamao/" },
      ],
    },
    clubMedSnowHome: { enabled: true, videoUrl: bagagemClubMedVideo.url },
    sections: {
      ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.sections,
      flights: { enabled: true, order: -0.5 },
      offers: { enabled: true, order: 0 },
      blog: { enabled: true, order: 0.25 },
      signature: { enabled: false, order: 0.5 },
      destinations: { enabled: true, order: 1 },
      orlando: { enabled: true, order: 1.5 },
      modules: { enabled: true, order: 2.5 },
      authority: { enabled: true, order: 3 },
      resorts: { enabled: true, order: 3.5 },
      newsletter: { enabled: true, order: 100 },
    },
    copy: {
      ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.copy,
      destinations: { title: "Destinos para a sua próxima viagem", subtitle: "Canadá, Europa, resorts, Orlando e cruzeiros escolhidos para o seu jeito de viajar." },
      newsletter: {
        kicker: "NOVIDADES DA BAGAGEM NA MÃO",
        title: "Oportunidades e atendimento pelo WhatsApp",
        subtitle: "Quer acompanhar as novidades da Bagagem na Mão? Confirme seus dados para abrir o grupo no WhatsApp.",
        cta: "Entrar no grupo de oportunidades",
      },
    },
    newsletterMedia: { src: "/bagagem-na-mao/marcia-cruzeiro-disney.webp", alt: "Márcia Baccarini a bordo em um cruzeiro Disney" },
    footer: {
      ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.footer,
      whatsappLabel: "Falar por WhatsApp",
      phoneHidden: true,
      descriptionHidden: true,
    },
    whatsappChannels: undefined,
    inspirationDialog: {
      title: "Grupo de oportunidades da Bagagem na Mão",
      description: "Confirme seus dados e você será direcionado ao grupo da agência no WhatsApp.",
      submitLabel: "Confirmar e abrir o grupo",
      notice: "Ao confirmar, você autoriza a Bagagem na Mão a usar estes dados para registrar seu cadastro e entrar em contato sobre o grupo.",
    },
    authority: BAGAGEM_NA_MAO_PREVIEW_PROFILE.authority && {
      ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.authority,
      companies: EDITORIAL_ROSE.authority?.companies,
    },
    about: {
      ...BAGAGEM_NA_MAO_PREVIEW_PROFILE.about,
      title: "Uma viagem diferente para cada viajante",
      media: "default",
      images: [{
        src: "/bagagem-na-mao/marcia-epcot.webp",
        alt: "Márcia Baccarini no EPCOT, com a esfera da Spaceship Earth ao fundo",
        position: "center 25%",
      }],
    },
    destinations: [...(BAGAGEM_NA_MAO_PREVIEW_PROFILE.destinations ?? []).map((destination) => {
      if (destination.key === "eua-canada") return { ...destination, key: "canada", image: "bagagemCanada" as const, label: "Canadá", title: "Canadá", text: "Combine as Montanhas Rochosas e os lagos de Banff com cidades canadenses em um roteiro sob medida." };
      if (destination.key === "resorts-all-inclusive") return { ...destination, image: "bagagemIberostarWaves" as const, label: "Praia do Forte · Bahia", title: "Iberostar Waves Bahia", text: "Resort all-inclusive à beira-mar na Praia do Forte, para descansar e aproveitar a Bahia em família.", href: "/resorts-brasil/iberostar-bahia", ctaLabel: "Conhecer o resort" };
      if (destination.key === "cruzeiros") return { ...destination, image: "bagagemDisneyCruise" as const, imagePosition: "center 28%" };
      if (destination.key === "europa") return { ...destination, image: "bagagemPisa" as const, imagePosition: "65% 47%" };
      if (destination.key === "parques") return { ...destination, image: "bagagemCasteloCinderela" as const, imagePosition: "center 34%" };
      return destination;
    }), {
      key: "elas-viajam-mendoza", image: "bagagemMendozaVendimia", label: "Grupo Elas Viajam",
      title: "Mendoza & Vendimia", text: "Vinícolas e a Festa da Vendimia em um roteiro em grupo para mulheres aos pés dos Andes.",
      href: "/circuitos/mendoza-vendimia-2027", ctaLabel: "Conhecer o roteiro", service: "pacotes", enabled: true, order: 6,
    }],
    seo: { title: "Bagagem na Mão Viagens", description: "Orlando, Nova York, cruzeiros e viagens em família com planejamento e suporte da Bagagem na Mão Viagens, no Rio de Janeiro." },
  },
  curtiViagensBriefing20: CURTI_VIAGENS_PREVIEW_PROFILE,
  curtiViagensOfficial: CURTI_VIAGENS_OFFICIAL_PROFILE,
  karibuBriefing21: KARIBU_PREVIEW_PROFILE,
  karibuOfficial: {
    ...KARIBU_PREVIEW_PROFILE,
    key: "karibuOfficial",
    demo: false,
    presentation: false,
    seo: { title: "Karibu Viagens e Turismo", description: "Cruzeiros, destinos internacionais e nacionais com planejamento e suporte da Karibu Viagens, em Guarulhos (SP)." },
  },
  bardelliMundoOfficial: {
    ...BARDELLI_MUNDO_PREVIEW_PROFILE,
    key: "bardelliMundoOfficial",
    demo: false,
    presentation: false,
    seo: { ...BARDELLI_OFFICIAL_PROFILE.seo! },
  },
  pristurBriefing22: PRISTUR_PREVIEW_PROFILE,
  pristurOfficial: {
    ...PRISTUR_PREVIEW_PROFILE,
    key: "pristurOfficial",
    demo: false,
    presentation: false,
    footer: { ...PRISTUR_PREVIEW_PROFILE.footer, legalLinksDisabled: false },
    inspirationDialog: { ...PRISTUR_PREVIEW_PROFILE.inspirationDialog, notice: undefined },
    seo: {
      title: "Pristur Viagens | Planejamento de viagens com a Priscila",
      description: "Viagens em família, parques, cruzeiros e resorts com planejamento personalizado e acompanhamento da Pristur Viagens.",
    },
  },
  arenaBriefing23: ARENA_PREVIEW_PROFILE,
  arenaOfficial: {
    ...ARENA_PREVIEW_PROFILE,
    key: "arenaOfficial",
    headerNav: ARENA_PREVIEW_PROFILE.nav,
    demo: false,
    presentation: false,
    seo: { title: "Arena Travel Group", description: "Viagens sob medida para famílias e grupos, resorts, Europa e experiências na neve com a Arena Travel Group." },
  },
  innovatiBriefing24: INNOVATI_PREVIEW_PROFILE,
  innovatiOfficial: {
    ...INNOVATI_PREVIEW_PROFILE,
    key: "innovatiOfficial",
    hero: INNOVATI_PREVIEW_PROFILE.hero?.map((slide) => {
      if (slide.order === 1) return {
        ...slide,
        title: "Disney do jeito da sua família",
        subtitle: "Organize parques, hospedagem e dias de diversão com quem conhece a Disney de perto.",
        image: "immDisneyCastle" as const,
      };
      if (slide.order === 2) return { ...slide, image: "immCruise" as const };
      if (slide.order === 3) return { ...slide, image: "iberostarPraiaDoForte" as const };
      return slide;
    }),
    cruiseSeasonInNav: false,
    demo: false,
    presentation: false,
    sections: {
      ...INNOVATI_PREVIEW_PROFILE.sections,
      signature: { enabled: false },
      highlights: { enabled: false },
      avaliacoes: { enabled: true, order: 10 },
      newsletter: { enabled: true, order: 100 },
      faq: { enabled: true, order: 11 },
    },
    nav: INNOVATI_PREVIEW_PROFILE.nav?.flatMap((item) => {
      if (item.to === "/#assinatura") return [
        { ...item, to: "/#ingressos-orlando", children: [
          { label: "Orlando", to: "/#ingressos-orlando", children: [
            { label: "Disney", to: "/disney" },
            { label: "Universal", to: "/universal" },
            { label: "Ingressos e Parques", to: "/#ingressos-orlando" },
          ] },
          { label: "Resorts no Brasil", to: "/#resorts" },
          { label: "Cruzeiros 26/27", to: "/#autoridade" },
        ] },
        { label: "Visto Americano", to: "/#visto-americano" },
      ];
      if (item.to !== "/#sobre") return [item];
      const children = [...(item.children ?? [])];
      const faq = children.findIndex((child) => child.to === "/#faq");
      children.splice(faq >= 0 ? faq : children.length, 0, { label: "Avaliações no Google", to: "/#avaliacoes" });
      return [{ ...item, children }];
    }),
    copy: {
      ...INNOVATI_PREVIEW_PROFILE.copy,
      newsletter: {
        kicker: "Novidades da Innovati",
        title: "Receba oportunidades de viagem no WhatsApp",
        subtitle: "Entre no grupo da Innovati Travel para acompanhar novidades e oportunidades selecionadas pela agência.",
        cta: "Entrar no grupo",
      },
      destinations: { ...INNOVATI_PREVIEW_PROFILE.copy?.destinations, title: "Escolha a sua próxima viagem", subtitle: "De parques e cruzeiros a resorts e natureza no Brasil. Escolha um destaque para começar a planejar." },
      avaliacoes: { kicker: "Experiências reais", title: "O que dizem os viajantes da Innovati" },
    },
    footer: {
      ...INNOVATI_PREVIEW_PROFILE.footer,
      legalName: "50.665.208 Jussara Nepomuceno dos Santos Beraldes",
      cnpj: "50.665.208/0001-06",
      descriptionHidden: true,
      phoneHidden: true,
      whatsappLabel: "Falar por WhatsApp",
    },
    destinationsFixedOrder: true,
    destinations: [
      { key: "iberostar-waves-bahia", image: "bagagemIberostarWaves", label: "Praia do Forte · Bahia", title: "Iberostar Waves Bahia", text: "Um resort all-inclusive à beira-mar para aproveitar a Praia do Forte em família.", href: "/resorts-brasil/iberostar-bahia", ctaLabel: "Conhecer o resort", service: "hospedagem", enabled: true, order: 1 },
      { key: "disney-cruise-line", image: "cruzeiroDisneyWish", label: "Disney Cruise Line", title: "Cruzeiros Disney", text: "Personagens, espetáculos e diversão em família em alto-mar.", service: "cruzeiros", ctaLabel: "Consultar cruzeiros Disney", enabled: true, order: 2 },
      { key: "serra-gaucha", image: "innovatiGramadoPortico", imagePosition: "50% 48%", label: "Rio Grande do Sul", title: "Serra Gaúcha", text: "Gramado, Canela e passeios no seu ritmo, com tempo para aproveitar a gastronomia da região.", service: "pacotes", ctaLabel: "Consultar roteiro", enabled: true, order: 3 },
      { key: "msc", image: "innovatiMscSeaview", label: "MSC Cruzeiros", title: "Cruzeiros MSC", text: "Conheça o MSC Seaview e descubra o que importa na escolha do navio e da cabine.", href: "/cruzeiros/msc/msc-seaview", ctaLabel: "Conhecer o MSC Seaview", service: "cruzeiros", enabled: true, order: 4 },
      { key: "orlando", image: "orlandoMagicKingdom", label: "Flórida · Estados Unidos", title: "Orlando", text: "Planeje os dias de parque e reserve tempo para descansar em família.", href: "/ingressos-orlando", ctaLabel: "Planejar os parques", service: "ingressos", enabled: true, order: 5 },
      { key: "jalapao", image: "innovatiJalapaoFervedouro", imagePosition: "50% 67%", label: "Natureza · Tocantins", title: "Expedição Jalapão", text: "Dunas, fervedouros e paisagens do Cerrado. Converse com a Innovati sobre as possibilidades de roteiro.", service: "pacotes", ctaLabel: "Consultar roteiro", enabled: true, order: 6 },
    ],
    // The two previously credited Wikimedia photos are no longer used here.
    destinationCredits: undefined,
    about: {
      fullStory: {
        title: "Minha história com as viagens",
        paragraphs: [
          "Meu nome é Jussara, fundadora da Innovati Travel, mas pode me chamar de Ju.",
          "Apaixonada por viagens desde criança, passava horas estudando os mapas nos livros, decorando capitais e nomes de desertos, e me imaginava conhecendo esses lugares.",
          "Quando adolescente, tive a oportunidade de conhecer um pouco mais o mundo do turismo através de uma tia que abriu uma agência de viagens. Naquela época consultar horários de voos e fazer reservas era um trabalho árduo, até poético. Documentos de viagem eram emitidos em papéis especiais e entregues em lindas capas. Tudo feito pessoalmente, recolhendo os documentos em todos os fornecedores e entregando ao cliente, que precisava ter tudo em mãos.",
          "Apesar desta paixão, fui levada para a carreira de tecnologia, para ajudar meu pai que acabava de iniciar um novo negócio. Por mais de 25 anos trabalhei nessa área, flutuando entre atendimento, administração e financeiro, mas sempre que podia viajava e assim mantinha a chama do turismo acesa em meu coração.",
          "Em 2018 tomei coragem e abri minha agência de viagens como segundo negócio. Tão logo comecei veio a pandemia, e meu plano foi engavetado, já que o turismo parou e a empresa de tecnologia seguiu normalmente nesse período, com algumas adaptações para o trabalho em home office e reuniões on-line.",
          "A pandemia passou, e o turismo voltou muito adaptado ao ambiente virtual, o que me fez encerrar o ciclo na tecnologia e abraçar de vez o turismo, dessa vez trazendo um pouco do meu antigo mundo para a nova realidade.",
          "Assim nasceu a Innovati, com a proposta de realizar o sonho de viagem de pessoas de todo o Brasil com um atendimento que mesmo a distância, trata cada detalhe com o cuidado de quem está bem pertinho.",
          "Sou especialista em viagens para Orlando, já que este destino é meu queridinho e tenho na bagagem inúmeras visitas aos parques, conhecendo pessoalmente muito do que Orlando pode oferecer. Também sou apaixonada por futebol americano, incentivada pelo meu marido, o que me faz conhecer muito sobre o esporte, seus times e cidades, e preferir fazer viagens aos Estados Unidos na curta temporada da NFL para ter a oportunidade de assistir aos jogos ao vivo.",
          "Estudar todos os dias e conhecer os destinos de perto, com o olhar crítico de quem procura os detalhes que fazem a diferença na viagem dos clientes. É assim que nos preparamos para entregar a melhor experiência de viagem para você.",
        ],
        portrait: { src: "/innovati-travel/jussara.webp", alt: "Jussara, fundadora da Innovati Travel" },
        values: [
          "Honestidade e transparência acima de tudo",
          "Ouvir os desejos e necessidades do cliente",
          "Cuidado em cada detalhe da jornada do cliente",
          "Oferecer produtos e serviços de qualidade",
          "Fazer parceria com empresas que cuidam do cliente",
        ],
        mission: "Oferecer a melhor experiência de viagem que o cliente possa ter",
        vision: "Que todas as pessoas possam ter a experiência de vivenciar lugares diferentes da sua realidade, ampliando assim sua capacidade de entender o mundo e o lugar onde vive",
      },
    },
    visaHome: true,
    inspirationDialog: {
      title: "Entre no grupo da Innovati",
      description: "Preencha seus dados para acessar o grupo de oportunidades de viagem da Innovati Travel.",
      submitLabel: "Cadastrar e entrar no grupo",
      notice: "Ao confirmar, você autoriza a Innovati Travel a usar seus dados para contato sobre novidades e oportunidades de viagem.",
    },
    partners: [
      { name: "MSC Cruzeiros", logo: "/innovati-travel/parceiros/msc.webp" },
      { name: "RCA Turismo", logo: "/innovati-travel/parceiros/rca.webp" },
      { name: "Cativa Operadora", logo: "/innovati-travel/cativa-operadora.png" },
      { name: "Orinter", logo: "/innovati-travel/parceiros/orinter.webp" },
      { name: "Incomum", logo: "/innovati-travel/parceiros/incomum.webp" },
      { name: "Schultz", logo: "/innovati-travel/parceiros/schultz.webp" },
      { name: "Diversa", logo: "/innovati-travel/parceiros/diversa.webp" },
      { name: "Visual", logo: "/innovati-travel/parceiros/visual.webp" },
      { name: "BestBuy Travel", logo: "/innovati-travel/parceiros/bestbuy.svg" },
    ],
    socialStrip: {
      ...INNOVATI_PREVIEW_PROFILE.socialStrip,
      title: "Acompanhe a Innovati Travel",
      links: [
        { network: "instagram", url: "https://www.instagram.com/innovatitravel/" },
        { network: "facebook", url: "https://www.facebook.com/innovatitravel" },
      ],
    },
    seo: { title: "Innovati Travel", description: "Consultoria personalizada de viagens em família: Orlando, cruzeiros, resorts, Brasil, Estados Unidos e Canadá com a Innovati Travel." },
  },
  shoppingBriefing25: SHOPPING_PREVIEW_PROFILE,
  requinteBriefing26: REQUINTE_PREVIEW_PROFILE,
  requinteOfficial: REQUINTE_OFFICIAL_PROFILE,
  dreamTripBriefing13: DREAM_TRIP_PREVIEW_PROFILE,
  viajeNaMagiaBriefing27: VIAJE_NA_MAGIA_PREVIEW_PROFILE,
  viajeNaMagiaOfficial: VIAJE_NA_MAGIA_OFFICIAL_PROFILE,
  roteirosDaTerraBriefing28: ROTEIROS_DA_TERRA_PREVIEW_PROFILE,
  rbTourBriefing29: RB_TOUR_PREVIEW_PROFILE,
  jeViagensBriefing30: JE_VIAGENS_PREVIEW_PROFILE,
  jeViagensOfficial: JE_VIAGENS_OFFICIAL_PROFILE,
  blessingBriefing31: BLESSING_PREVIEW_PROFILE,
  shoppingOfficial: {
    ...SHOPPING_PREVIEW_PROFILE,
    key: "shoppingOfficial",
    cruiseSeasonInNav: false,
    hideHeaderBlog: true,
    demo: false,
    presentation: false,
    textualWordmark: false,
    hero: [
      { title: "Mais tempo para curtir a Disney", subtitle: "Escolha os parques, os ingressos e a hospedagem que fazem sentido para sua família.", image: "immDisneyCastle", order: 1, enabled: true },
      { title: "Que tal explorar novos destinos pelo mar?", subtitle: "Compare navios, cabines e roteiros para escolher o cruzeiro que combina com a sua viagem.", image: "immCruise", order: 2, enabled: true },
      { title: "Dias de descanso à beira-mar", subtitle: "Encontre no Nordeste um resort com a praia, o lazer e a estrutura que você procura.", image: "iberostarPraiaDoForte", order: 3, enabled: true },
    ],
    sections: {
      ...SHOPPING_PREVIEW_PROFILE.sections,
      modules: { enabled: false },
      orlando: { enabled: true, order: 2.5 },
      newsletter: { enabled: true, order: 100 },
    },
    inspirationDialog: {
      title: "Receba as novidades",
      description: "Escolha e-mail ou WhatsApp para receber novidades e ofertas da Shopping Viagens.",
      submitLabel: "Cadastrar",
      notice: "Você pode pedir à agência para parar de receber as mensagens a qualquer momento.",
    },
    footer: {
      ...SHOPPING_PREVIEW_PROFILE.footer,
      legalName: "Shopping Viagens Ltda",
      cnpj: "05.382.374/0001-32",
      descriptionHidden: true,
      whatsappLabel: "Falar por WhatsApp",
    },
    about: SHOPPING_PREVIEW_PROFILE.about && {
      ...SHOPPING_PREVIEW_PROFILE.about,
      title: "Há mais de duas décadas cuidando dos detalhes da sua viagem",
    },
    destinations: [
      ...(SHOPPING_PREVIEW_PROFILE.destinations ?? []).map((destination) => {
        if (destination.key === "resorts-nordeste") return { ...destination, image: "nordesteResort" as const };
        if (destination.key === "estados-unidos") return { ...destination, image: "curtiNovaYork" as const };
        return destination;
      }),
      { key: "disney", image: "orlandoMagicKingdom", label: "Orlando · Flórida", title: "Disney", text: "Explore os parques do Walt Disney World Resort e descubra o que combina com a sua viagem.", href: "/disney", ctaLabel: "Conhecer a Disney", service: "ingressos", enabled: true, order: 5 },
      { key: "iberostar-waves-bahia", image: "bagagemIberostarWaves", label: "Praia do Forte · Bahia", title: "Iberostar Waves Bahia", text: "Conheça o resort all-inclusive à beira-mar na Praia do Forte.", href: "/resorts-brasil/iberostar-bahia", ctaLabel: "Conhecer o resort", service: "hospedagem", enabled: true, order: 6 },
    ],
    copy: {
      ...SHOPPING_PREVIEW_PROFILE.copy,
      newsletter: {
        kicker: "Novidades da Shopping Viagens",
        title: "Receba as novidades",
        subtitle: "Cadastre-se para receber, de tempos em tempos, novidades e ofertas de viagem pelo canal que você preferir.",
        cta: "Quero receber novidades",
      },
      destinations: {
        ...SHOPPING_PREVIEW_PROFILE.copy?.destinations,
        kicker: "DESTAQUES",
        subtitle: "Andar sem pressa pela Itália, passar o dia na Disney ou trocar o relógio pelo ritmo da praia? Escolha a experiência que mais combina com a sua próxima viagem.",
      },
    },
    nav: [
      { label: "Início", to: "/" },
      { label: "Destaques", to: "/#destinos" },
      { label: "Especialidades", to: "/#ingressos-orlando", children: [
        { label: "Orlando", to: "/#ingressos-orlando", children: [
          { label: "Disney", to: "/disney" },
          { label: "Universal", to: "/universal" },
          { label: "Parques e Ingressos", to: "/#ingressos-orlando" },
        ] },
        { label: "Resorts no Brasil", to: "/#resorts" },
        { label: "Cruzeiros 26/27", to: "/#autoridade" },
      ] },
      { label: "Locação de Carro", to: CAR_RENTAL_PATH },
      { label: "Seguro Viagem", to: TRAVEL_INSURANCE_PATH },
      { label: "Sobre", to: "/#sobre", children: [
        { label: "Quem somos", to: "/#sobre" },
        { label: "Dúvidas frequentes", to: "/#faq" },
      ] },
    ],
    seo: { title: "Shopping Viagens", description: "Viagens sob medida desde 2002: cruzeiros, Itália, resorts no Nordeste, Caribe e Estados Unidos com a Shopping Viagens." },
  },
  essyaCurtiPreview: ESSYA_CURTI_PREVIEW_PROFILE,
  essyaOfficial: ESSYA_OFFICIAL_PROFILE,
};

function normalizeHost(hostname?: string | null): string {
  return (hostname || "").trim().toLowerCase().replace(/:\d+$/, "");
}

export function resolveProfileKey(hostname?: string | null): AgencySiteProfileKey {
  return generatorPreviewContext(hostname)?.profile.key ?? PROFILE_BY_HOSTNAME[normalizeHost(hostname)] ?? "classic";
}

// Aplique somente nos domínios publicados. O perfil-base de briefing é
// reutilizado em outras agências e não deve carregar este menu nem a vitrine.
const MUNDO_EM_CORES_OFFICIAL_PROFILE: AgencySiteProfile = {
  ...MUNDO_EM_CORES_PREVIEW_PROFILE,
  heroPresentation: { ...MUNDO_EM_CORES_PREVIEW_PROFILE.heroPresentation, kicker: "O MUNDO EM CORES · STUDIO DE VIAGENS" },
  about: {
    ...MUNDO_EM_CORES_PREVIEW_PROFILE.about!,
    text: MUNDO_EM_CORES_PREVIEW_PROFILE.about!.text
      ?.replace("Há 29 anos", "Há 30 anos")
      .replace("Xcaret Expert", "Xperts Xcaret"),
    badge: { value: "30 anos", label: "de experiência no turismo" },
  },
  copy: {
    ...MUNDO_EM_CORES_PREVIEW_PROFILE.copy,
    destinations: {
      ...MUNDO_EM_CORES_PREVIEW_PROFILE.copy?.destinations,
      subtitle: "Experiências escolhidas para casais, famílias de várias gerações e grupos de amigos.",
    },
  },
  navDensity: "compact",
  hideHeaderBlog: true,
  nav: [
    { label: "Início", to: "/" },
    { label: "Destaques", to: "/#destinos" },
    { label: "Especialidades", to: "/#ingressos-orlando", children: [
      { label: "Orlando", to: "/#ingressos-orlando", children: [
        { label: "Disney", to: "/disney" },
        { label: "Universal", to: "/universal" },
        { label: "Parques e experiências", to: "/#ingressos-orlando" },
      ] },
      { label: "Cruzeiros", to: "/cruzeiros/disney-cruise-line/disney-magic", children: [
        BAGAGEM_DISNEY_MENU,
        { label: "Temporada Brasileira 2026/2027", to: "/cruzeiros/temporada-brasileira-2026-2027" },
        // Norwegian Cruise Line / Navio Luna entra aqui por withLunaSpecialty.
      ] },
      { label: "Resorts no Brasil", to: "/resorts-brasil" },
      { label: "Club Med na Neve", to: "/club-med-neve" },
      ELAS_VIAJAM_SPECIALTY,
      GRUPO_JAPAO_SPECIALTY,
      { label: "Especialista Xcaret", to: "/xcaret" },
    ] },
    { label: "Locação de Carro", to: CAR_RENTAL_PATH },
    { label: "Seguro Viagem", to: TRAVEL_INSURANCE_PATH },
    ...MUNDO_EM_CORES_PREVIEW_PROFILE.nav!.filter(item => item.label === "Sobre"),
  ],
  sections: {
    ...MUNDO_EM_CORES_PREVIEW_PROFILE.sections,
    destinations: { enabled: true, order: 2 },
    modules: { enabled: true, order: 2.5 },
    flights: { enabled: true, order: 4.25 },
  },
  clubMedSnowHome: { enabled: true, videoUrl: bagagemClubMedVideo.url },
};

/** Perfil editorial completo do hostname (default: `classic`, sem overrides). */
export function resolveSiteProfile(hostname?: string | null): AgencySiteProfile {
  const host = normalizeHost(hostname);
  if (host === "omundoemcores.com.br" || host === "www.omundoemcores.com.br") return MUNDO_EM_CORES_OFFICIAL_PROFILE;
  return generatorPreviewContext(hostname)?.profile ?? PROFILES[resolveProfileKey(hostname)];
}
