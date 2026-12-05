import photo0 from "@/assets/disney-cruise-drafts/disney-magic-magic-candidato-1.jpg.asset.json";
import photo1 from "@/assets/disney-cruise-drafts/disney-magic-magic-candidato-2.jpg.asset.json";
import photo2 from "@/assets/disney-cruise-drafts/disney-magic-magic-candidato-3.jpg.asset.json";
import photo3 from "@/assets/disney-cruise-drafts/disney-magic-magic-candidato-4.jpg.asset.json";
import photo4 from "@/assets/disney-cruise-drafts/disney-magic-magic-candidato-6.jpg.asset.json";
import photo5 from "@/assets/disney-cruise-drafts/disney-wonder-wonder-candidato-1.jpg.asset.json";
import photo6 from "@/assets/disney-cruise-drafts/disney-wonder-wonder-candidato-2.jpg.asset.json";
import photo7 from "@/assets/disney-cruise-drafts/disney-dream-dream-candidato-1.jpg.asset.json";
import photo8 from "@/assets/disney-cruise-drafts/disney-dream-dream-candidato-2.jpg.asset.json";
import photo9 from "@/assets/disney-cruise-drafts/disney-dream-dream-candidato-4.jpg.asset.json";
import photo10 from "@/assets/disney-cruise-drafts/disney-dream-dream-candidato-5.jpg.asset.json";
import photo11 from "@/assets/disney-cruise-drafts/disney-fantasy-fantasy-candidato-1.jpg.asset.json";
import photo12 from "@/assets/disney-cruise-drafts/disney-fantasy-fantasy-candidato-2.jpg.asset.json";
import photo13 from "@/assets/disney-cruise-drafts/disney-fantasy-fantasy-candidato-3.jpg.asset.json";
import photo14 from "@/assets/disney-cruise-drafts/disney-wish-wish-candidato-1.jpg.asset.json";
import photo15 from "@/assets/disney-cruise-drafts/disney-wish-wish-candidato-2.jpg.asset.json";
import photo16 from "@/assets/disney-cruise-drafts/disney-wish-wish-candidato-3.jpg.asset.json";
import photo17 from "@/assets/disney-cruise-drafts/disney-wish-wish-candidato-5.jpg.asset.json";
import photo18 from "@/assets/disney-cruise-drafts/disney-wish-wish-candidato-7.jpg.asset.json";
import photo19 from "@/assets/disney-cruise-drafts/disney-wish-wish-candidato-8.jpg.asset.json";
import photo20 from "@/assets/disney-cruise-drafts/disney-treasure-treasure-candidato-1.jpg.asset.json";
import photo21 from "@/assets/disney-cruise-drafts/disney-treasure-treasure-candidato-2.jpg.asset.json";
import photo22 from "@/assets/disney-cruise-drafts/disney-treasure-treasure-candidato-3.jpg.asset.json";
import photo23 from "@/assets/disney-cruise-drafts/disney-treasure-treasure-candidato-4.jpg.asset.json";
import photo24 from "@/assets/disney-cruise-drafts/disney-treasure-treasure-candidato-5.jpg.asset.json";
import photo25 from "@/assets/disney-cruise-drafts/disney-treasure-treasure-candidato-6.jpg.asset.json";
import photo26 from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-1.jpg.asset.json";
import photo27 from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-2.jpg.asset.json";
import photo28 from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-3.jpg.asset.json";
import photo29 from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-4.jpg.asset.json";
import photo30 from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-5.jpg.asset.json";
import photo31 from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-6.jpg.asset.json";
import photo32 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-1.jpg.asset.json";
import photo33 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-2.jpg.asset.json";
import photo34 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-3.jpg.asset.json";
import photo35 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-4.jpg.asset.json";
import photo36 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-5.jpg.asset.json";
import photo37 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-6.jpg.asset.json";
import photo38 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-7.jpg.asset.json";
import photo39 from "@/assets/disney-cruise-drafts/disney-adventure-adventure-candidato-8.jpg.asset.json";
import photo40 from "@/assets/disney-cruise-drafts/disney-believe-believe-candidato-1.jpg.asset.json";
import photo41 from "@/assets/disney-cruise-drafts/disney-believe-believe-candidato-2.jpg.asset.json";
import photo42 from "@/assets/disney-cruise-drafts/disney-fantasy-fantasy-exterior-reviewed.jpg.asset.json";
import type { CruiseShipContent } from "./types";
import bagagemCabinManifest from "./data/bagagem-disney-cabins.json";

const bagagemCabins: Record<string, Record<string, { path: string; render: boolean }>> = bagagemCabinManifest;

export const DISNEY_PREVIEW_PHOTOS = [
{ ...{"ship": "disney-magic", "key": "magic-candidato-1", "label": "Exterior: Disney Magic", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/beginners-guide-to-the-disney-magic/"}, url: photo0.url },
{ ...{"ship": "disney-magic", "key": "magic-candidato-2", "label": "Área adulta: Cove Café", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/beginners-guide-to-the-disney-magic/"}, url: photo1.url },
{ ...{"ship": "disney-magic", "key": "magic-candidato-3", "label": "Clube juvenil: Vibe", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/beginners-guide-to-the-disney-magic/"}, url: photo2.url },
{ ...{"ship": "disney-magic", "key": "magic-candidato-4", "label": "Cabine interna padrão", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/beginners-guide-to-the-disney-magic/"}, url: photo3.url },
{ ...{"ship": "disney-magic", "key": "magic-candidato-6", "label": "Exterior: vista geral", "category": "Exterior", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/magic/"}, url: photo4.url },
{ ...{"ship": "disney-wonder", "key": "wonder-candidato-1", "label": "Gastronomia: Triton’s", "category": "Gastronomia", "render": false, "source": "https://disneyparksblog.com/dcl/beginners-guide-to-the-disney-wonder-cruise-ship/"}, url: photo5.url },
{ ...{"ship": "disney-wonder", "key": "wonder-candidato-2", "label": "Cabine externa com varanda", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/beginners-guide-to-the-disney-wonder-cruise-ship/"}, url: photo6.url },
{ ...{"ship": "disney-dream", "key": "dream-candidato-1", "label": "Exterior: Disney Dream", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/first-look-disney-dream-updates-coming-this-fall/"}, url: photo7.url },
{ ...{"ship": "disney-dream", "key": "dream-candidato-2", "label": "Cabine familiar com vista externa", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/first-look-disney-dream-updates-coming-this-fall/"}, url: photo8.url },
{ ...{"ship": "disney-dream", "key": "dream-candidato-4", "label": "Gastronomia: Enchanted Garden", "category": "Gastronomia", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/dream/"}, url: photo9.url },
{ ...{"ship": "disney-dream", "key": "dream-candidato-5", "label": "Cabine: varanda", "category": "Cabines", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/dream/"}, url: photo10.url },
{ ...{"ship": "disney-fantasy", "key": "fantasy-candidato-1", "label": "Área adulta: Ooh La La", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/disney-fantasy-itineraries/"}, url: photo11.url },
{ ...{"ship": "disney-fantasy", "key": "fantasy-candidato-2", "label": "Área adulta: The Tube", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/disney-fantasy-itineraries/"}, url: photo12.url },
{ ...{"ship": "disney-fantasy", "key": "fantasy-candidato-3", "label": "Cabine interna com Magical Porthole", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/disney-fantasy-itineraries/"}, url: photo13.url },
{ ...{"ship": "disney-wish", "key": "wish-candidato-1", "label": "Cabine: decoração e varanda", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/photo-tour-explore-the-themed-disney-wish-stateroom-hallways/"}, url: photo14.url },
{ ...{"ship": "disney-wish", "key": "wish-candidato-2", "label": "Interior: lustre do Nightingale’s", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/photo-tour-explore-the-themed-disney-wish-stateroom-hallways/"}, url: photo15.url },
{ ...{"ship": "disney-wish", "key": "wish-candidato-3", "label": "Exterior: pôr do sol", "category": "Exterior", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/wish/"}, url: photo16.url },
{ ...{"ship": "disney-wish", "key": "wish-candidato-5", "label": "Entretenimento: Wonderland Cinema", "category": "Ambientes", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/wish/"}, url: photo17.url },
{ ...{"ship": "disney-wish", "key": "wish-candidato-7", "label": "Cabine: beliches (confirmar categoria)", "category": "Cabines", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/wish/"}, url: photo18.url },
{ ...{"ship": "disney-wish", "key": "wish-candidato-8", "label": "Cabine: varanda comunicante (confirmar categoria)", "category": "Cabines", "render": false, "source": "https://disneycruise.disney.go.com/en-eu/ships/wish/"}, url: photo19.url },
{ ...{"ship": "disney-treasure", "key": "treasure-candidato-1", "label": "Exterior: Disney Treasure", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/disney-treasure-grand-hall/"}, url: photo20.url },
{ ...{"ship": "disney-treasure", "key": "treasure-candidato-2", "label": "Interior: Grand Hall", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/disney-treasure-grand-hall/"}, url: photo21.url },
{ ...{"ship": "disney-treasure", "key": "treasure-candidato-3", "label": "Bar: Haunted Mansion Parlor", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/disney-treasure-grand-hall/"}, url: photo22.url },
{ ...{"ship": "disney-treasure", "key": "treasure-candidato-4", "label": "Gastronomia: Plaza de Coco", "category": "Gastronomia", "render": false, "source": "https://disneyparksblog.com/dcl/disney-treasure-grand-hall/"}, url: photo23.url },
{ ...{"ship": "disney-treasure", "key": "treasure-candidato-5", "label": "Cabine do Disney Treasure", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/disney-treasure-grand-hall/"}, url: photo24.url },
{ ...{"ship": "disney-treasure", "key": "treasure-candidato-6", "label": "Render oficial: Sarabi, espaço inspirado em O Rei Leão", "category": "Ambientes", "render": true, "source": "https://disneycruise.disney.go.com/en-eu/ships/treasure/"}, url: photo25.url },
{ ...{"ship": "disney-destiny", "key": "destiny-candidato-1", "label": "Exterior: chegada do Destiny", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/disney-destiny-updates-latest-news-from-the-heroes-and-villains-ship/"}, url: photo26.url },
{ ...{"ship": "disney-destiny", "key": "destiny-candidato-2", "label": "Exterior: popa", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/disney-destiny-updates-latest-news-from-the-heroes-and-villains-ship/"}, url: photo27.url },
{ ...{"ship": "disney-destiny", "key": "destiny-candidato-3", "label": "Interior: Grand Hall e estátua do Pantera Negra", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/disney-destiny-updates-latest-news-from-the-heroes-and-villains-ship/"}, url: photo28.url },
{ ...{"ship": "disney-destiny", "key": "destiny-candidato-4", "label": "Cabine: varanda", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/disney-destiny-updates-latest-news-from-the-heroes-and-villains-ship/"}, url: photo29.url },
{ ...{"ship": "disney-destiny", "key": "destiny-candidato-5", "label": "Banheiro da Hero Suite", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/disney-destiny-updates-latest-news-from-the-heroes-and-villains-ship/"}, url: photo30.url },
{ ...{"ship": "disney-destiny", "key": "destiny-candidato-6", "label": "Banheiro da IncrediSuite", "category": "Cabines", "render": false, "source": "https://disneyparksblog.com/dcl/disney-destiny-updates-latest-news-from-the-heroes-and-villains-ship/"}, url: photo31.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-1", "label": "Exterior: chegada a Singapura", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo32.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-2", "label": "Imagination Garden", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo33.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-3", "label": "Marvel Landing", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo34.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-4", "label": "Wayfinder Bay", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo35.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-5", "label": "Discovery Reef", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo36.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-6", "label": "Toboáguas Woody e Jessie", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo37.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-7", "label": "San Fransokyo Street", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo38.url },
{ ...{"ship": "disney-adventure", "key": "adventure-candidato-8", "label": "Town Square", "category": "Ambientes", "render": false, "source": "https://disneyparksblog.com/dcl/a-first-look-aboard-the-disney-adventure/"}, url: photo39.url },
{ ...{"ship": "disney-believe", "key": "believe-candidato-1", "label": "Render oficial: Oaken’s Table", "category": "Ambientes", "render": true, "source": "https://disneyparksblog.com/dcl/what-is-on-disney-believe-ship/"}, url: photo40.url },
{ ...{"ship": "disney-believe", "key": "believe-candidato-2", "label": "Render oficial: espetáculo Encanto", "category": "Ambientes", "render": true, "source": "https://disneyparksblog.com/dcl/what-is-on-disney-believe-ship/"}, url: photo41.url },
{ ...{"ship": "disney-fantasy", "key": "fantasy-exterior-reviewed", "label": "Exterior: Disney Fantasy", "category": "Exterior", "render": false, "source": "https://disneyparksblog.com/dcl/disney-fantasy-itineraries/"}, url: photo42.url }
];

export const DISNEY_PREVIEW_VIDEOS: Record<string, { id: string; title: string }> = {
  "disney-magic": {
    "id": "Z6Evqg_byB4",
    "title": "Bastidores de Tangled: The Musical no Disney Magic"
  },
  "disney-wonder": {
    "id": "pAisyO7NAeM",
    "title": "Disney Wonder: a experiência no Alasca"
  },
  "disney-fantasy": {
    "id": "KoBDlrs7N5I",
    "title": "Disney Fantasy: uma visita ao Royal Court Royal Tea"
  },
  "disney-wish": {
    "id": "oMJIrnbdpvM",
    "title": "Primeiro olhar: Disney Wish"
  },
  "disney-treasure": {
    "id": "HOLco7bOdOU",
    "title": "Disney Treasure: Spirit of Adventure"
  },
  "disney-destiny": {
    "id": "nLPuJE2a8xU",
    "title": "Primeiro olhar: Disney Destiny"
  },
  "disney-adventure": {
    "id": "1xrib0LgVAw",
    "title": "Conheça o Disney Adventure"
  },
  "disney-believe": {
    "id": "I260jqM15EE",
    "title": "Revelação oficial do Disney Believe"
  }
};

/** Cabins from the official Disney catalog are opt-in to the Bagagem release. */
export function withDisneyPreviewMedia(ship: CruiseShipContent, includeBagagemCabins = false): CruiseShipContent {
  const photos = DISNEY_PREVIEW_PHOTOS.filter(p => p.ship === ship.shipSlug);
  const assets = Object.fromEntries(photos.map(p => [p.key, p.url]));
  const hero = photos.find(p => p.category === "Exterior") ?? photos[0];
  const cabinMatch: Record<string, Record<string, string>> = {
    "disney-magic": { "Interna": "magic-candidato-4" },
    "disney-wonder": { "Varanda": "wonder-candidato-2" },
    "disney-dream": { "Externa": "dream-candidato-2", "Varanda": "dream-candidato-5" },
    "disney-fantasy": { "Interna": "fantasy-candidato-3" },
    "disney-wish": { "Varanda": "wish-candidato-1" },
    "disney-destiny": { "Varanda": "destiny-candidato-4" },
  };
  const approvedCabins = includeBagagemCabins ? bagagemCabins[ship.shipSlug] : undefined;
  for (const [category, meta] of Object.entries(approvedCabins ?? {})) {
    assets[`bagagem-cabin-${category}`] = meta.path;
  }
  return { ...ship, assets,
    photos: photos.map(p => ({ key: p.key, label: `${p.render && !p.label.startsWith("Render") ? "Render oficial · " : ""}${p.label}`, category: p.category })),
    photoCategories: ["Todas", ...new Set(photos.map(p => p.category))],
    hero: hero ? { image: hero.key, video: null, alt: hero.label, caption: ship.shipName, captionSmall: hero.render ? "Imagem de conceito · Render oficial" : hero.label, videoAria: `Ver vídeo e fotos do ${ship.shipName}` } : ship.hero,
    tiles: photos.filter(p => p !== hero).slice(0, 3).map(p => ({ photo: p.key, alt: p.label, label: p.render ? `Render oficial · ${p.label}` : p.label })),
    albumTile: { image: photos.at(-1)?.key ?? "", alt: "" },
    credit: `© Disney.${photos.some(p => p.render) ? " Imagens de conceito identificadas como render." : ""}`,
    creditUrl: hero?.source,
    cabins: { ...ship.cabins, items: ship.cabins.items.map(c => {
      const approved = approvedCabins?.[c.name];
      if (approved) return { ...c, image: `bagagem-cabin-${c.name}`, imageIsRender: approved.render };
      const key = cabinMatch[ship.shipSlug]?.[c.name];
      return { ...c, image: key && assets[key] ? key : null };
    }) },
    experiences: { ...ship.experiences, tabs: ship.experiences.tabs.map(t => ({ ...t,
      image: photos.find(p => t.key === "dining" ? p.category === "Gastronomia" : t.key === "wellness" ? /Área adulta/.test(p.label) : t.key === "family" ? /Clube juvenil|Imagination Garden/.test(p.label) : false)?.key ?? ""
    })) },
  };
}
