import cover from "@/assets/grupo-japao/grupo-japao-2027-0.webp.asset.json";
import brochure from "@/assets/grupo-japao/grupo-japao-outubro-2027.pdf.asset.json";
import type { CircuitTour } from "./types";
import type { GroupMapCoordinate } from "./groupContent";

/** Source: operator flyer "Lâmina Japão - Outubro 2027" and its public page (read 08/12/2026).
 * Nothing beyond the source: no dated departure, hotel names or day-by-day exist yet. */
const STOPS: { nome: string; latitude: number; longitude: number }[] = [
  { nome: "Tóquio", latitude: 35.6812, longitude: 139.7671 },
  { nome: "Monte Fuji", latitude: 35.3606, longitude: 138.7274 },
  { nome: "Kyoto", latitude: 35.0116, longitude: 135.7681 },
  { nome: "Nara", latitude: 34.6851, longitude: 135.8048 },
  { nome: "Osaka", latitude: 34.6937, longitude: 135.5023 },
];
const at = (name: string): GroupMapCoordinate => { const s = STOPS.find(x => x.nome === name)!; return [s.longitude, s.latitude]; };
const line = (a: string, b: string) => ({ geometry: { type: "LineString", coordinates: [at(a), at(b)] }, properties: { de: a, para: b } });

export const GRUPO_JAPAO_2027: CircuitTour = {
  slug: "grupo-japao-2027", profiles: ["mundoEmCoresBriefing14", "bagagemNaMaoOfficial", "bardelliMundoPreview", "bardelliMundoOfficial"], enhancedPresentation: true,
  badge: "Grupo · Outubro 2027", title: "Grupo Japão 2027",
  pdfUrl: brochure.url,
  duration: "14 noites", countries: ["Japão", "Emirados Árabes Unidos"],
  cities: ["Dubai", "Tóquio", "Monte Fuji", "Kyoto", "Nara", "Osaka"],
  cityNights: { Dubai: 3, Tóquio: 5, Kyoto: 3, Osaka: 3 },
  heroImage: cover.url, heroImageSize: { width: 1920, height: 1081 }, heroAlt: "Pagode Chureito com o Monte Fuji ao fundo.",
  summary: "Entre torii vermelhos e arranha-céus de neon, o Japão revela um detalhe novo a cada dia. Em outubro de 2027, o grupo percorre Tóquio, Monte Fuji, Kyoto, Nara e Osaka, com parada em Dubai na ida e na volta para descansar e se adaptar ao fuso.\n\nUma viagem acompanhada desde o Brasil, com aéreo, hotéis 4 estrelas, café da manhã diário e os ingressos mais desejados já incluídos: Tokyo Disneyland, Tokyo DisneySea e Universal Studios Japan com Express Pass.",
  currency: "USD", fromPrice: 8895,
  priceUsd: {
    markup: 0.035, boardingFeeUsd: 200, financedLabel: "Parcelado em até 19x",
    lines: [
      { label: "Triplo", note: "Por pessoa em apartamento triplo", cashUsd: 8895, financedUsd: 9451 },
      { label: "Duplo", note: "Por pessoa em apartamento duplo", cashUsd: 9176, financedUsd: 9750 },
      { label: "Single", note: "Por pessoa em apartamento individual", cashUsd: 10658, financedUsd: 11324 },
    ],
  },
  priceNote: "Valores por pessoa, com aéreo. Parcelamento: entrada + 6x no boleto + 12x no cartão, informado para fechamentos em novembro/2026. Confirme a condição vigente na cotação. Valores sujeitos a alteração sem prévio aviso e disponibilidade sujeita à confirmação.",
  inclusions: [
    { icon: "tours", title: "Ingressos das atrações", text: "Tokyo Skytree: Tembo Deck (350 m), teamLab Planets: Standard Pass, cerimônia do chá com kimono, Kinkaku-ji, Kiyomizu-dera, Todai-ji e Vila Iyashi no Sato Nenba." },
    { icon: "hotel", title: "14 noites em hotéis 4 estrelas", text: "3 noites em Dubai e 11 noites no Japão: 5 em Tóquio, 3 em Kyoto e 3 em Osaka." },
    { icon: "gift", title: "Ingressos Disney em Tóquio", text: "Tokyo Disneyland e Tokyo DisneySea, com até 3 DPAs por parque, sujeito à disponibilidade." },
    { icon: "flight", title: "Passagem aérea", text: "São Paulo – Dubai – Japão – Dubai – São Paulo, em classe econômica." },
    { icon: "guide", title: "Acompanhamento desde o Brasil", text: "Equipe de guias acompanhando o grupo desde o Brasil e durante toda a viagem." },
    { icon: "transfer", title: "Transfers privativos", text: "Transfers privativos e transporte nos passeios previstos." },
    { icon: "bus", title: "Trens do roteiro", text: "Trens previstos no roteiro, incluindo o Shinkansen, o trem-bala japonês." },
    { icon: "boat", title: "Parada em Dubai", text: "City tour em Dubai e safári premium no deserto." },
    { icon: "shield", title: "Seguro viagem internacional", text: "Cobertura de US$ 100.000. O seguro não cobre cancelamento." },
    { icon: "tours", title: "Universal Studios Japan", text: "Ingresso com Express Pass." },
    { icon: "meals", title: "Café da manhã", text: "Café da manhã todos os dias." },
    { icon: "doc", title: "Envio das malas", text: "Envio das malas de Tóquio para Kyoto." },
    { icon: "gift", title: "Kit viagem", text: "Kit viagem do grupo." },
  ],
  highlights: [
    "Tokyo Disneyland e Tokyo DisneySea",
    "Tokyo Skytree (Tembo Deck) e teamLab Planets",
    "Passeio privativo ao Monte Fuji",
    "Viagem de Shinkansen, o trem-bala japonês",
    "Fushimi Inari e seus tradicionais torii vermelhos",
    "Kinkaku-ji, o Pavilhão Dourado, e Kiyomizu-dera",
    "Arashiyama, Adashino Nenbutsu-ji e passeio por Gion",
    "Nara e o Templo Todai-ji",
    "Cerimônia do chá com experiência de kimono",
    "Castelo de Osaka, Dotonbori, Namba e Shinsaibashi",
    "Universal Studios Japan com Express Pass",
    "City tour em Dubai e safári premium no deserto",
  ],
  hotels: [
    { city: "Dubai", options: ["Hotel 4 estrelas · 1 noite na ida e 2 na volta"] },
    { city: "Tóquio", options: ["Hotel 4 estrelas"] },
    { city: "Kyoto", options: ["Hotel 4 estrelas"] },
    { city: "Osaka", options: ["Hotel 4 estrelas"] },
  ],
  hotelsNote: "Os nomes dos hotéis serão informados após a confirmação das reservas.",
  itinerary: [],
  departures: [], departureOnRequest: "Outubro de 2027 · data a confirmar",
  departuresTitle: "Saída prevista",
  departuresNote: "Datas de embarque e retorno sujeitas a confirmação após o bloqueio do aéreo e a reserva dos hotéis.",
  notes: [
    { title: "Passaporte e visto", text: "Para turismo, brasileiros com passaporte comum eletrônico válido entram no Japão sem visto por até 90 dias. Quem tem outro tipo de passaporte deve consultar a agência antes de viajar. Documentação não está incluída no pacote." },
    { title: "Datas a confirmar", text: "As datas de embarque e retorno serão confirmadas após o bloqueio do aéreo e a reserva dos hotéis." },
    { title: "Parques e DPAs", text: "Os ingressos da Tokyo Disneyland e da Tokyo DisneySea incluem até 3 DPAs por parque, sujeito à disponibilidade." },
    { title: "Seguro viagem", text: "O pacote inclui seguro internacional com cobertura de US$ 100.000. O seguro não cobre cancelamento." },
    { title: "Saúde", text: "Consulte um médico antes de viajar. A agência não orienta sobre medicamentos ou vacinas." },
    { title: "Crianças e menores", text: "Não há restrição de idade. Menores viajam acompanhados dos pais ou responsáveis." },
    { title: "Marcas", text: "Tokyo Disneyland, Tokyo DisneySea e demais marcas Disney são propriedade da The Walt Disney Company. Universal Studios Japan é marca de seus respectivos proprietários. A agência é independente, não afiliada, patrocinada nem endossada por essas empresas." },
  ],
  faq: [
    { q: "Quanto tempo dura a viagem?", a: "São 14 noites: 1 em Dubai na ida, 11 no Japão (5 em Tóquio, 3 em Kyoto e 3 em Osaka) e 2 em Dubai na volta." },
    { q: "Quais ingressos estão incluídos?", a: "Tokyo Disneyland e Tokyo DisneySea, com até 3 DPAs por parque, sujeito à disponibilidade, Universal Studios Japan com Express Pass e as atrações do roteiro: Tokyo Skytree, teamLab Planets, cerimônia do chá com kimono, Kinkaku-ji, Kiyomizu-dera, Todai-ji e Vila Iyashi no Sato Nenba." },
    { q: "A passagem aérea está incluída?", a: "Sim. O pacote inclui passagem aérea saindo de São Paulo, em classe econômica, com parada em Dubai. A taxa de embarque de US$ 200 é cobrada à parte." },
    { q: "Preciso de visto para o Japão?", a: "Para turismo, não. Brasileiros com passaporte comum eletrônico válido podem ficar até 90 dias sem visto. Em outros casos, consulte a agência." },
    { q: "Posso ir sozinho?", a: "Sim. Há opções de quarto single, duplo e triplo." },
    { q: "Como são calculados os valores em reais?", a: "Os valores originais são em dólar. A página converte para reais com a cotação do dia, já com o acréscimo do câmbio turismo, e atualiza ao longo do dia. O valor final é confirmado na cotação." },
    { q: "O que não está incluído?", a: "Documentação (visto, quando exigido, e passaporte), refeições não mencionadas, bebidas e despesas pessoais, gorjetas e passeios ou ingressos não listados nos serviços incluídos." },
  ],
  groupContent: {
    included: "", excluded: "",
    excludedList: ["Documentação (visto, quando exigido, e passaporte)", "Refeições não mencionadas no roteiro", "Bebidas e despesas de caráter pessoal", "Gorjetas", "Passeios e ingressos não listados nos serviços incluídos"],
    pendingItinerary: "O roteiro dia a dia será divulgado após a confirmação das datas. Veja abaixo o que está previsto em cada etapa.",
    regions: [
      { titulo: "Dubai · 1 noite na ida e 2 na volta", itens: ["City tour em Dubai e safári premium no deserto."] },
      { titulo: "Tóquio · 5 noites", itens: ["Principais pontos turísticos de Tóquio, Tokyo Skytree (Tembo Deck) e teamLab Planets.", "Tokyo Disneyland e Tokyo DisneySea.", "Passeio privativo ao Monte Fuji, com a Vila Iyashi no Sato Nenba."] },
      { titulo: "Kyoto · 3 noites", itens: ["Viagem de Shinkansen e envio das malas de Tóquio para Kyoto.", "Fushimi Inari, Arashiyama e Adashino Nenbutsu-ji, Kinkaku-ji, Kiyomizu-dera e passeio por Gion.", "Visita a Nara e ao Templo Todai-ji.", "Cerimônia do chá com experiência de kimono."] },
      { titulo: "Osaka · 3 noites", itens: ["Castelo de Osaka, Dotonbori, Namba e Shinsaibashi.", "Universal Studios Japan com Express Pass.", "Aquário Kaiyukan e Umeda Sky Building (opcionais)."] },
    ],
    map: {
      paradas: STOPS.map((s, i) => ({ ordem: i + 1, ...s })),
      geojson: { features: [line("Tóquio", "Monte Fuji"), line("Monte Fuji", "Kyoto"), line("Kyoto", "Nara"), line("Nara", "Osaka")] },
      detailGeography: "japan",
      nota: "Trecho no Japão, com ligações esquemáticas. A parada em Dubai (1 noite na ida e 2 na volta) não aparece no mapa.",
    },
    photos: [{
      url: cover.url, alt: "Pagode Chureito com o Monte Fuji ao fundo.", autor: "Stjepko Krehula",
      fonte: "https://commons.wikimedia.org/wiki/File:Chureito_Pagoda_and_Mount_Fuji_2023-03-07.jpg",
      licenca: "CC BY 4.0", linkLicenca: "https://creativecommons.org/licenses/by/4.0/",
      transformacao: "Redimensionada e convertida para WebP, sem recorte.",
    }],
  },
};
