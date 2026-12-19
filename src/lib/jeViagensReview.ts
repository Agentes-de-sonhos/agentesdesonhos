// Assets and provider choices for the isolated JE Viagens review.
export const JE_REVIEW_HOST = "briefing-30-v1.preview.local";
export const JE_DISNEY_CRUISE_PATH = "/cruzeiros/disney-cruise-line/disney-wish";
export const JE_INSURANCE_PROVIDERS = [
  { name: "Porto Seguro", logo: "/je-viagens/parceiros/porto-seguro.svg" },
  { name: "Coris", logo: "/seguro-viagem/coris-imm.png" },
] as const;
export const JE_PARTNERS = [
  { name: "RCA Turismo", logo: "/innovati-travel/parceiros/rca.webp" },
  { name: "HotelDO", logo: "/je-viagens/parceiros/hoteldo.webp" },
  { name: "Tyller Consolidadora", logo: "/je-viagens/parceiros/tyller.webp" },
  { name: "MSC Cruzeiros", logo: "/innovati-travel/parceiros/msc.webp" },
  { name: "R11 Travel", logo: "/je-viagens/parceiros/r11.webp" },
  { name: "VIP GSA Consolidadora", logo: "/je-viagens/parceiros/vip-gsa.webp" },
  JE_INSURANCE_PROVIDERS[0],
  { name: "Interep", logo: "/je-viagens/parceiros/interep.webp" },
  { name: "Expedia", logo: "/je-viagens/parceiros/expedia.svg" },
];
export const JE_PHOTO_CREDITS = [
  { title: "Castelo da Cinderela", author: "Poppy Martinez", source: "https://www.pexels.com/photo/majestic-cinderella-castle-in-disney-world-34262762/", license: "Licença Pexels", licenseUrl: "https://www.pexels.com/license/" },
  { title: "Torre de Pisa", author: "Eva Hamitaj", source: "https://www.pexels.com/photo/leaning-tower-of-pisa-on-a-clear-day-36435319/", license: "Licença Pexels", licenseUrl: "https://www.pexels.com/license/" },
  { title: "Golden Gate", author: "Miscellaneous contributor", source: "https://commons.wikimedia.org/wiki/File:Golden_Gate_Bridge_in_Fog.jpg", license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { title: "Grande Muralha em Mutianyu", author: "Ningling", source: "https://commons.wikimedia.org/wiki/File:Panorama-Chinesische-Mauer-Mutianyu.jpg", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" },
] as const;

type JEPhotoCredit = { author: string; caption?: string; source?: string; license?: string; licenseUrl?: string };

const JE_CREDITS_BY_IMAGE: Record<string, JEPhotoCredit> = {
  immDisneyCastle: { author: "Disney", caption: "Castelo da Cinderela, Magic Kingdom" },
  bagagemCasteloCinderela: { ...JE_PHOTO_CREDITS[0], caption: JE_PHOTO_CREDITS[0].title },
  bagagemPisa: { ...JE_PHOTO_CREDITS[1], caption: JE_PHOTO_CREDITS[1].title },
  jeCalifornia: { ...JE_PHOTO_CREDITS[2], caption: JE_PHOTO_CREDITS[2].title },
  jeChina: { ...JE_PHOTO_CREDITS[3], caption: JE_PHOTO_CREDITS[3].title },
  heroVarenna: { caption: "Varenna, Lago de Como", author: "Crédito ainda não confirmado." },
  cruzeiroDisneyWish: { caption: "Disney Wish", author: "Crédito ainda não confirmado." },
  resort: { author: "Crédito ainda não confirmado." },
};

export function jePhotoCreditRows(entries: readonly { key: string; image: string; title: string }[], assets: Record<string, string>) {
  return entries.filter(({ image }) => Boolean(image)).map(entry => {
    const source = Object.entries(JE_CREDITS_BY_IMAGE).find(([key]) => assets[key] === entry.image)?.[1];
    const attribution: JEPhotoCredit = source ?? { author: "Crédito ainda não confirmado." };
    const { author, caption, source: url, license, licenseUrl } = attribution;
    return { ...entry, author, caption, source: url, license, licenseUrl };
  });
}

export const JE_OFFICIAL_HOST = "jeviagens.tur.br";
export const JE_OFFICIAL_TENANT = "a6b00d51-2df0-487e-b4af-b03f51b831cb";
export function isJeOfficialHost(hostname: string) {
  return hostname.trim().toLowerCase().replace(/\.$/, "").replace(/^www\./, "") === JE_OFFICIAL_HOST;
}
