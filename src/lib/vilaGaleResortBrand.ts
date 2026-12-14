// Marca oficial do grupo, combinada com identificação de cada unidade no card.
// Não representa seis logotipos individuais oficiais.
export const VILA_GALE_BRAND_IMAGE = "https://www.vilagale.com/app/themes/vila-gale/public/build/logo-vila-gale-Dw6QKdIR.svg";
const units: Readonly<Record<string, string>> = {
  "vila-gale-angra": "Angra",
  "vila-gale-cabo": "Cabo",
  "vila-gale-cumbuco": "Cumbuco",
  "vila-gale-mares": "Marés",
  "vila-gale-touros": "Touros",
  "vila-gale-alagoas": "Alagoas"
};
export const vilaGaleUnit = (slug: string): string | undefined =>
  Object.prototype.hasOwnProperty.call(units, slug) ? units[slug] : undefined;
