import { isMundoSeoHost } from "@/lib/mundoSeo";
import type { CruiseShipContent } from "./types";

export const isMundoMagicPilot = (hostname: string, line?: string, slug?: string) =>
  isMundoSeoHost(hostname) && line === "disney-cruise-line" && slug === "disney-magic";

// Referências editoriais: disneycruise.disney.go.com/en-in/ships/magic/ e
// disneycruise.disney.go.com/en-gb/why-cruise-disney/whats-included-in-cruise/imaginative-youth-clubs/
// Foto: disneyweddings.com/cruise/venues/disney-magic/ (Rapunzel’s Royal Table, © Disney).
const experiences: Record<string, { title: string; text: string; items: string[]; image?: string }> = {
  outdoor: {
    title: "Do mergulho ao cinema no convés",
    text: "Em dia de navegação, dá para passar a tarde ao ar livre sem que todo mundo precise fazer a mesma coisa: enquanto alguns encaram o toboágua, outros podem ficar na piscina ou ver um filme no telão.",
    image: "magic-candidato-6",
    items: [
      "AquaDunk | o piso se abre sob os pés e a descida passa por um tubo que se projeta para fora do navio. A atração tem restrições de altura.",
      "Twist ’n’ Spout e AquaLab | uma descida com curvas e uma área de brincadeiras com água para quem prefere se refrescar sem encarar o AquaDunk.",
      "Goofy’s Pool e Funnel Vision | piscina para a família e um telão ao ar livre, com filmes conforme a programação do dia.",
    ],
  },
  family: {
    title: "Clubes por idade e tempo juntos em família",
    text: "O Magic tem espaços em que crianças e adolescentes podem escolher atividades da sua faixa etária. Para reunir todo mundo de novo, vale reservar tempo para a piscina, os encontros com personagens e os espetáculos.",
    items: [
      "De 3 a 10 anos | no Oceaneer Club, as crianças podem brincar no quarto gigante do Andy, de Toy Story, ou explorar o universo da Marvel na Super Hero Academy.",
      "De 11 a 14 anos | o Edge é um ponto de encontro para jogos e atividades em grupo. De 14 a 17, o Vibe tem clima de lounge para os adolescentes conversarem e jogarem.",
      "Para viver juntos | combinem um filme no convés ou confiram no aplicativo de bordo os horários dos encontros com personagens.",
    ],
  },
  dining: {
    title: "A cada jantar, outro cenário",
    text: "No jantar rotativo, você muda de restaurante conforme a sequência de restaurantes definida para a sua viagem, mas a equipe de atendimento acompanha sua mesa. Os restaurantes principais fazem parte da tarifa.",
    image: "magic-rapunzel-dining",
    items: [
      "Rapunzel’s Royal Table | jantar temático de Enrolados, com lanternas, música e personagens. É uma experiência à mesa, diferente do musical no teatro.",
      "Animator’s Palate e Lumiere’s | no primeiro, a animação dá vida ao salão; no segundo, a inspiração em A Bela e a Fera acompanha um jantar de clima mais clássico.",
      "À parte | o Palo é um restaurante italiano exclusivo para maiores de 18 anos, com reserva e cobrança adicional.",
    ],
  },
  shows: {
    title: "De Enrolados ao palco do Walt Disney Theatre",
    text: "O teatro é parte da experiência de viagem, não só um programa para preencher o fim do dia. Confira a programação a bordo: os espetáculos e eventos variam conforme a saída.",
    items: [
      "Tangled: The Musical | leva a história de Rapunzel ao palco com números musicais, cenários e personagens do filme.",
      "Disney Dreams: An Enchanted Classic | reúne personagens e músicas de diferentes histórias Disney no espetáculo sobre uma menina que aprende a acreditar nos próprios sonhos.",
      "Além do teatro | procure as sessões de cinema e as festas de convés na programação da sua viagem.",
    ],
  },
  wellness: {
    title: "Um tempo só para os adultos",
    text: "Nem todo momento do cruzeiro precisa ser em família. O Magic tem espaços mais tranquilos para fazer uma pausa entre a programação das crianças e o próximo passeio.",
    items: [
      "Quiet Cove Pool | piscina reservada a hóspedes com 18 anos ou mais, para nadar ou descansar no convés.",
      "Cove Café | um lounge para tomar um café com calma. Cafés especiais são cobrados à parte.",
      "Senses Spa & Salon | tratamentos como massagens e serviços de salão são opcionais e cobrados à parte.",
    ],
  },
};

export function withMundoMagicEditorial(ship: CruiseShipContent, agencyName: string): CruiseShipContent {
  return {
    ...ship,
    tagline: "Do jantar no reino de Rapunzel aos musicais no teatro, descubra um cruzeiro Disney com diversão em família e tempo para relaxar.",
    about: { ...ship.about, text: "O primeiro navio da Disney Cruise Line combina o estilo dos transatlânticos clássicos com experiências que só fazem sentido no mar: um dia de piscina e cinema no convés pode terminar com toda a família reunida para um musical." },
    assets: { ...ship.assets, "magic-rapunzel-dining": "/images/disney-magic/rapunzels-royal-table.webp" },
    experiences: {
      ...ship.experiences, tabs: ship.experiences.tabs.map(tab => ({ ...tab, ...experiences[tab.key] })),
    },
    included: { title: "Antes de reservar", items: [
      { title: "O que está incluído", text: "A cabine, os restaurantes principais e boa parte da programação a bordo fazem parte da tarifa. Palo, tratamentos de spa e excursões são cobrados à parte." },
      { title: "Documentação", text: "Os documentos de embarque dependem da nacionalidade do viajante e dos portos do roteiro. Confirme o que vale para a sua viagem antes de reservar." },
      { title: "Datas e valores", text: `A ${agencyName} confirma as saídas, os valores e as cabines disponíveis na cotação.` },
    ] },
    cabins: { ...ship.cabins, text: "Compare as categorias e escolha o espaço que combina com o seu jeito de viajar. A configuração e a capacidade variam conforme a cabine.", items: ship.cabins.items.map(cabin => ({ ...cabin, detail: "" })) },
    routes: { ...ship.routes, titleA: "Exemplos de ", titleB: "itinerários", text: "Explore as regiões e os portos de saída do Disney Magic. As datas são exemplos; confirme itinerário, tarifa e disponibilidade na cotação." },
    quote: { ...ship.quote, textA: `Conte à ${agencyName} quando e com quem você quer viajar.`, textB: "Nós ajudamos você a escolher o roteiro e a cabine e confirmamos os valores e a disponibilidade." },
  };
}
