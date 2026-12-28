/** Explicit Bagagem opt-in; never part of the Brazilian/global ship catalog. */
export const BAGAGEM_DISNEY_SHIPS = ["magic", "wonder", "dream", "fantasy", "wish", "treasure", "destiny", "adventure"] as const;

/** Agências com opt-in explícito (hosts oficiais e a prévia técnica de cada uma). */
const DISNEY_SHIP_HOSTS = [
  "omundoemcores.com.br", "www.omundoemcores.com.br",
  "briefing-31-v1.preview.local", "briefing-13-v1.preview.local",
  "briefing-27-v1.preview.local", "viajenamagia.com.br", "www.viajenamagia.com.br",
  "briefing-26-v1.preview.local", "requinteturismo.com.br", "www.requinteturismo.com.br",
  "briefing-30-v1.preview.local", "jeviagens.tur.br", "www.jeviagens.tur.br",
  "bagagemnamao.com.br", "www.bagagemnamao.com.br", "briefing-19-v1.preview.local",
  "kaributurismo.com.br", "www.kaributurismo.com.br", "briefing-21-v1.preview.local",
  "bardelliviagens.com.br", "www.bardelliviagens.com.br", "bardelli-mundo.preview.local",
];

export function isReleasedDisneyShip(line?: string, slug?: string) {
  return line === "disney-cruise-line" && BAGAGEM_DISNEY_SHIPS.some(name => slug === `disney-${name}`);
}

export function canShowBagagemDisney(hostname: string, line?: string, slug?: string) {
  return DISNEY_SHIP_HOSTS.includes(hostname)
    && isReleasedDisneyShip(line, slug);
}

export const BAGAGEM_DISNEY_MENU = {
  label: "Disney Cruise Line", to: "/cruzeiros/disney-cruise-line/disney-magic",
  children: BAGAGEM_DISNEY_SHIPS.map(name => ({
    label: `Disney ${name[0].toUpperCase()}${name.slice(1)}`,
    to: `/cruzeiros/disney-cruise-line/disney-${name}`,
  })),
};