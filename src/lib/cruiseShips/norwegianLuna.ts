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
  tagline: "Explore o Caribe, as Bahamas ou as Bermudas a bordo de um navio com piscinas à beira-mar, diversão em família e noites de espetáculo.",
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
    text: "No Norwegian Luna, os dias de navegação também fazem parte da viagem. Dá para começar a manhã com uma caminhada no deck, passar a tarde na piscina com vista para o oceano e terminar o dia no teatro. Quem viaja em família encontra atrações para curtir junto, sem abrir mão de lugares tranquilos para descansar.",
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
      { title: "Gastronomia variada", text: "Incluído na tarifa, o Indulge Food Hall reúne cozinhas de vários países, com pratos à base de plantas no Planterie. O Sukhothai e o Cagney’s Steakhouse são restaurantes de especialidade, cobrados à parte ou cobertos conforme as condições do pacote contratado." },
      { title: "Cabines para cada estilo", text: "Há opções para quem viaja sozinho (Studio), cabines internas, com vista para o mar e com varanda, suítes como a Club Balcony Suite e o complexo The Haven, área exclusiva com serviço dedicado. Medidas e capacidade variam por categoria; a agência informa os dados oficiais da cabine escolhida." },
    ],
  },
  experiences: {
    eyebrow: "EXPERIÊNCIAS A BORDO",
    titleA: "Dias cheios, ",
    titleB: "noites inesquecíveis",
    tabs: [
      { key: "ar-livre", label: "Ao ar livre", image: "", title: "Ocean Boulevard e Infinity Beach", text: "O Ocean Boulevard contorna o navio e convida a caminhar à beira-mar, com mesas, bares e espreguiçadeiras pelo caminho. Na Infinity Beach, as piscinas de borda infinita ficam de frente para o oceano. Para acompanhar a chegada aos portos à sombra, o Observation Lounge tem vista panorâmica de 180 graus.", items: ["Ocean Boulevard", "Infinity Beach", "La Terrazza", "Observation Lounge (interno, 180°)"] },
      { key: "aventura", label: "Aventura e família", image: "", title: "Atrações para todas as idades", text: "O Aqua Slidecoaster combina tobogã e montanha-russa. No Luna Midway, crianças e adultos podem se divertir com jogos inspirados em parques de diversões. O Glow Court tem quadra com piso iluminado para esportes e jogos, e a Luna Game Zone reúne atrações em ambiente fechado.", items: ["Aqua Slidecoaster", "Luna Midway", "Moon Climber", "Glow Court", "Luna Game Zone"] },
      { key: "gastronomia", label: "Gastronomia", image: "", title: "Do food hall aos restaurantes temáticos", text: "O Indulge Food Hall está incluído na tarifa do cruzeiro e reúne sabores de vários países, incluindo os pratos à base de plantas do Planterie. Para um jantar diferente, o Sukhothai serve cozinha tailandesa e o Cagney’s Steakhouse é especializado em cortes de carne. Esses dois restaurantes de especialidade são cobrados à parte ou podem estar cobertos pelo pacote contratado.", items: ["Indulge Food Hall e Planterie (incluídos na tarifa)", "Sukhothai (restaurante de especialidade)", "Cagney’s Steakhouse (restaurante de especialidade)"] },
      { key: "bem-estar", label: "Bem-estar", image: "", title: "Mandara Spa", text: "Nos dias de navegação, o Mandara Spa oferece massagens, tratamentos faciais e serviços de beleza. A área termal é uma opção para reservar um tempo de descanso entre os passeios e as atividades do navio.", items: ["Mandara Spa e Salão", "Área termal"] },
      { key: "shows", label: "Entretenimento", image: "", title: "ELTON: A Celebration of Elton John", text: "Os grandes sucessos de Elton John ganham o palco em um tributo com vocais, coreografias e figurinos inspirados no estilo do artista. É uma das opções para fechar a noite no teatro do Luna. A programação pode variar conforme a saída.", items: ["Espetáculo no teatro", "Bares e lounges"] },
    ],
  },
  included: {
    title: "Antes de reservar",
    items: [
      { title: "O que está incluso", text: "Inclusões, bebidas, restaurantes especiais e pacotes variam conforme a tarifa. A agência detalha na cotação." },
      { title: "Documentação", text: "Passaporte, vistos e outras autorizações dependem da nacionalidade de cada viajante e do itinerário, incluindo o porto de embarque e os portos visitados." },
      { title: "Datas e valores", text: "Consulte a O Mundo em Cores para saber quais saídas e cabines estão disponíveis e quanto custa o roteiro que você prefere." },
    ],
  },
  cabins: {
    eyebrow: "CABINES",
    titleA: "Escolha o seu ",
    titleB: "jeito de descansar",
    text: "Do Studio para quem viaja só à varanda privativa para ver o mar, há uma cabine para cada jeito de viajar. A O Mundo em Cores ajuda você a escolher a categoria e confirma o espaço e a capacidade na cotação.",
    items: [
      { name: "Studio", lead: "Para viajar sozinho com privacidade e ter um espaço só seu a bordo.", detail: "A configuração e o acesso a áreas exclusivas são confirmados na cotação." },
      { name: "Interna", lead: "Uma opção prática para quem passa o dia explorando o navio e quer um lugar tranquilo para recarregar.", detail: "A cabine não tem janela." },
      { name: "Vista para o mar", lead: "Para quem gosta de acordar com luz natural e acompanhar o mar sem sair da cabine.", detail: "A janela é fixa." },
      { name: "Varanda", lead: "Uma varanda só sua para tomar um café ao ar livre ou ver o navio chegar ao próximo porto.", detail: "A área varia conforme a opção escolhida." },
      { name: "Club Balcony Suite", lead: "Uma opção com mais espaço para se acomodar e uma varanda privativa para aproveitar a vista.", detail: "Há opções voltadas para a proa." },
      { name: "Suítes", lead: "Mais espaço para famílias e grupos viajarem com conforto.", detail: "As configurações e capacidades variam entre as suítes." },
      { name: "The Haven", lead: "Um espaço privativo dentro do navio, com suítes e serviço dedicado.", detail: "A categoria inclui opções duplex e Owner’s Suites." },
    ],
    note: "Medidas e capacidade não foram exibidas por categoria nas fontes consultadas; não estão nesta página.",
  },
  routes: {
    eyebrow: "ROTEIROS",
    titleA: "Caribe, Bahamas ",
    titleB: "e Bermudas",
    text: "De uma escapada nas Bahamas a uma semana de praias e ilhas no Caribe, encontre o roteiro que combina com o seu ritmo. Se quiser começar a viagem em Nova York, explore as opções com destino às Bermudas.",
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
    textA: "Conte para a O Mundo em Cores quando você quer viajar e o que mais chamou sua atenção no Luna.",
    textB: "Vamos buscar as saídas, cabines e valores que fazem sentido para a sua viagem. Se ainda estiver em dúvida, a gente ajuda a escolher.",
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
