import { MUNDO_SITE_NAME, isMundoSeoHost } from "@/lib/mundoSeo";
import { withMagicEditorialCopy } from "./mundoMagicEditorial";
import type { CruiseShipContent } from "./types";

const buenaVista = {
  key: "disney-buena-vista-theatre",
  alt: "Buena Vista Theatre, cinema a bordo",
  // Foto do acervo oficial: https://disneycruise.disney.go.com/en-gb/onboard-activities/buena-vista-theater/
};

type Details = { outdoor: string[]; family: string[]; wellness: string[]; shows: string[]; image?: { key: string; alt: string } };
const details: Record<string, Details> = {
  "disney-wonder": {
    outdoor: ["AquaLab e Twist ’n’ Spout | uma área de brincadeiras com água e um escorregador em curvas.", "Dory’s Reef | espaço aquático voltado às crianças pequenas. Em roteiros de clima frio, confira a programação do dia."],
    family: ["Oceaneer Club | escolha entre brincar no quarto do Andy e explorar o universo Marvel.", "Edge e Vibe | espaços separados para pré-adolescentes e adolescentes, com atividades da faixa etária."],
    wellness: ["Quiet Cove e Cove Café | alterne entre uma pausa no convés e um café longe da área familiar.", "Senses Spa | tratamentos são opcionais e cobrados à parte."],
    shows: ["Buena Vista Theatre | separe um horário para ver um filme entre o passeio do dia e o jantar."],
    image: buenaVista,
  },
  "disney-dream": {
    outdoor: ["AquaDuck | veja o convés de outro ângulo no percurso de boia pelo tubo transparente.", "Minigolfe | um programa mais tranquilo para fazer juntos entre outras atividades no convés."],
    family: ["Oceaneer Club | do quarto gigante de Toy Story a missões no universo de Star Wars e da Marvel.", "Edge e Vibe | pontos de encontro diferentes para as crianças mais velhas e os adolescentes."],
    wellness: ["Satellite Falls e Quiet Cove | dois espaços para fazer uma pausa ao ar livre.", "Meridian | um ambiente para conversar antes ou depois do jantar; bebidas são cobradas à parte."],
    shows: ["Buena Vista Theatre | uma opção para assistir a filmes além dos musicais do palco principal."],
    image: buenaVista,
  },
  "disney-fantasy": {
    outdoor: ["AquaDuck e AquaLab | combine a descida de boia com uma pausa nas brincadeiras aquáticas.", "Goofy’s Sports Deck | alternativa para quem prefere jogos no convés."],
    family: ["Oceaneer Club, Edge e Vibe | a família pode combinar um horário para se reunir, deixando parte do dia livre para as atividades por idade.", "Pixar Days at Sea | se esse for o motivo da viagem, peça à agência uma saída anunciada com essa programação."],
    wellness: ["Europa | o distrito reúne ambientes diferentes, do pub O’Gills ao lounge The Tube.", "Quiet Cove e Senses Spa | alterne o convés reservado a adultos com tratamentos opcionais, cobrados à parte."],
    shows: ["Buena Vista Theatre | confira as sessões de cinema no aplicativo de bordo."],
    image: buenaVista,
  },
  "disney-wish": {
    outdoor: ["AquaMouse | a descida de boia começa com cenas animadas de Mickey e Minnie.", "Piscinas | uma alternativa para reunir a família antes ou depois do toboágua."],
    family: ["Oceaneer Club | espaços com temas como Marvel, Star Wars e as criações dos Imagineers.", "Edge e Vibe | atividades pensadas separadamente para pré-adolescentes e adolescentes."],
    wellness: ["Quiet Cove e Senses Spa | piscina para adultos e tratamentos opcionais, cobrados à parte.", "Star Wars: Hyperspace Lounge | um bar temático que vale conhecer; confirme horários, acesso e cobrança de bebidas."],
    shows: ["Wonderland Cinema | além dos musicais ao vivo, confira as sessões no cinema inspirado em Alice no País das Maravilhas."],
    image: { key: "wish-candidato-5", alt: "Wonderland Cinema no Disney Wish" },
  },
  "disney-treasure": {
    outdoor: ["AquaMouse | a história Curse of the Golden Egg dá identidade própria ao percurso do Treasure.", "Área aquática de Toy Story | alternativa para se refrescar sem entrar na atração de boia."],
    family: ["Clubes por idade | Oceaneer Club, Edge e Vibe permitem que cada faixa etária tenha suas próprias atividades.", "Grand Hall | confira a programação dos Treasure Sea’kers para escolher um momento de reunir a família."],
    wellness: ["Quiet Cove | reserve tempo para uma pausa longe das piscinas familiares.", "Bares temáticos | Haunted Mansion Parlor, Skipper Society e Periscope Pub são alternativas para a noite; bebidas e tratamentos de spa são cobrados à parte."],
    shows: ["Sarabi | espaço de programação a bordo inspirado em O Rei Leão. Confira o que estará em cartaz na sua saída."],
    image: { key: "treasure-candidato-6", alt: "Representação artística oficial do espaço Sarabi, no Disney Treasure" },
  },
  "disney-destiny": {
    outdoor: ["AquaMouse | procure a aventura Sing a Silly Song na programação da atração.", "Toy Story Splash Zone | brincadeiras aquáticas e piscinas oferecem um plano mais tranquilo para o convés."],
    family: ["Hero Zone | opção para jogar em família nos intervalos entre os espetáculos e as piscinas.", "Atividades por idade | os mais novos têm Oceaneer Club; pré-adolescentes e adolescentes contam com Edge e Vibe."],
    wellness: ["Quiet Cove e Senses Spa | escolha entre descansar no convés reservado a adultos e reservar um tratamento opcional.", "De Vil’s e The Sanctum | compare o clima de piano lounge com o bar inspirado em Doutor Estranho; consumos são cobrados à parte."],
    shows: ["Grand Hall | o salão com a estátua do Pantera Negra é outro ponto para explorar entre as atividades do navio."],
    image: { key: "destiny-candidato-3", alt: "Grand Hall do Disney Destiny, com a estátua do Pantera Negra" },
  },
  "disney-adventure": {
    outdoor: ["Marvel Landing | visite a área da montanha-russa Ironcycle Test Run; consulte as restrições de acesso à atração.", "Wayfinder Bay e Toy Story Place | alterne entre a piscina e a programação de Wayfinder Bay e os toboáguas do outro lado do navio."],
    family: ["Imagination Garden e Town Square | use essas áreas como pontos de encontro entre um passeio e outro pelo navio.", "Discovery Reef e San Fransokyo Street | conheça ambientes com temáticas diferentes; organize o dia em torno das atividades que mais interessam à família."],
    wellness: ["Pausas entre as atrações | escolha horários mais tranquilos para passear pelas áreas temáticas.", "Senses Spa | confirme tratamentos, regras de acesso e valores antes de escolher um serviço adicional."],
    shows: ["Wayfinder Bay | Moana: Call of the Sea é uma opção de programação ao ar livre, conforme a operação da viagem."],
    image: { key: "adventure-candidato-4", alt: "Wayfinder Bay, ambiente para apresentações ao ar livre no Disney Adventure" },
  },
};

export function disneyPreviewAgencyName(host: string): string {
  if (isMundoSeoHost(host)) return MUNDO_SITE_NAME;
  if (/^(www\.)?bagagemnamao\.com\.br$/.test(host) || host === "briefing-19-v1.preview.local") return "Bagagem na Mão";
  if (/karibu|briefing-21/.test(host)) return "Karibu Turismo";
  if (/bardelli/.test(host)) return "Bardelli Viagens";
  return "Sua agência de viagens";
}

export function withDisneyFleetEditorial(base: CruiseShipContent, agencyName: string): CruiseShipContent {
  const ship = base.shipSlug === "disney-magic" ? withMagicEditorialCopy(base, agencyName) : base;
  const extra = details[ship.shipSlug];
  const showImage = ship.shipSlug === "disney-magic" ? buenaVista : extra?.image;
  return {
    ...ship,
    assets: { ...ship.assets, [buenaVista.key]: "/images/disney-magic/buena-vista-theatre.webp" },
    experiences: { ...ship.experiences, tabs: ship.experiences.tabs.map(tab => {
      if (tab.key === "shows") return {
        ...tab, image: showImage?.key ?? "", imageAlt: showImage?.alt,
        title: extra ? "Musicais e outras atrações" : tab.title,
        text: extra ? `Veja o que esperar das noites a bordo do ${ship.shipName}. A programação varia conforme a saída.` : tab.text,
        items: extra ? [`${tab.title} | ${tab.text}`, ...tab.items, ...extra.shows] : tab.items,
      };
      if (tab.key === "dining" && extra) return { ...tab, text: "Nos restaurantes principais, o cenário muda a cada noite e a equipe de atendimento acompanha sua mesa. Veja o que faz parte do jantar rotativo e o que requer reserva à parte." };
      if (tab.key === "outdoor" || tab.key === "family" || tab.key === "wellness") {
        return { ...tab, items: extra?.[tab.key] ?? tab.items };
      }
      return tab;
    }) },
    included: extra ? { ...ship.included, items: [
      ...ship.included.items.slice(0, 2),
      { title: "Documentação", text: "Os documentos de embarque dependem da nacionalidade de cada viajante e dos portos do roteiro. Confirme o que vale para sua viagem antes de reservar." },
      { title: "Datas e valores", text: `${agencyName} confirma as saídas, os valores e as cabines disponíveis na cotação.` },
    ] } : ship.included,
    cabins: { ...ship.cabins, items: ship.cabins.items.map(cabin => ({ ...cabin, detail: "" })) },
    routes: { ...ship.routes, titleA: "Exemplos de ", titleB: "itinerários",
      text: ship.shipSlug === "disney-magic" ? ship.routes.text : `${ship.routes.text} As datas são exemplos; confirme itinerário, tarifa e disponibilidade na cotação.` },
  };
}
