import type { CruiseShipContent } from "./types";

// Technical review and O Mundo em Cores only. Fernando confirmed publication authorization on 2026-12-03.
// Source: NCL newsroom (luna-*), official NCL Luna ship and staterooms pages (cabine-*).
// This confirmation is scoped to this release, not other sites.
export const LUNA_OFFICIAL_SHIP_VIEW = "https://content.presspage.com/uploads/2627/0d9bddb6-629e-4c1f-968e-0dd1296bbdd7/800_ncl_luna_seatrial_56.jpeg";
const MEDIA = [
  ["luna-03", "Vista lateral do Norwegian Luna em mar aberto", "Navio", LUNA_OFFICIAL_SHIP_VIEW],
  ["luna-02", "Norwegian Luna no porto de Miami", "Navio", "https://content.presspage.com/uploads/2627/707ee5b7-6515-4c31-b1a3-f09a51b7c02e/800_ncl_luna_aerial_miami_0728.jpg"],
  ["luna-04", "Casco do Norwegian Luna em navegação", "Navio", "https://content.presspage.com/uploads/2627/6f01f719-98f7-429b-a379-a043e490c0a1/800_ncl_luna_seatrial_33.jpeg"],
  ["luna-05", "Aqua Slidecoaster no deck superior", "Lazer", "https://content.presspage.com/uploads/2627/63c4900d-b0eb-4106-a164-5fb680065223/800_aquaslidecoaster-norwegianluna-2.jpg"],
  ["luna-07", "Área de jogos Luna Midway ao ar livre", "Lazer", "https://content.presspage.com/uploads/2627/3182dd38-3916-4fe6-a0a4-54c2f7e383b4/800_norwegianluna-lunamidway.jpg"],
  ["luna-08", "Horizon Park com vista para o mar", "Lazer", "https://content.presspage.com/uploads/2627/33d2826e-b1bc-47a2-a9a1-c099fac42723/800_horizonpark_norwegianluna.jpg"],
  ["luna-10", "Área termal do spa", "Bem-estar", "https://content.presspage.com/uploads/2627/21034901-359a-4258-8a3d-ba04a30251cb/800_norwegianlunathermalsuite.jpg"],
  ["luna-11", "Observation Lounge com janelas panorâmicas", "Convivência", "https://content.presspage.com/uploads/2627/70172f8d-0797-405d-8dd9-2a2bfaa1eae0/800_norwegianlunaobservationlounge.jpg"],
  ["luna-12", "Bar do Indulge Food Hall", "Gastronomia", "https://content.presspage.com/uploads/2627/45c50727-bcaa-4f01-82f5-701d4c09a292/800_norwegianlunaindulgelunabar.jpg"],
  ["luna-13", "Banheiro da cabine com varanda", "Cabines", "https://content.presspage.com/uploads/2627/40e22075-a1e0-4d57-9718-5eebed6a11ca/800_norwegianlunabalconystateroombathroom.jpg"],
  ["luna-15", "Luna Game Zone", "Lazer", "https://content.presspage.com/uploads/2627/461292aa-d5cd-4a8e-b424-b992bbb86ba2/800_gamezone_norwegianluna.jpg"],
  ["luna-16", "Parque aquático infantil", "Lazer", "https://content.presspage.com/uploads/2627/6f295e4d-cc8f-48b9-b576-d948fc399cf3/800_kidsaquapark_norwegianluna.jpg"],
  ["cabine-interna", "Cabine interna do Norwegian Luna", "Cabines", "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--aa2b707e-6c19-40fb-9891-a3c1ed634e6a/ncl-luna-cruise-stateroom-i4-ia-ib-if-ix-camera-1.jpg?preferwebp=true"],
  ["cabine-varanda", "Cabine com varanda do Norwegian Luna", "Cabines", "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--8695ddc5-9df9-452a-a86d-e6f034261c22/ncl-luna-cruise-stateroom-b9-b1-b4-ba-bb-bf-bx-stateroom-camera-1.jpg?preferwebp=true"],
  ["cabine-haven", "Quarto da suíte duplex The Haven", "Cabines", "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--f2aa1b99-4e88-4503-a7b5-924a61f4ca85/ncl-luna-cruise-stateroom-h8-havenduplex-bedroom.jpg?preferwebp=true"],
  ["cabine-suite", "Sala da suíte com varanda voltada para a proa", "Cabines", "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--adb8011c-2c4b-4498-93e5-2a68356668e3/ncl-luna-cruise-stateroom-sk-camera-2.jpg?preferwebp=true"],
] as const;

const captions = Object.fromEntries(MEDIA.map(([id, label]) => [id, label]));
const tiles = (["luna-05", "luna-12", "cabine-varanda"] as const).map((photo) => ({
  photo, alt: captions[photo], label: { "luna-05": "Lazer a bordo", "luna-12": "Gastronomia", "cabine-varanda": "Cabines" }[photo],
}));
// Representative cabin images from NCL's Norwegian Luna category detail page.
const extraCabinAssets = {
  "cabine-studio": "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--399b1a10-83fa-4968-907d-8e4200ff836a/NCL-LUNA-Cruise-Stateroom-T1-jpeg.webp?preferwebp=true&quality=100&width=915",
  "cabine-vista-mar": "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--15df9cb5-eea1-4906-9c11-d61a285d4a94/NCL-LUNA-Cruise-Stateroom-OB-OX-Camera-1-jpeg.webp?preferwebp=true&quality=100&width=915",
  "cabine-club-varanda": "https://www.ncl.com/adobe/dynamicmedia/deliver/dm-aid--f14f28e7-7403-490e-ad68-48957a455ea6/NCL-LUNA-Cruise-Stateroom-M4-MA-Camera-1-jpeg.webp?preferwebp=true&quality=100&width=915",
};
const cabins: Record<string, string> = {
  Studio: "cabine-studio", Interna: "cabine-interna", "Vista para o mar": "cabine-vista-mar",
  Varanda: "cabine-varanda", "Club Balcony Suite": "cabine-club-varanda",
  Suítes: "cabine-suite", "The Haven": "cabine-haven",
};
const experiences: Record<string, string> = { "ar-livre": "luna-08", aventura: "luna-05", gastronomia: "luna-12", shows: "elton-show", "bem-estar": "luna-10" };

export function withLunaPreviewMedia(ship: CruiseShipContent): CruiseShipContent {
  return {
    ...ship,
    assets: { ...ship.assets, "elton-show": "/images/norwegian-luna/elton-show.webp", ...extraCabinAssets, ...Object.fromEntries(MEDIA.map(([id, , , url]) => [id, url])) },
    hero: {
      ...ship.hero,
      image: "luna-03", alt: captions["luna-03"],
      caption: "Conheça o Norwegian Luna", captionSmall: "Vídeo oficial da Norwegian Cruise Line",
      videoAria: "Abrir vídeo oficial do Norwegian Luna",
    },
    tiles,
    albumTile: { image: "luna-11", alt: captions["luna-11"] },
    credit: "Imagens: Norwegian Cruise Line.",
    creditUrl: "https://www.ncl.com/newsroom/norwegian-luna",
    photos: MEDIA.map(([key, label, category]) => ({ key, label, category })),
    photoCategories: ["Todas", ...new Set(MEDIA.map(([, , category]) => category))],
    cabins: { ...ship.cabins, items: ship.cabins.items.map((item) => ({ ...item, image: cabins[item.name] ?? item.image })) },
    experiences: { ...ship.experiences, tabs: ship.experiences.tabs.map((tab) => ({ ...tab, image: experiences[tab.key] ?? tab.image })) },
  };
}
