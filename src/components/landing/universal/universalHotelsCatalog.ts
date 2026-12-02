import googleData from "./universalHotelsGoogleData.json";
import officialPhotos from "./universalHotelsOfficialPhotos.json";
import type { HotelAmenity, HotelPageData } from "@/components/hotel-page/types";

/**
 * Páginas dos 11 hotéis do Universal Orlando Resort no mesmo template dos
 * resorts nacionais. Nota, avaliações e localização foram importadas UMA vez do Google
 * (20/10/2026); galerias usam só fotos oficiais autorizadas (manifest). Textos curados com benefícios oficiais por categoria.
 */
interface GoogleSnapshot {
  placeName: string; address: string; city: string;
  rating: number | null; total: number | null; mapsUrl: string;
  lat: number; lng: number;
  photos: { url: string; credit: string }[];
  reviews: { author: string; rating?: number; text: string; relativeTime?: string }[];
}

type Category = "Signature Collection" | "Premium" | "Prime Value" | "Econômica";
interface HotelText { name: string; category: Category; description: string[]; amenities: HotelAmenity[] }

const EXPRESS: HotelAmenity = { icon: "all-inclusive", label: "Universal Express Unlimited incluído", description: "Fila expressa ilimitada nas atrações participantes de Universal Studios Florida e Islands of Adventure." };
const BOAT: HotelAmenity = { icon: "beach", label: "Táxi aquático e caminhada", description: "Barco até o CityWalk e acesso a pé aos parques." };
const SHUTTLE: HotelAmenity = { icon: "parking", label: "Transporte gratuito", description: "Ônibus do hotel para os parques e o CityWalk." };
const POOL = (d: string): HotelAmenity => ({ icon: "pool", label: "Piscinas temáticas", description: d });
const FOOD = (d: string): HotelAmenity => ({ icon: "restaurant", label: "Restaurantes e bares", description: d });

const NO_EXPRESS: HotelAmenity = { icon: "all-inclusive", label: "Express não incluído", description: "O Universal Express Unlimited pode ser comprado à parte." };
const EARLY_HOUR: HotelAmenity = { icon: "leisure", label: "Entrada antecipada", description: "Até uma hora antes da abertura, com ingresso válido, em parques e atrações definidos pelo calendário oficial." };
const EARLY_LINE = "Com ingresso válido, os hóspedes podem usar a entrada antecipada, de até uma hora antes da abertura, em parques e atrações definidos pelo calendário oficial.";

export const UNIVERSAL_HOTEL_TEXTS: Record<string, HotelText> = {
  "loews-portofino-bay": { name: "Loews Portofino Bay Hotel", category: "Signature Collection", description: [
    "Inspirado na vila costeira de Portofino, na Itália, o hotel recria uma baía com fachadas coloridas, piazza, barcos e cafés à beira d'água. É a hospedagem mais elegante e tranquila do complexo Universal Orlando, indicada para quem quer viver os parques e voltar a um ambiente calmo e sofisticado.",
    "Por ser da Signature Collection, cada hóspede registrado recebe o Universal Express Unlimited, válido nas atrações participantes do Universal Studios Florida e do Islands of Adventure, conforme as regras oficiais. " + EARLY_LINE,
    "O deslocamento é simples: o táxi aquático gratuito leva até o Universal CityWalk e também há um caminho a pé pelo complexo. Os quartos têm decoração clássica, e há opções com vista para a baía e suítes para famílias e grupos.",
    "Para os dias de descanso, o hotel tem piscinas com ambientações diferentes, uma delas com toboágua, além de spa e academia. A gastronomia segue o tema italiano, com restaurantes, cafés e opções rápidas à beira da baía. Combina com casais, famílias com crianças maiores e viajantes que valorizam conforto.",
  ], amenities: [EXPRESS, EARLY_HOUR, BOAT, POOL("Piscinas com ambientação italiana, uma delas com toboágua."), { icon: "spa", label: "Spa", description: "Tratamentos para descansar entre os dias de parque." }, FOOD("Gastronomia italiana em restaurantes e cafés à beira da baía."), { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." }] },
  "hard-rock-hotel": { name: "Hard Rock Hotel", category: "Signature Collection", description: [
    "O Hard Rock Hotel combina a energia do rock com a localização mais próxima dos parques clássicos: o Universal Studios Florida e o Universal CityWalk ficam a uma curta caminhada. Memorabilia musical, trilha sonora ambiente e decoração marcante fazem parte da estadia.",
    "Como hotel da Signature Collection, inclui o Universal Express Unlimited para cada hóspede registrado, nas atrações participantes do Universal Studios Florida e do Islands of Adventure, conforme as regras oficiais. " + EARLY_LINE,
    "Além da caminhada, os hóspedes podem usar o táxi aquático gratuito até o CityWalk. Os quartos têm design moderno com referências musicais, e há suítes para famílias e grupos que precisam de mais espaço.",
    "A piscina com área de areia, toboágua e som subaquático é um dos destaques do hotel. Restaurantes e bares temáticos e academia completam a estrutura. Funciona bem para famílias, grupos de amigos e casais que valorizam praticidade, estilo e deslocamentos curtos.",
  ], amenities: [EXPRESS, EARLY_HOUR, { icon: "leisure", label: "Parques a pé", description: "Caminhada curta até o Universal Studios Florida e o CityWalk." }, BOAT, POOL("Piscina com área de areia, toboágua e som subaquático."), FOOD("Restaurantes e bares com temática musical."), { icon: "gym", label: "Academia", description: "Espaço fitness para manter a rotina." }] },
  "loews-royal-pacific": { name: "Loews Royal Pacific Resort", category: "Signature Collection", description: [
    "Com atmosfera tropical inspirada nas ilhas do Pacífico Sul, o Royal Pacific recebe os hóspedes com jardins, bambus, lagoa e arquitetura de ilha. A sensação é de resort de praia, a poucos minutos dos parques.",
    "Também faz parte da Signature Collection: cada hóspede registrado recebe o Universal Express Unlimited, nas atrações participantes do Universal Studios Florida e do Islands of Adventure, conforme as regras oficiais. " + EARLY_LINE,
    "O táxi aquático gratuito leva até o Universal CityWalk e há um caminho a pé pelo complexo, o que deixa simples voltar ao hotel no meio do dia. Os quartos têm decoração tropical, e há suítes para famílias e grupos.",
    "A piscina em formato de lagoa tem área de areia e espaço aquático infantil. O resort reúne restaurantes e bares com clima polinésio e academia. É um dos favoritos de famílias que querem conforto, ambiente descontraído e acesso rápido às atrações.",
  ], amenities: [EXPRESS, EARLY_HOUR, BOAT, POOL("Piscina estilo lagoa com área de areia e espaço aquático infantil."), FOOD("Restaurantes e bares com clima polinésio."), { icon: "kids", label: "Ideal para famílias", description: "Suítes e estrutura de lazer para todas as idades." }, { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." }] },
  "helios-grand": { name: "Universal Helios Grand Hotel", category: "Premium", description: [
    "O Helios Grand é o único hotel com acesso direto ao Universal Epic Universe: os hóspedes chegam ao parque por uma entrada própria, sem depender de transporte. É a hospedagem ideal para quem quer viver o parque mais novo da Universal com intensidade.",
    "Inspirado no Celestial Park, o hotel tem arquitetura elegante e quartos com vista para o Epic Universe. Voltar ao quarto para descansar no meio do dia e retornar ao parque fica muito mais fácil.",
    EARLY_LINE + " Para os demais parques e o Universal CityWalk, há transporte gratuito do hotel. O Universal Express Unlimited não está incluído na hospedagem e pode ser comprado à parte.",
    "A piscina tem vista para o parque, e o hotel conta com restaurante e bar com vista privilegiada do Epic Universe, além de academia. É uma escolha para famílias e casais que priorizam o Epic Universe no roteiro.",
  ], amenities: [{ icon: "leisure", label: "Entrada exclusiva no Epic Universe", description: "Acesso direto do hotel ao parque." }, EARLY_HOUR, SHUTTLE, POOL("Piscina com vista para o Epic Universe."), FOOD("Restaurante e bar com vista do parque."), { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." }, NO_EXPRESS] },
  "loews-sapphire-falls": { name: "Loews Sapphire Falls Resort", category: "Premium", description: [
    "Com ambientação inspirada no Caribe, o Loews Sapphire Falls Resort fica dentro do complexo Universal Orlando, cercado por jardins tropicais, cascatas e uma lagoa. É um hotel Premium: oferece estrutura de resort e localização prática, com investimento geralmente menor que o da Signature Collection.",
    "Os quartos padrão acomodam até quatro pessoas, e há suítes Kids com quarto separado para as crianças, além de suítes maiores para famílias e grupos. É uma boa escolha para famílias com crianças, casais e grupos de amigos que querem passar o dia nos parques e voltar a um ambiente tranquilo.",
    "Para chegar aos parques, os hóspedes usam o táxi aquático gratuito até o CityWalk, o caminho a pé pelo complexo ou o ônibus do hotel. Com ingresso válido, também podem usar a entrada antecipada, de até uma hora antes da abertura, em parques e atrações definidos pelo calendário oficial. O Universal Express Unlimited não está incluído na hospedagem e pode ser comprado à parte.",
    "Fora dos parques, a grande piscina tem áreas de areia ao redor, toboágua, espaço aquático infantil e cabanas para locação. Na gastronomia, o hotel conta com o Amatista Cookhouse, de cozinha caribenha, o Strong Water Tavern, bar com rum e petiscos, o Kalua Lounge, junto à piscina, e o New Dutch Trading Co., com opções rápidas para levar.",
  ], amenities: [
    { icon: "leisure", label: "Entrada antecipada", description: "Até uma hora antes da abertura, com ingresso válido, em parques e atrações definidos pelo calendário oficial." },
    { icon: "beach", label: "Táxi aquático gratuito", description: "Barco do hotel até o Universal CityWalk." },
    { icon: "parking", label: "Caminho a pé e ônibus", description: "Acesso a pé pelo complexo e ônibus do hotel para os parques." },
    POOL("Piscina com áreas de areia ao redor, toboágua e espaço aquático infantil."),
    { icon: "kids", label: "Suítes Kids", description: "Quarto separado para as crianças, além de suítes para famílias." },
    FOOD("Amatista Cookhouse, Strong Water Tavern, Kalua Lounge e New Dutch Trading Co."),
    { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." },
    { icon: "all-inclusive", label: "Express não incluído", description: "O Universal Express Unlimited pode ser comprado à parte." },
  ] },
  "aventura": { name: "Universal Aventura Hotel", category: "Prime Value", description: [
    "O Aventura Hotel tem visual contemporâneo e é uma das hospedagens mais modernas do complexo Universal Orlando. Fica a poucos minutos dos parques e oferece bom equilíbrio entre conforto e investimento, na categoria Prime Value.",
    "Os quartos são práticos, com tecnologia e decoração clean, e há suítes Kids com quarto separado para as crianças. É uma boa opção para casais, famílias e grupos que querem uma base confortável sem pagar preço de resort Signature.",
    "Os hóspedes contam com transporte gratuito para os parques e o Universal CityWalk. " + EARLY_LINE + " O Universal Express Unlimited não está incluído e pode ser comprado à parte.",
    "O hotel tem piscina com área de lazer, praça de alimentação e um bar no rooftop com vista para os parques e a região de Orlando. Academia e espaço de jogos completam a estrutura.",
  ], amenities: [EARLY_HOUR, SHUTTLE, POOL("Piscina com área de lazer."), { icon: "kids", label: "Suítes Kids", description: "Quarto separado para as crianças." }, FOOD("Praça de alimentação e bar no rooftop com vista."), { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." }, NO_EXPRESS] },
  "cabana-bay": { name: "Universal Cabana Bay Beach Resort", category: "Prime Value", description: [
    "O Cabana Bay Beach Resort é inspirado nos hotéis de praia dos anos 1950 e 1960, com cores vivas, carros clássicos e clima nostálgico. É um dos hotéis mais procurados por famílias na Universal, pela estrutura de lazer e pelo bom custo-benefício.",
    "Além dos quartos padrão, há suítes familiares com espaço extra e copa, ideais para grupos maiores. O ambiente é descontraído e pensado para que as crianças também aproveitem os dias de hotel.",
    "O hotel fica a uma caminhada do Volcano Bay, o parque aquático da Universal, e oferece transporte gratuito e caminho a pé até o Universal CityWalk e os parques. " + EARLY_LINE + " O Universal Express Unlimited não está incluído e pode ser comprado à parte.",
    "São duas áreas de piscina, uma delas com rio lento, além de boliche, praça de alimentação, bar e academia. Uma escolha prática para famílias que querem diversão também fora dos parques.",
  ], amenities: [EARLY_HOUR, { icon: "beach", label: "Volcano Bay a pé", description: "Caminhada até o parque aquático da Universal." }, SHUTTLE, POOL("Duas áreas de piscina, uma delas com rio lento."), { icon: "kids", label: "Suítes familiares", description: "Espaço extra e copa para grupos maiores." }, { icon: "leisure", label: "Boliche", description: "Pistas de boliche no próprio hotel." }, FOOD("Praça de alimentação e bar com clima retrô."), NO_EXPRESS] },
  "stella-nova": { name: "Universal Stella Nova Resort", category: "Econômica", description: [
    "O Stella Nova tem visual moderno inspirado no universo e fica próximo ao Universal Epic Universe. É uma hospedagem econômica, pensada para quem quer conforto e localização conveniente com um investimento menor.",
    "Os quartos são práticos e funcionais, com design contemporâneo, e atendem bem famílias e grupos que passam a maior parte do dia nos parques e querem investir mais nos ingressos e nas experiências.",
    "Os hóspedes contam com transporte gratuito para os parques e o Universal CityWalk. " + EARLY_LINE + " O Universal Express Unlimited não está incluído e pode ser comprado à parte.",
    "Piscina, praça de alimentação e áreas de convivência completam a estrutura. É uma escolha eficiente para roteiros com vários dias de parque, especialmente com foco no Epic Universe.",
  ], amenities: [EARLY_HOUR, SHUTTLE, { icon: "leisure", label: "Próximo ao Epic Universe", description: "Localização conveniente para o parque mais novo." }, POOL("Piscina com área de lazer."), FOOD("Praça de alimentação no hotel."), NO_EXPRESS] },
  "terra-luna": { name: "Universal Terra Luna Resort", category: "Econômica", description: [
    "Vizinho do Stella Nova, o Terra Luna tem design contemporâneo inspirado na Terra e na Lua e fica próximo ao Universal Epic Universe. É uma opção econômica e moderna dentro da família de hotéis da Universal.",
    "Os quartos são funcionais e confortáveis, adequados para famílias e grupos que preferem destinar a maior parte do orçamento aos ingressos, refeições e experiências nos parques.",
    "Os hóspedes contam com transporte gratuito para os parques e o Universal CityWalk. " + EARLY_LINE + " O Universal Express Unlimited não está incluído e pode ser comprado à parte.",
    "Com piscina, alimentação prática e áreas de convivência, o Terra Luna atende bem quem quer uma base simples e bem localizada, especialmente em roteiros com foco no Epic Universe.",
  ], amenities: [EARLY_HOUR, SHUTTLE, { icon: "leisure", label: "Próximo ao Epic Universe", description: "Localização conveniente para o parque mais novo." }, POOL("Piscina com área de lazer."), FOOD("Praça de alimentação no hotel."), NO_EXPRESS] },
  "endless-summer-surfside": { name: "Universal Endless Summer Resort – Surfside Inn and Suites", category: "Econômica", description: [
    "Com tema de praia e clima de verão, o Surfside Inn and Suites é uma das hospedagens mais acessíveis da Universal. O ambiente é leve e descontraído, com cores claras e referências ao surfe.",
    "Além dos quartos padrão, há suítes familiares com espaço extra e copa, uma boa opção para famílias e grupos maiores que querem ficar juntos sem reservar dois quartos.",
    "Os hóspedes contam com transporte gratuito para os parques e o Universal CityWalk. " + EARLY_LINE + " O Universal Express Unlimited não está incluído e pode ser comprado à parte.",
    "Piscina, praça de alimentação, academia e área de jogos completam a estadia. É uma escolha de ótimo custo-benefício para quem quer economizar na hospedagem e aproveitar ao máximo os parques.",
  ], amenities: [EARLY_HOUR, SHUTTLE, { icon: "kids", label: "Suítes familiares", description: "Espaço extra e copa para famílias e grupos maiores." }, POOL("Piscina com clima de praia."), FOOD("Praça de alimentação no hotel."), { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." }, NO_EXPRESS] },
  "endless-summer-dockside": { name: "Universal Endless Summer Resort – Dockside Inn and Suites", category: "Econômica", description: [
    "O Dockside Inn and Suites traz o clima de verão à beira-mar para dentro do complexo Universal Orlando. É uma das hospedagens econômicas da Universal, com ambiente descontraído e estrutura pensada para famílias.",
    "Há quartos padrão e suítes familiares com espaço extra e copa, adequadas para grupos maiores que preferem ficar juntos.",
    "Os hóspedes contam com transporte gratuito para os parques e o Universal CityWalk. " + EARLY_LINE + " O Universal Express Unlimited não está incluído e pode ser comprado à parte.",
    "O hotel tem duas piscinas, praça de alimentação, bar e academia. É ideal para famílias que querem economizar na hospedagem e investir mais nos parques e nas experiências.",
  ], amenities: [EARLY_HOUR, SHUTTLE, { icon: "kids", label: "Suítes familiares", description: "Espaço extra e copa para famílias e grupos maiores." }, POOL("Duas piscinas com clima de verão."), FOOD("Praça de alimentação e bar no hotel."), { icon: "gym", label: "Academia", description: "Espaço fitness para hóspedes." }, NO_EXPRESS] },
};

const DATA = googleData as Record<string, GoogleSnapshot>;

/** Foto oficial do próprio hotel, com origem, crédito e autorização comercial registrados. */
export interface UniversalOfficialPhoto { url: string; alt: string; credit: string; sourceUrl: string; authorization: string; approvedAt: string }
interface OfficialManifest { reviewedAt: string; target: { min: number; max: number }; photos: UniversalOfficialPhoto[]; pending?: string; candidates?: unknown[]; candidatesVerifiedAt?: string; missingCategories?: string[] }
export const UNIVERSAL_OFFICIAL_PHOTOS = officialPhotos as unknown as Record<string, OfficialManifest>;

/** Hotéis já migrados para o padrão oficial: galeria só com fotos oficiais autorizadas (crédito único abaixo da galeria). */
export const isOfficialOnlyHotel = (slug: string) => slug in UNIVERSAL_OFFICIAL_PHOTOS;

export const universalHotelSlugByName = (name: string) =>
  Object.entries(UNIVERSAL_HOTEL_TEXTS).find(([, t]) => t.name === name)?.[0];

export function getUniversalHotelPage(slug: string): HotelPageData | null {
  const t = UNIVERSAL_HOTEL_TEXTS[slug];
  const g = DATA[slug];
  if (!t || !g) return null;
  const official = UNIVERSAL_OFFICIAL_PHOTOS[slug];
  return {
    slug,
    name: t.name,
    address: g.address,
    city: "Orlando",
    state: "Flórida",
    photos: official
      ? official.photos.filter((p) => p.authorization && p.sourceUrl && p.credit).map((p) => ({ url: p.url, alt: p.alt }))
      : [],
    galleryCredit: official ? Array.from(new Set(official.photos.filter((p) => p.authorization && p.sourceUrl && p.credit).map((p) => p.credit))).join(" · ") || undefined : undefined,
    descriptionTitle: `Por que ficar no ${t.name}?`,
    description: t.description,
    amenities: t.amenities,
    google: g.rating
      ? { rating: g.rating, totalReviews: g.total ?? 0, reviewsUrl: g.mapsUrl, reviews: [...g.reviews].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 5) }
      : undefined,
    location: { lat: g.lat, lng: g.lng, mapsUrl: g.mapsUrl },
  };
}
