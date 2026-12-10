import cover from "@/assets/grupos-orlando/orlando-magica-castelo.webp.asset.json";
import type { CircuitTour } from "./types";

/** Source: the operator's six public group pages (read 09/12/2026). Nothing beyond them:
 * no dated departure, hotel names, day-by-day or exclusions exist in the material.
 * Financed totals are the published instalment count times the published instalment. */
type Kind = "family" | "teen";
interface Edition {
  slug: string; kind: Kind; month: "Janeiro" | "Julho"; year: 2027 | 2028;
  installments: number; payment: string;
  /** [label, cash USD, instalment USD] exactly as published. */
  adult: [string, number, number][];
  child?: [string, number, number][];
}

const PARKS = ["Magic Kingdom", "Epcot", "Hollywood Studios", "Animal Kingdom", "Universal Studios", "Islands of Adventure", "Epic Universe", "SeaWorld"];
const SHOPPING = "Florida Mall, Premium Outlets, Best Buy, Walmart e outras paradas.";
const TRADEMARKS = "Magic Kingdom, Epcot, Hollywood Studios, Animal Kingdom e demais marcas Disney são propriedade da The Walt Disney Company. Universal, SeaWorld, Busch Gardens e NBA são marcas de seus respectivos proprietários. A agência é independente, não afiliada, patrocinada nem endossada por essas empresas.";
const ROOM: Record<string, string> = { Quádruplo: "quádruplo", Triplo: "triplo", Duplo: "duplo", Single: "individual" };

const EDITIONS: Edition[] = [
  { slug: "orlando-magica-janeiro-2027", kind: "family", month: "Janeiro", year: 2027, installments: 13,
    payment: "entrada via PIX + 12x no cartão",
    adult: [["Quádruplo", 5820, 490], ["Triplo", 6031, 508], ["Duplo", 6455, 544], ["Single", 7725, 650]],
    child: [["Quádruplo", 5779, 487], ["Triplo", 5991, 504], ["Duplo", 6414, 540]] },
  { slug: "orlando-teen-janeiro-2027", kind: "teen", month: "Janeiro", year: 2027, installments: 13,
    payment: "entrada via PIX + 12x no cartão",
    adult: [["Quádruplo", 5999, 505], ["Triplo", 6211, 523], ["Duplo", 6634, 559]] },
  { slug: "orlando-teen-julho-2027", kind: "teen", month: "Julho", year: 2027, installments: 18,
    payment: "entrada via PIX + 5x no boleto + 12x no cartão",
    adult: [["Quádruplo", 6248, 370], ["Triplo", 6486, 385], ["Duplo", 6963, 413]] },
  { slug: "orlando-magica-janeiro-2028", kind: "family", month: "Janeiro", year: 2028, installments: 25,
    payment: "entrada via PIX + 12x no boleto + 12x no cartão",
    adult: [["Quádruplo", 6402, 279], ["Triplo", 6634, 289], ["Duplo", 7101, 310], ["Single", 8498, 371]],
    child: [["Quádruplo", 6357, 277], ["Triplo", 6590, 287], ["Duplo", 7055, 308]] },
  { slug: "orlando-teen-janeiro-2028", kind: "teen", month: "Janeiro", year: 2028, installments: 25,
    payment: "entrada via PIX + 12x no boleto + 12x no cartão",
    adult: [["Quádruplo", 6599, 288], ["Triplo", 6832, 298], ["Duplo", 7297, 318]] },
  { slug: "orlando-teen-julho-2028", kind: "teen", month: "Julho", year: 2028, installments: 30,
    payment: "entrada via PIX + 17x no boleto + 12x no cartão",
    adult: [["Quádruplo", 6873, 250], ["Triplo", 7135, 259], ["Duplo", 7659, 278]] },
];

function build(e: Edition): CircuitTour {
  const teen = e.kind === "teen", july = e.month === "Julho";
  const days = july ? 16 : 14, nights = july ? 14 : 11, meals = july ? 20 : 15;
  const parks = [...PARKS, ...(july ? ["Volcano Bay"] : []), ...(teen ? ["Busch Gardens"] : [])];
  const period = `${e.month} de ${e.year}`;
  const kit = july ? "Mochila, 5 camisetas, capa de mala, capa de chuva e kit lavanderia." : "Mochila, 3 camisetas, moletom, capa de chuva, capa de mala, kit lavanderia e mais.";
  const mealsText = !teen
    ? "Café da manhã todos os dias, refeição com personagem Disney, Toothsome Chocolate Emporium, restaurante brasileiro e refeição em Disney Springs ou City Walk."
    : july
      ? "Café da manhã todos os dias, refeição com personagem, refeição em Disney Springs ou City Walk, restaurante brasileiro, 2 festas teen com refeição, Pizza Party e mais."
      : "Café da manhã todos os dias, refeição com personagem, refeição em Disney Springs ou City Walk, restaurante brasileiro, Festa Teen com refeição e Pizza Party.";
  const parties = july ? "2 Super Festas Teen e Pizza Party" : "Festa Teen exclusiva e Pizza Party";
  const line = (prefix: string, note: string) => ([label, cash, inst]: [string, number, number]) => ({
    label: `${prefix}${label}`, note: `${note} em apartamento ${ROOM[label]}`, cashUsd: cash, financedUsd: inst * e.installments,
  });
  const lines = [
    ...e.adult.map(line(e.child ? "Adulto · " : "", "Por pessoa")),
    ...(e.child ?? []).map(line("Criança · ", "De 3 a 9 anos, por pessoa")),
  ];
  const from = Math.min(...lines.map(l => l.cashUsd));
  const experiences = [
    ...(july ? [] : ["Jogo da NBA ao vivo no Kia Center"]),
    ...(teen ? [parties] : ["Refeição no Toothsome Chocolate Emporium"]),
    `Tour de compras: ${SHOPPING}`,
  ];
  return {
    slug: e.slug, profiles: ["mundoEmCoresBriefing14", "bagagemNaMaoOfficial"], enhancedPresentation: true,
    badge: `Grupo · ${period}`, title: `Orlando Mágica${teen ? " Teen" : ""} · ${e.month} ${e.year}`,
    duration: `${days} dias · ${nights} noites`, countries: ["Estados Unidos"], cities: ["Orlando"], cityNights: { Orlando: nights },
    heroImage: cover.url, heroImageSize: { width: 1920, height: 1080 }, heroAlt: "Castelo da Cinderela iluminado com fogos de artifício no Magic Kingdom.",
    summary: teen
      ? `Uma viagem internacional sem os pais, com uma turma que vira melhores amigos. Em ${period.toLowerCase()}, o grupo teen vive ${days} dias em Orlando, com ${parks.length} parques${july ? "" : ", jogo da NBA ao vivo"} e ${july ? "3 festas" : "2 festas"} só da turma.\n\nSeu filho viaja acompanhado do início ao fim, com guia bilíngue desde o aeroporto de embarque no Brasil, e você recebe notícias durante toda a viagem. Aéreo, 2 hotéis, ${meals} refeições, chip de internet e kit viagem já estão incluídos.`
      : `É só fazer as malas e embarcar: sozinho, em casal, com os pais ou com toda a família. Em ${period.toLowerCase()}, o grupo vive ${days} dias em Orlando, com ${parks.length} parques e jogo da NBA ao vivo.\n\nA viagem tem guia bilíngue com o grupo desde o Brasil, early check-in garantido e ronda médica todos os dias em Orlando. Aéreo, 2 hotéis, ${meals} refeições e kit viagem já estão incluídos.`,
    currency: "USD", fromPrice: from,
    priceUsd: { markup: 0.035, boardingFeeUsd: 140, financedLabel: `Parcelado em até ${e.installments}x`, accommodationSelector: true, lines },
    priceNote: `Valores por pessoa, com aéreo.${e.child ? " Infantil (0 a 3 anos) sob consulta." : ""} Parcelamento: ${e.payment}, informado para fechamentos em agosto/2026. Confirme a condição vigente na cotação. Valores sujeitos a alteração sem prévio aviso e disponibilidade sujeita à confirmação.`,
    inclusions: [
      { icon: "tours", title: `${parks.length} parques`, text: `${parks.join(", ")}.` },
      { icon: "meals", title: `${meals} refeições incluídas`, text: mealsText },
      { icon: "hotel", title: `${nights} noites em 2 hotéis`, text: "Hospedagem nos hotéis Disney e Universal." },
      { icon: "guide", title: "Guia bilíngue desde o Brasil", text: teen ? "Recebe o grupo no aeroporto de embarque no Brasil e acompanha até o retorno, inclusive quem vem de outro estado." : "Acompanha o grupo desde o Brasil e durante toda a viagem." },
      ...(teen ? [{ icon: "sim" as const, title: "Chip de internet", text: "Um chip de internet por pessoa." }] : [{ icon: "shield" as const, title: "Ronda médica", text: "Ronda médica todos os dias em Orlando." }]),
      { icon: "gift", title: "Kit viagem completo", text: kit },
      { icon: "flight", title: "Passagem aérea", text: "Saída de São Paulo." },
      { icon: "doc", title: "Early check-in garantido", text: "Chegou, já entrou no quarto." },
      { icon: "gift", title: "Mugs para bebidas ilimitadas", text: "Nos 2 hotéis." },
    ],
    highlights: [...experiences, ...parks.map(p => p === "Epic Universe" ? "Epic Universe, o novo parque da Universal" : p)],
    hotels: [{ city: "Orlando", options: ["1 hotel Disney e 1 hotel Universal"] }],
    hotelsNote: "Os nomes dos hotéis não constam no material do grupo. Consulte na cotação.",
    itinerary: [],
    departures: [], departureOnRequest: `${period} · data a confirmar`,
    departuresTitle: "Saída prevista",
    departuresNote: "As datas de embarque e retorno não constam no material do grupo. Confirme na cotação.",
    notes: [
      teen
        ? { title: "Faixa etária", text: "Grupo para jovens de 12 a 18 anos, que viajam sem os pais e acompanhados pela equipe do início ao fim." }
        : { title: "Quem pode ir", text: "Grupo aberto a qualquer composição: família, casal, amigos, avós e netos, tios e sobrinhos ou viajante solo." },
      ...(teen ? [{ title: "Notícias para os pais", text: "Os pais recebem atualização constante por WhatsApp durante toda a viagem." }] : [{ title: "Crianças", text: "Há tabela própria para crianças de 3 a 9 anos. Infantil (0 a 3 anos) sob consulta." }]),
      { title: "Passaporte e visto", text: "Para entrar nos Estados Unidos, brasileiros precisam de passaporte válido e visto americano. Consulte a agência sobre a documentação antes de fechar." },
      { title: "Datas a confirmar", text: "O material informa o mês da viagem. As datas de embarque e retorno são confirmadas na cotação." },
      { title: "Condições de pagamento", text: `O parcelamento publicado (${e.payment}) vale para fechamentos em agosto/2026. Consulte a condição vigente na data do fechamento.` },
      { title: "Marcas", text: TRADEMARKS },
    ],
    faq: [
      teen
        ? { q: "Meu filho vai sem mim. Quem cuida dele?", a: "Um guia bilíngue recebe o grupo no aeroporto de embarque no Brasil e acompanha até o retorno, inclusive quem vem de outro estado." }
        : { q: "Posso viajar sozinho ou só em família?", a: "O grupo é aberto a qualquer composição: família, casal, amigos, avós e netos, tios e sobrinhos ou viajante solo." },
      { q: "Quantos dias e noites de viagem?", a: `São ${days} dias e ${nights} noites, em 2 hotéis: um Disney e um Universal.` },
      { q: "Quais parques estão no roteiro?", a: `São ${parks.length} parques: ${parks.join(", ")}.` },
      { q: "Quantas refeições estão incluídas?", a: `São ${meals} refeições. ${mealsText}` },
      ...(teen
        ? [{ q: "Eu recebo notícias durante a viagem?", a: "Sim. Os pais recebem atualização constante por WhatsApp durante toda a viagem." },
           { q: "Meu filho terá internet no celular?", a: "Sim. O pacote inclui um chip de internet por pessoa." },
           { q: "Qual a faixa etária do grupo?", a: "De 12 a 18 anos." }]
        : [{ q: "Tem alguma experiência exclusiva no roteiro?", a: "Sim. Tour de compras e jogo da NBA ao vivo no Kia Center." },
           { q: "Existe opção para quem viaja sozinho?", a: "Sim. Há acomodação single." },
           { q: "Tem preço diferente para criança?", a: "Sim. Há tabela própria para crianças de 3 a 9 anos. Infantil (0 a 3 anos) sob consulta." }]),
      { q: "O que vem no kit viagem?", a: kit },
      { q: "Como são calculados os valores em reais?", a: "Os valores originais são em dólar. A página converte para reais com a cotação do dia, já com o acréscimo do câmbio turismo, e atualiza ao longo do dia. O valor final é confirmado na cotação." },
      { q: "Os valores têm validade?", a: "Sim. As condições publicadas valem para fechamentos em agosto/2026. Consulte a condição vigente na data do fechamento." },
    ],
    groupContent: {
      included: "", excluded: "",
      pendingItinerary: "O roteiro dia a dia não consta no material do grupo. Veja abaixo o que está previsto.",
      regions: [
        { titulo: "Parques Disney", itens: ["Magic Kingdom, Epcot, Hollywood Studios e Animal Kingdom."] },
        { titulo: "Parques Universal", itens: [`Universal Studios, Islands of Adventure${july ? ", Epic Universe e Volcano Bay" : " e Epic Universe"}.`] },
        { titulo: "Outros parques", itens: [teen ? "SeaWorld e Busch Gardens." : "SeaWorld."] },
        { titulo: "Experiências do grupo", itens: experiences.map(x => `${x.replace(/\.$/, "")}.`) },
      ],
      photos: [{
        url: cover.url, alt: "Castelo da Cinderela iluminado com fogos de artifício no Magic Kingdom.", autor: "Adnan Islam",
        fonte: "https://commons.wikimedia.org/wiki/File:Cinderella_Castle_at_Magic_Kingdom_(16201387632).jpg",
        licenca: "CC BY 2.0", linkLicenca: "https://creativecommons.org/licenses/by/2.0",
        transformacao: "Redimensionada e convertida para WebP, sem recorte.",
      }],
    },
  };
}

export const ORLANDO_MAGICA_GROUPS: CircuitTour[] = EDITIONS.map(build);
