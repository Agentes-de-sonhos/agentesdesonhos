import { CAR_RENTAL_PATH, TRAVEL_INSURANCE_PATH } from "@/lib/agencyServiceLandings";
import { DREAM_TRIP_OFFICIAL_HOST, DREAM_TRIP_PREVIEW_HOST } from "@/lib/dreamTripCatalog";
import newsletterWing from "@/assets/whitelabel/mundo-newsletter-wing.jpg.asset.json";
import { BRIEFING_REQUEST_TITLE } from "@/lib/briefingFirstFold";
import { BAGAGEM_DISNEY_MENU } from "@/lib/cruiseShips/disneyAgencyRelease";
import { STANDARD_SECTIONS } from "@/lib/siteStandard";
import { buildGoldStandardProfile } from "@/lib/goldStandardSiteTemplate";
import { deriveTertiaryColor } from "@/lib/brandTheme";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import type { AgencySiteProfile } from "@/lib/agencySiteProfile";

export const DREAM_TRIP_PUBLIC_WHATSAPP = "(47) 99961-8124";
export const DREAM_TRIP_INSTAGRAM_URL = "https://www.instagram.com/dream_trip_viagens/";
export const DREAM_TRIP_FACEBOOK_URL = "https://www.facebook.com/people/Dream-Trip-Viagens/100090011755005/";
export const DREAM_TRIP_PREVIEW_JOB_ID = "briefing-13-v1";
export { DREAM_TRIP_PREVIEW_HOST };
export const DREAM_TRIP_PREVIEW_PATH = `/ads-briefing-preview/${DREAM_TRIP_PREVIEW_JOB_ID}`;
const name = "Dream Trip Viagens";

export const DREAM_TRIP_PREVIEW_INFO: AgencyDomainInfo = {
  user_id: "00000000-0000-0000-0000-00000000ad13",
  agency_slug: "", public_slug: null, hostname: DREAM_TRIP_PREVIEW_HOST, is_primary: false,
  agency_name: name, owner_name: "Lucas Barbosa", logo_url: "/dream-trip/logo.png", cover_image_url: null,
  primary_color: "#691446", secondary_color: "#E8520F", tertiary_color: deriveTertiaryColor("#691446"),
  secondary_auto: false, tertiary_auto: false, on_secondary_color: "#210716",
  phone: null, city: "Canoinhas", state: "SC", bio: null, cnpj: null, whatsapp_group_url: null,
};

export function buildDreamTripPreview(imm: AgencySiteProfile, live = false): AgencySiteProfile {
  return buildGoldStandardProfile("dreamTripBriefing13", {
    presentation: !live, demo: false, textualWordmark: false,
    navDensity: imm.navDensity, hideHeaderBlog: true,
    alternateSurfaces: true, compactSectionSpacing: true, destinationsFixedOrder: true,
    featuredExperience: undefined, dmc: undefined, credentials: undefined, team: undefined,
    testimonials: undefined, visaHome: true, inspirationDialog: undefined,
    newsletterMedia: { src: newsletterWing.url, alt: "Asa de avião vista da janela durante o voo" },
    sections: {
      ...STANDARD_SECTIONS, flights: false, offers: false, blog: false, dmc: false,
      signature: false, highlights: false, modules: false, orlando: { enabled: true, order: 1 },
      destinations: { enabled: true, order: 2 }, resorts: { enabled: true, order: 3 },
      authority: { enabled: true, order: 4 }, team: false, credentials: false,
      avaliacoes: false, testimonials: false, newsletter: { enabled: true, order: 99 },
    },
    cruiseSeasonInNav: false,
    nav: [
      { label: "Início", to: "/" },
      { label: "Destaques", to: "/#destinos" },
      { label: "Especialidades", to: "/#ingressos-orlando", children: [
        { label: "Orlando", to: "/#ingressos-orlando", children: [
          { label: "Disney", to: "/disney" },
          { label: "Universal", to: "/universal" },
          { label: "Parques e experiências", to: "/#ingressos-orlando" },
        ] },
        { label: "Cruzeiros", to: "/#autoridade", children: [
          BAGAGEM_DISNEY_MENU,
          { label: "Temporada Brasileira 26/27", to: "/cruzeiros/temporada-brasileira-2026-2027" },
        ] },
        { label: "Resorts no Brasil", to: "/resorts-brasil" },
      ] },
      { label: "Seguro viagem", to: TRAVEL_INSURANCE_PATH },
      { label: "Locação de carro", to: CAR_RENTAL_PATH },
      { label: "Sobre", to: "/#sobre", children: [
        { label: "Quem somos", to: "/#sobre" },
        { label: "Como funciona", to: "/#atendimento" },
        { label: "Depoimentos de clientes", to: "/depoimentos" },
        { label: "Perguntas frequentes", to: "/#faq" },
      ] },
    ],
    heroImage: "dreamTripBannerPorto",
    heroPresentation: { overlay: imm.heroPresentation?.overlay ?? "strongLeft", titleWeight: "regular", kicker: "CANOINHAS · SC" },
    hero: [
      { order: 1, enabled: true, image: "dreamTripBannerPorto", kicker: "PORTO DE GALINHAS E MACEIÓ",
        title: "Viajar não é luxo, é planejamento.",
        subtitle: "Escolha as datas certas e planeje dias de mar que caibam no seu orçamento." },
      { order: 2, enabled: true, image: "dreamTripBannerMiami", kicker: "MIAMI",
        title: "Miami vai além das compras.",
        subtitle: "Entre praias, arte de rua e bons lugares para comer, descubra uma Miami com a sua cara." },
      { order: 3, enabled: true, image: "dreamTripBannerSaona", kicker: "PUNTA CANA",
        title: "O Caribe pede dias sem pressa.",
        subtitle: "Escolha seu resort em Punta Cana e reserve um dia para conhecer a Ilha Saona." },
    ],
    destinations: [
      { key: "porto-galinhas", label: "PERNAMBUCO", title: "Porto de Galinhas", text: "Piscinas naturais, dias de praia e hospedagens para o ritmo da sua família.", image: "dreamTripPorto", service: "pacotes", enabled: true, order: 1 },
      { key: "natal", label: "RIO GRANDE DO NORTE", title: "Natal", text: "Uma base para combinar dunas, praias e passeios com tempo para descansar.", image: "dreamTripNatal", service: "pacotes", enabled: true, order: 2 },
      { key: "rio-de-janeiro", label: "RIO DE JANEIRO", title: "Rio de Janeiro", text: "Combine praia, paisagem e passeios urbanos de acordo com os dias da sua viagem.", image: "dreamTripRio", service: "pacotes", enabled: true, order: 3 },
      { key: "buenos-aires", label: "ARGENTINA", title: "Buenos Aires", text: "Bairros para caminhar, cafés, gastronomia e experiências para uma viagem a dois.", image: "dreamTripBuenosAires", service: "pacotes", enabled: true, order: 4 },
      { key: "santiago", label: "CHILE", title: "Santiago", text: "Cidade, vinícolas e Andes: escolha os passeios conforme a estação e o tempo disponível.", image: "dreamTripSantiago", service: "pacotes", enabled: true, order: 5 },
      { key: "caribe-mexico", label: "CARIBE E MÉXICO", title: "Caribe e México", text: "Compare praias, resorts e experiências para férias em família ou lua de mel.", image: "dreamTripCancun", service: "pacotes", enabled: true, order: 6 },
    ],
    authority: {
      kicker: "CRUZEIROS", sectionLabel: "Cruzeiros", title: "Descubra o próximo destino pelo mar",
      paragraphs: [
        "Compare navios, roteiros e épocas do ano antes de escolher seu próximo cruzeiro.",
        "A Dream Trip ajuda você a decidir onde embarcar e qual experiência combina com quem vai viajar.",
      ],
      cta: "Planejar meu cruzeiro", service: "cruzeiros", image: "cruzeiro",
    },
    about: {
      kicker: "QUEM SOMOS", title: "A Dream Trip nasceu de uma viagem a Maragogi",
      ownerName: "Lucas Barbosa", media: "hidden", showLocation: true,
      badge: { value: "Desde 2020", label: name },
      text: "Em uma viagem a Maragogi, Lucas e Paloma sentiram falta de ter alguém por perto para orientar as escolhas e simplificar os preparativos. Em 2020, essa experiência deu origem à Dream Trip Viagens, uma agência de Canoinhas (SC) que faz do atendimento próximo o ponto de partida de cada roteiro.\n\nA gente começa ouvindo: quem vai viajar, o que você sonha conhecer e como gosta de aproveitar o tempo. A partir daí, montamos um roteiro sob medida, no Brasil ou no exterior, e comparamos datas, rotas e tarifas para encontrar passagens que façam sentido para a sua viagem e para o seu orçamento.\n\nVocê conta com um consultor dedicado antes, durante e depois da viagem. É alguém que conhece seu roteiro e está por perto quando você precisa ajustar um plano ou tirar uma dúvida.",
      tagline: "Para nós, viajar não é só sobre destinos. É sobre experiências, pessoas e histórias.",
    },
    differentials: [
      { title: "Um consultor do começo ao fim", text: "Fale com quem conhece seu roteiro e acompanha as decisões ao longo da viagem.", icon: "consultivo" },
      { title: "Curadoria de hotéis e experiências", text: "Compare localização, estrutura, horários e o custo total antes de decidir.", icon: "conferido" },
      { title: "Planejamento sob medida", text: "Ideal para famílias, casais e quem quer montar uma lua de mel sem um roteiro engessado.", icon: "fornecedores" },
      { title: "Suporte durante a viagem", text: "Se surgir um imprevisto, a equipe ajuda a avaliar alternativas e acompanha a tratativa.", icon: "acompanhamento" },
    ],
    conciergeNumberedCards: true,
    conciergePoints: [
      { key: "conversa", title: "Conte quem vai viajar", text: "Datas, perfil, preferências e o orçamento que você tem em mente." },
      { key: "proposta", title: "Compare os caminhos", text: "Ajuste voos, hotéis e passeios com seu consultor antes de reservar." },
      { key: "embarque", title: "Prepare a viagem", text: "Receba orientações de embarque e revise a documentação e os serviços combinados." },
      { key: "retorno", title: "Conte com a equipe", text: "Tenha apoio durante a viagem e mantenha o contato após a volta." },
    ],
    hideConciergeWhatsapp: true,
    requestCenter: { title: BRIEFING_REQUEST_TITLE, support: "Escolha o serviço e conte o que você tem em mente.", notice: live ? undefined : "Prévia para revisão: nenhuma solicitação é enviada.", submitLabel: "Solicitar", titlePlacement: "above-card" },
    faq: [
      { q: "Vocês fazem pacotes nacionais e internacionais?", a: "Sim. A proposta pode combinar voos, hospedagem e experiências conforme o roteiro e o seu orçamento." },
      { q: "Ainda não escolhi as datas. Posso conversar com vocês?", a: "Sim. A consultoria ajuda a comparar datas, temporadas e possibilidades antes de fechar a viagem." },
      { q: "Dá para planejar Orlando com crianças ou uma lua de mel?", a: "Sim. O roteiro é pensado de acordo com as idades, o ritmo e as preferências de quem vai viajar." },
      { q: "Como posso ser atendido?", a: "A Dream Trip atende por WhatsApp, videochamada ou presencialmente, conforme combinado com o consultor." },
      { q: "Tenho suporte se acontecer algum imprevisto?", a: "A agência acompanha a viagem e ajuda a avaliar alternativas quando surge um imprevisto." },
    ],
    copy: {
      destinations: { kicker: "DESTAQUES DA DREAM TRIP", title: "Qual destino combina com a sua próxima viagem?", subtitle: "Das piscinas naturais de Porto de Galinhas aos cafés de Buenos Aires, explore os destinos que a Dream Trip selecionou para inspirar seu roteiro." },
      differentials: { kicker: "POR QUE VIAJAR CONOSCO", title: "Planejamento cuidadoso, atendimento próximo" },
      concierge: { kicker: "COMO FUNCIONA", title: "Da primeira conversa à volta para casa" },
      faq: { kicker: "ANTES DE SOLICITAR", title: "Perguntas frequentes" },
    },
    footer: { descriptionHidden: true, address: "Canoinhas/SC", showLocation: true,
      whatsapp: DREAM_TRIP_PUBLIC_WHATSAPP, email: "comercial@dreamtripviagens.com.br", instagram: DREAM_TRIP_INSTAGRAM_URL, phoneHidden: true, legalLinksDisabled: true },
    socialStrip: { title: "Siga-nos nas redes", links: [
      { network: "instagram", url: DREAM_TRIP_INSTAGRAM_URL },
      { network: "facebook", url: DREAM_TRIP_FACEBOOK_URL },
    ] },
    seo: live
      ? { title: "Dream Trip Viagens | Viagens sob medida", canonical: `https://${DREAM_TRIP_OFFICIAL_HOST}/`, description: "Planeje sua próxima viagem com a Dream Trip Viagens: pacotes completos, parques, cruzeiros e roteiros personalizados." }
      : { title: "Prévia — Dream Trip Viagens", description: "Viagens nacionais, Orlando em família, cruzeiros e roteiros sob medida. Prévia para revisão." },
  }, name);
}
