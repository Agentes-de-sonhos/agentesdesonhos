export type BroadwayShow = {
  slug: string; title: string; genre?: string; venue: string; address: string;
  supplier: string; venueSource: string; venueSourceLabel: string; mediaKit: string;
  seats: string; seatNote: string; maps: string; mapsEmbed: string;
  videoEmbed?: string; videoUrl?: string;
  gallery: readonly { file: string; label: string; alt: string; credit?: string }[];
  sectors: readonly string[]; facts: readonly { label: string; value: string; note: string }[];
  paragraphs: readonly string[]; faq: readonly (readonly [string,string])[];
};

import { chicago } from "./chicago";
import { lote01 } from "./lote01";
import { lote02 } from "./lote02";

export const shows: readonly BroadwayShow[] = [
  {
    ...chicago,
    slug: "chicago",
    venueSourceLabel: "Shubert Organization",
    sectors: ["Orquestra", "Mezanino dianteiro", "Mezanino traseiro"],
    seatNote: "Orquestra no nível do palco; mezanino dianteiro e traseiro no piso superior.",
    videoEmbed: `https://www.youtube-nocookie.com/embed/${chicago.videoId}?autoplay=1`,
    videoUrl: `https://www.youtube.com/watch?v=${chicago.videoId}`,
    faq: [...chicago.faq, ["Há legendas em português?", "Chicago é apresentado em inglês. A produção anuncia legendas em português pelo GalaPro em sessões elegíveis. Confirme disponibilidade e eventual custo antes de reservar."]],
  },
  ...lote01,
  ...lote02,
];
