/** Explicit Bagagem opt-in; never part of the Brazilian/global ship catalog. */
export const BAGAGEM_DISNEY_SHIPS = ["magic", "wonder", "dream", "fantasy", "wish", "treasure", "destiny", "adventure"] as const;

export function canShowBagagemDisney(hostname: string, line?: string, slug?: string) {
  return ["bagagemnamao.com.br", "www.bagagemnamao.com.br", "briefing-19-v1.preview.local"].includes(hostname)
    && line === "disney-cruise-line"
    && BAGAGEM_DISNEY_SHIPS.some(name => slug === `disney-${name}`);
}

export const BAGAGEM_DISNEY_MENU = {
  label: "Disney Cruise Line", to: "/cruzeiros/disney-cruise-line/disney-magic",
  children: BAGAGEM_DISNEY_SHIPS.map(name => ({
    label: `Disney ${name[0].toUpperCase()}${name.slice(1)}`,
    to: `/cruzeiros/disney-cruise-line/disney-${name}`,
  })),
};