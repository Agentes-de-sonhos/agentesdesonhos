/**
 * Resumo enxuto dos ingressos de Orlando para um item da cesta "Minha Viagem".
 * Só entra o que o cliente escolheu: contadores zerados e o padrão "todos
 * participam de tudo" não ocupam espaço na linha do pedido.
 */
const dayCount = (label: string, days: number) => (days > 0 ? `${label}: ${days} ${days === 1 ? "dia" : "dias"}` : "");

export function orlandoTripSummary(input: {
  periodText: string; paxText: string; experiences: string[]; disneyDays: number; universalDays: number;
}): string {
  const days = [dayCount("Disney", input.disneyDays), dayCount("Universal", input.universalDays)].filter(Boolean).join(" · ");
  return [
    "Orlando",
    `Período: ${input.periodText}`,
    `Viajantes: ${input.paxText}`,
    `Experiências: ${input.experiences.join(", ")}`,
    days,
  ].filter(Boolean).join(" | ");
}

/** Observações do item: a divisão de participantes só aparece quando difere do padrão. */
export function orlandoTripNotes(input: { notes: string; expressInterest: boolean; participants: string | null }): string {
  return [
    input.notes.trim(),
    input.expressInterest ? "Quer orientação sobre Universal Express." : "",
    input.participants ? `Participantes: ${input.participants}` : "",
  ].filter(Boolean).join(" | ");
}
