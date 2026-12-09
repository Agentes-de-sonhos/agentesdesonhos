import type { CircuitDay, CircuitTour } from "./types";
import { isValidRate } from "@/lib/fxConversion";

export const ELAS_PRICE_FX = { currency: "USD" as const, baseRate: 5.72, baseDate: "2026-12-01", markup: 0.035 };

/** Keep the full precision of the inferred USD reference; round only display money. */
export function groupInvestment(line: NonNullable<CircuitTour["priceLines"]>[number], fx: typeof ELAS_PRICE_FX, rate?: number) {
  const baseTotal = line.amount * line.installments;
  const usdTotal = baseTotal / fx.baseRate;
  const effectiveRate = isValidRate(rate) ? rate * (1 + fx.markup) : undefined;
  const total = effectiveRate === undefined ? undefined : Math.round(usdTotal * effectiveRate * 100) / 100;
  return { baseTotal, usdTotal, effectiveRate, total, installment: total === undefined ? undefined : Math.round(total / line.installments * 100) / 100 };
}

/** USD source amount to BRL: daily rate plus markup, applied once; undefined without a valid rate. */
export function usdToBrl(usd: number, markup: number, rate?: number) {
  return isValidRate(rate) ? Math.round(usd * rate * (1 + markup) * 100) / 100 : undefined;
}

/** Only upper-case words are normalized; preserve mixed-case names and flight codes. */
export function readableGroupTitle(text: string) {
  return text.replace(/\s+/g, " ").trim().replace(/[\p{L}]+/gu, word => {
    if (word.length < 2 || word !== word.toLocaleUpperCase("pt-BR") || /^(QR|LA|GEM|UNESCO|SP|USD|BRL|NET|II|III|IV)$/.test(word)) return word;
    const lower = word.toLocaleLowerCase("pt-BR");
    return /^(de|do|da|dos|das|e|pelo|pela|em|ao|a|à)$/.test(lower) ? lower : lower[0].toLocaleUpperCase("pt-BR") + lower.slice(1);
  });
}

export function groupDayPresentation(day: CircuitDay) {
  const meals: string[] = [];
  if (/café da manhã/i.test(day.description)) meals.push("Café da manhã incluído");
  if (/almoço(?: e jantar)? incluíd[oa]s?/i.test(day.description)) meals.push("Almoço incluído");
  if (/(?:jantar|almoço e jantar) incluíd[oa]s?/i.test(day.description)) meals.push("Jantar incluído");
  const body = day.description.replace(/(?:Café da manhã incluído\s*)?(?:Almoço e jantar incluídos|Almoço incluído|Jantar incluídos?)?\s*$/i, "").trim();
  const paragraphs: string[] = [];
  for (const original of body.split(/\n\s*\n/)) {
    const sentences = original.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÀÂÊÔÃÕÇ])/);
    let paragraph = "";
    for (const sentence of sentences) {
      if (paragraph.length > 320) { paragraphs.push(paragraph); paragraph = ""; }
      paragraph += (paragraph ? " " : "") + sentence;
    }
    if (paragraph) paragraphs.push(paragraph);
  }
  return { title: readableGroupTitle(day.title) || "Embarque em São Paulo", weekday: readableGroupTitle(day.weekday), paragraphs: paragraphs.map(readableGroupTitle), meals };
}

export interface GroupFlight { date: string; code: string; origin: string; departure: string; destination: string; arrival: string }
export function groupFlights(text: string): GroupFlight[] {
  return text.split(/\n/).flatMap(line => {
    const m = line.trim().match(/^(\d{2}\s+\p{L}+)\s+((?:QR|LA)\d+)\s+(.+?)\s+(\d{2}:\d{2})\s+(.+?)\s+(\d{2}:\d{2})$/u);
    return m ? [{ date: readableGroupTitle(m[1]), code: m[2], origin: readableGroupTitle(m[3]), departure: m[4], destination: readableGroupTitle(m[5]), arrival: m[6] }] : [];
  });
}

type EditorialInput = Pick<CircuitTour, "inclusions" | "hotels" | "hotelsNote" | "notes"> & { excluded: string[] };
export function groupTravelEditorial(cur: EditorialInput) {
  const byIcon = (icon: string) => cur.inclusions.filter(x => x.icon === icon).map(x => `${x.title}: ${x.text}`).join(" ");
  const flights = byIcon("flight"), meals = byIcon("meals"), guide = byIcon("guide"), insurance = byIcon("shield"), transfer = byIcon("transfer"), hotel = byIcon("hotel"), boat = byIcon("boat"), doc = byIcon("doc");
  const notes = [...(cur.notes ?? [])];
  for (const [title, text] of [["Bagagem e voos", flights], ["Refeições do programa", meals], ["Seguro viagem", insurance], ["Acompanhamento e traslados", [guide, transfer].filter(Boolean).join(" ")], ["Documentação incluída", doc]]) {
    if (text) notes.push({ title, text });
  }
  const faq = [
    { q: "Como funciona o acompanhamento do grupo?", a: `${[guide, transfer].filter(Boolean).join(" ")} Consulte a agência para os detalhes do atendimento e da logística de cada etapa.` },
    { q: "Quais hospedagens estão previstas?", a: `${hotel} ${boat} ${cur.hotels.length ? cur.hotels.map(h => `${h.city}: ${h.options.join(" ou ")}`).join(". ") + "." : "Os nomes dos hotéis e o dia a dia completo ainda estão em confirmação."} ${cur.hotelsNote ?? ""}`.replace(/\s+/g, " ").trim() },
    { q: "Quais refeições fazem parte da viagem?", a: `${meals} As demais refeições seguem o que está indicado no dia a dia. Confirme bebidas e eventuais despesas adicionais na cotação.` },
    { q: "Os voos e a bagagem estão incluídos?", a: `${flights} Horários e detalhes finais devem ser reconfirmados com a agência antes do embarque.` },
    { q: "O que preciso prever além do investimento?", a: cur.excluded.length ? `O programa não inclui: ${cur.excluded.join("; ")}. Consulte a agência para confirmar os custos aplicáveis à sua viagem.` : "A lista completa de itens não incluídos ainda está em confirmação. Solicite à agência os detalhes de despesas adicionais antes de fechar a viagem." },
    { q: "Como são calculados os valores à vista e parcelados?", a: "O total à vista corresponde à soma das 15 parcelas, sem desconto adicional informado. A referência em dólar foi calculada com a base de 01/12/2026 (US$ 1 = R$ 5,72). A estimativa em reais acompanha a cotação disponível com acréscimo de 3,5%. Valores e disponibilidade precisam de confirmação na cotação." },
  ];
  return { notes, faq };
}