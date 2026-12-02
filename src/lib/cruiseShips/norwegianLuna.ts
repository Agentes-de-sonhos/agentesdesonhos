import type { CruiseShipContent } from "./types";
import { HARMONY_ASSETS } from "./harmonyAssets";

/**
 * Norwegian Luna (NCL) — international, opt-in content. Not part of the
 * Brazilian season, global lists or sitemaps (kept out of CRUISE_SHIPS).
 * Official sources consulted on 02/12/2026. Photos: no commercial authorization
 * proven for this catalog, so the gallery stays hidden; candidates and their
 * status live in docs/norwegian-luna-media-candidates.json.
 */
const SHIP = "https://www.ncl.com/cruise-ships/norwegian-luna";
const ONBOARD = "https://www.ncl.com/uk/en/cruise-ships/norwegian-luna/whats-on-board";
const DECKS = "https://www.ncl.com/cruise-ships/norwegian-luna/deck-plans";
const CATALOG = "https://www.ncl.com/vacations?ships=LUNA";
const R_WELCOME = "https://www.ncl.com/newsroom/norwegian-cruise-line-welcomes-norwegian-luna-to-its-fleet";
const R_CHRISTEN = "https://www.ncl.com/newsroom/norwegian-cruise-line-christens-the-stunning-norwegian-luna---the-newest-ship-to-sail-to-the-caribbean-and-the-bahamas-from-miami";
const R_2027 = "https://www.ncl.com/newsroom/norwegian-cruise-line-unveils-over-500-voyages-worldwide-during-peak-2027-travel-season";
const R_2728 = "https://www.ncl.com/newsroom/norwegian-cruise-line-unveils-sun-soaked-winter-202728-deployment-and-brings-back-free-at-sea-plus-by-popular-demand-delivering-premium-offerings";
const vb = (code: string) => `https://www.ncl.com/vacation-builder?itineraryCode=${code}`;

const SEA = "Navegação";
const MIA = "Miami", NYC = "Nova York", GSC = "Great Stirrup Cay", BDA = "Royal Naval Dockyard (Bermudas)";
const days = (ports: string[]) => ports.map((port, i) => ({ day: i + 1, port }));

export const LUNA_REGIONS = {
  caribe: "Caribe e Bahamas · Miami",
  bermudas: "Bermudas · Nova York",
} as const;

export const NORWEGIAN_LUNA: CruiseShipContent = {
  lineSlug: "ncl",
  shipSlug: "norwegian-luna",
  lineName: "Norwegian Cruise Line",
  shipName: "Norwegian Luna",
  titleLead: "Norwegian",
  titleTail: "Luna",
  eyebrow: "NORWEGIAN CRUISE LINE · CLASSE PRIMA PLUS",
  tagline: "O navio mais novo da NCL, com áreas abertas amplas, roteiros pelo Caribe e pelas Bermudas.",
  assets: {},
  hero: { image: "", video: null, alt: "", caption: "", captionSmall: "", videoAria: "" },
  tiles: [],
  albumTile: { image: "", alt: "" },
  credit: "Informações: Norwegian Cruise Line.",
  creditUrl: SHIP,
  photos: [],
  photoCategories: [],
  about: {
    eyebrow: "O NAVIO",
    titleA: "Um navio pensado",
    titleB: "para viver o mar de perto",
    text: "Entregue em 2026 pelo estaleiro Fincantieri, o Norwegian Luna é o segundo navio da classe Prima Plus. A proposta é dar mais espaço ao hóspede: passeios à beira-mar no deck, piscinas com vista aberta e uma mistura de diversão em família com cantos tranquilos.",
    stats: [
      { value: "2026", label: "Ano de construção" },
      { value: "Prima Plus", label: "Classe" },
      { value: "3.565", label: "Hóspedes (ocupação dupla)" },
      { value: "1.597", label: "Tripulantes" },
      { value: "≈ 322 m", label: "Comprimento (1.056 pés)" },
    ],
    techTitle: "Ficha técnica",
    techText: "Dados oficiais publicados pela companhia.",
    techButton: "Ver ficha técnica",
    why: [
      { title: "Mais tempo ao ar livre", text: "O Ocean Boulevard contorna o navio e cria um passeio contínuo junto ao mar, com mesas, espreguiçadeiras e bares. Nas laterais, a Infinity Beach reúne piscinas de borda infinita e camas de sol. Para quem prefere sombra e silêncio, o Observation Lounge, com vista de 180 graus, acompanha a chegada aos portos de manhã e o pôr do sol no fim da tarde." },
      { title: "Diversão para todas as idades", text: "O Aqua Slidecoaster mistura tobogã e montanha-russa. Na Luna Midway, a área externa traz jogos no estilo parque de diversões, e o Glow Court vira quadra iluminada para esportes e jogos à noite. Quem busca descanso encontra no Mandara Spa massagens, tratamentos e área de relaxamento." },
      { title: "Gastronomia variada", text: "O Indulge Food Hall reúne estações de cozinhas de vários países, e a companhia o apresenta como opção incluída. O Planterie, de cozinha à base de plantas, e o tailandês Sukhothai estreiam no Luna, ao lado do tradicional Cagney's Steakhouse. Se cada restaurante é incluso, cobrado à parte ou exige reserva depende da tarifa e da política da companhia na data da viagem, e a agência confirma isso na cotação." },
      { title: "Cabines para cada estilo", text: "Há opções para quem viaja sozinho (Studio), cabines internas, com vista para o mar e com varanda, suítes como a Club Balcony Suite e o complexo The Haven, área exclusiva com serviço dedicado. Medidas e capacidade variam por categoria; a agência informa os dados oficiais da cabine escolhida." },
    ],
  },
  experiences: {
    eyebrow: "EXPERIÊNCIAS A BORDO",
    titleA: "Dias cheios, ",
    titleB: "noites inesquecíveis",
    tabs: [
      { key: "ar-livre", label: "Ao ar livre", image: "", title: "Ocean Boulevard e Infinity Beach", text: "Áreas externas amplas que acompanham o casco, com piscinas de borda infinita e vista para o mar.", items: ["Ocean Boulevard", "Infinity Beach", "La Terrazza", "Observation Lounge (interno, 180°)"] },
      { key: "aventura", label: "Aventura e família", image: "", title: "Atrações para todas as idades", text: "Do tobogã-montanha-russa às brincadeiras de parque, com opções para crianças e adultos.", items: ["Aqua Slidecoaster", "Luna Midway", "Moon Climber", "Glow Court", "Luna Game Zone"] },
      { key: "gastronomia", label: "Gastronomia", image: "", title: "Do food hall aos restaurantes temáticos", text: "Cozinhas de vários países em um só espaço e restaurantes estreantes no navio. Condições de cada restaurante confirmadas na cotação.", items: ["Indulge Food Hall (apresentado como incluso)", "Planterie", "Sukhothai", "Cagney's Steakhouse"] },
      { key: "bem-estar", label: "Bem-estar", image: "", title: "Mandara Spa", text: "Massagens, tratamentos faciais e serviços de beleza a bordo.", items: ["Mandara Spa e Salão", "Área termal"] },
      { key: "shows", label: "Entretenimento", image: "", title: "ELTON: A Celebration of Elton John", text: "Espetáculo dedicado aos sucessos de Elton John, citado pela companhia na página do navio. A programação de cada viagem pode mudar.", items: ["Espetáculo no teatro", "Bares e lounges"] },
    ],
  },
  included: {
    title: "Antes de reservar",
    items: [
      { title: "O que está incluso", text: "Inclusões, bebidas, restaurantes especiais e pacotes variam conforme a tarifa. A agência detalha na cotação." },
      { title: "Documentação", text: "Roteiros partem dos Estados Unidos. Confira passaporte e visto americano válidos antes de viajar." },
      { title: "Datas e valores", text: "Nenhum preço ou disponibilidade aparece nesta página. Tudo é consultado pela agência no momento do pedido." },
    ],
  },
  cabins: {
    eyebrow: "CABINES",
    titleA: "Escolha o seu ",
    titleB: "jeito de descansar",
    text: "Categorias publicadas pela companhia para o Norwegian Luna. Medidas e capacidade são informadas pela agência conforme a categoria escolhida.",
    items: [
      { name: "Studio", lead: "Pensada para quem viaja sozinho.", detail: "Cabine individual. Configuração e acesso a áreas exclusivas são confirmados na cotação." },
      { name: "Interna", lead: "Boa opção para quem passa o dia pelo navio.", detail: "Sem janela. Capacidade confirmada na categoria escolhida." },
      { name: "Vista para o mar", lead: "Luz natural e janela para o oceano.", detail: "Janela fixa. Capacidade confirmada na categoria escolhida." },
      { name: "Varanda", lead: "Uma varanda privativa para acompanhar o mar.", detail: "Varanda privativa. Medidas confirmadas na categoria escolhida." },
      { name: "Club Balcony Suite", lead: "Mais espaço, com varanda.", detail: "Suíte com varanda; há versão voltada para a proa. Detalhes confirmados na cotação." },
      { name: "Suítes", lead: "Ambientes maiores para famílias e grupos.", detail: "Diferentes configurações de suíte. Capacidade confirmada na cotação." },
      { name: "The Haven", lead: "Área exclusiva com serviço dedicado.", detail: "Complexo privativo com suítes, incluindo opções duplex e Owner's Suites. Detalhes confirmados na cotação." },
    ],
    note: "Medidas e capacidade não foram exibidas por categoria nas fontes consultadas; não estão nesta página.",
  },
  routes: {
    eyebrow: "ROTEIROS",
    titleA: "Caribe, Bahamas ",
    titleB: "e Bermudas",
    text: "Itinerários oficiais publicados para o navio, com a ordem dos dias conferida na ficha de cada roteiro. As datas de saída são consultadas pela agência.",
    homePortEyebrow: "PORTOS DE EMBARQUE",
    homePortText: "Miami e Nova York.",
    regions: [LUNA_REGIONS.caribe, LUNA_REGIONS.bermudas],
    regionRules: [],
    fallbackRegion: LUNA_REGIONS.caribe,
    coordinates: {
      [MIA]: [25.778, -80.179], [NYC]: [40.768, -73.998], [GSC]: [25.825, -77.92], "Nassau": [25.078, -77.341],
      "Roatán": [16.33, -86.53], "Harvest Caye": [16.496, -88.374], "Costa Maya": [18.715, -87.708], "Cozumel": [20.51, -86.95],
      "Puerto Plata": [19.803, -70.689], "St. Thomas": [18.336, -64.93], "Tortola": [18.424, -64.615], [BDA]: [32.327, -64.834],
    },
    feed: { checkedAt: "2026-12-02", from: "2026-12-02", to: "2028-04-30", scope: "Sem datas: o catálogo oficial não expõe as saídas sem interação.", sailings: [] },
    geography: HARMONY_ASSETS.caribbean, // shared Natural Earth base; map is conceptual only
    summaries: [
      { title: "Caribe e Bahamas a partir de Miami", duration: "Até abril de 2027", text: "Viagens curtas às Bahamas e roteiros de 7 dias pelo Caribe Ocidental e Oriental, com escalas como Harvest Caye, Cozumel, Roatán e Great Stirrup Cay.", source: R_WELCOME },
      { title: "Bermudas a partir de Nova York", duration: "Abril a outubro de 2027", text: "Estreia em Nova York em 6 de abril de 2027, com viagens às Bermudas e pernoite no Royal Naval Dockyard. A duração vale conforme a ficha de cada roteiro.", source: R_2027 },
      { title: "Caribe Oriental a partir de Miami", duration: "Outubro de 2027 a abril de 2028", text: "Roteiros de 7 dias pelo Caribe Oriental com parada em Great Stirrup Cay, conforme anúncio da temporada de inverno 2027/28.", source: R_2728 },
    ],
    products: [
      { code: "LUNA7MIARTBBPICMACZMMIA", region: LUNA_REGIONS.caribe, nights: 7, title: "Caribe Ocidental: Roatán, Harvest Caye, Costa Maya e Cozumel", days: days([MIA, SEA, "Roatán", "Harvest Caye", "Costa Maya", "Cozumel", SEA, MIA]), source: vb("LUNA7MIARTBBPICMACZMMIA") },
      { code: "LUNA7MIAPOPSTTTOVNPIMIA", region: LUNA_REGIONS.caribe, nights: 7, title: "Caribe Oriental: Puerto Plata, St. Thomas, Tortola e Great Stirrup Cay", days: days([MIA, SEA, "Puerto Plata", "St. Thomas", "Tortola", SEA, GSC, MIA]), source: vb("LUNA7MIAPOPSTTTOVNPIMIA") },
      { code: "LUNA7MIAPOPTOVSTTNPIMIA", region: LUNA_REGIONS.caribe, nights: 7, title: "Caribe Oriental: Puerto Plata, Tortola, St. Thomas e Great Stirrup Cay", days: days([MIA, SEA, "Puerto Plata", "Tortola", "St. Thomas", SEA, GSC, MIA]), source: vb("LUNA7MIAPOPTOVSTTNPIMIA") },
      { code: "LUNA7MIANPISTTTOVPOPMIA", region: LUNA_REGIONS.caribe, nights: 7, title: "Caribe Oriental: Great Stirrup Cay, St. Thomas, Tortola e Puerto Plata", days: days([MIA, GSC, SEA, "St. Thomas", "Tortola", "Puerto Plata", SEA, MIA]), source: vb("LUNA7MIANPISTTTOVPOPMIA") },
      { code: "LUNA3MIANASNPIMIA", region: LUNA_REGIONS.caribe, nights: 3, title: "Bahamas: Nassau e Great Stirrup Cay", days: days([MIA, "Nassau", GSC, MIA]), source: vb("LUNA3MIANASNPIMIA") },
      { code: "LUNA2MIANPIMIA", region: LUNA_REGIONS.caribe, nights: 2, title: "Bahamas: Great Stirrup Cay", days: days([MIA, GSC, MIA]), source: vb("LUNA2MIANPIMIA") },
      { code: "LUNA4NYCWRFNYC", region: LUNA_REGIONS.bermudas, nights: 4, title: "Bermudas ida e volta de Nova York", days: days([NYC, SEA, BDA, SEA, NYC]), source: vb("LUNA4NYCWRFNYC") },
      { code: "LUNA5NYCWRFNYC", region: LUNA_REGIONS.bermudas, nights: 5, title: "Bermudas com pernoite no Royal Naval Dockyard", days: days([NYC, SEA, BDA, BDA, SEA, NYC]), source: vb("LUNA5NYCWRFNYC") },
      { code: "LUNA7NYCWRFNYC", region: LUNA_REGIONS.bermudas, nights: 7, title: "Bermudas com três dias no Royal Naval Dockyard", days: days([NYC, SEA, BDA, BDA, BDA, SEA, SEA, NYC]), source: vb("LUNA7NYCWRFNYC") },
    ],
  },
  quote: {
    eyebrow: "SOLICITE SEU ORÇAMENTO",
    titleA: "Vamos planejar",
    titleB: "sua viagem no Luna?",
    textA: "Escolha o roteiro e a época que prefere.",
    textB: "A agência confirma datas, cabines e valores com você.",
  },
  sources: [
    { label: "Página oficial do navio", url: SHIP },
    { label: "O que há a bordo", url: ONBOARD },
    { label: "Planos de deck", url: DECKS },
    { label: "Catálogo de roteiros do navio", url: CATALOG },
    { label: "Entrega do navio (comunicado)", url: R_WELCOME },
    { label: "Batismo em Miami (comunicado)", url: R_CHRISTEN },
    { label: "Temporada 2027 (comunicado)", url: R_2027 },
    { label: "Inverno 2027/28 (comunicado)", url: R_2728 },
  ],
  tech: {
    title: "Norwegian Luna · ficha técnica",
    subtitle: "Dados publicados pela Norwegian Cruise Line (consulta em 02/12/2026).",
    facts: [
      { label: "Ano de construção", value: "2026" },
      { label: "Classe", value: "Prima Plus" },
      { label: "Hóspedes", value: "3.565", detail: "Ocupação dupla" },
      { label: "Tripulantes", value: "1.597" },
      { label: "Comprimento", value: "1.056 pés", detail: "≈ 322 m" },
      { label: "Arqueação bruta", value: "156.000 GT", detail: "Comunicado de entrega" },
    ],
    paragraphs: ["Construído pela Fincantieri em Marghera, na Itália, o Luna é o 21º navio da frota e o segundo da classe Prima Plus. A companhia informa 1.809 cabines, 17 opções de gastronomia e 18 bares e lounges."],
    notes: [{ title: "Conversão", text: "O comprimento em metros é uma conversão aproximada do valor oficial em pés." }],
  },
};
