/** Run with bun scripts/generate-mundo-seo.ts. Reads existing catalogues; no Cloud writes. */
import { readFileSync, writeFileSync } from 'node:fs';
import { BRAZIL_RESORTS } from '../src/components/resorts-brasil/resortsData';
import { getResortPage } from '../src/components/hotel-page/resortsCatalog';
import { DISNEY_HOTELS } from '../src/components/landing/disney/disneyHotelsCatalog';
import { UNIVERSAL_HOTEL_TEXTS, getUniversalHotelPage } from '../src/components/landing/universal/universalHotelsCatalog';
const CLUB_MED_SNOW = ['asia', 'europa-america', 'franca-a', 'franca-b'].flatMap(file => JSON.parse(readFileSync(`src/lib/clubMedSnow/data/${file}.json`, 'utf8')));
import { CIRCUITS, findCircuit } from '../src/lib/circuits';
import { GRUPO_JAPAO_2027 } from '../src/lib/circuits/grupoJapao2027';
import { ORLANDO_MAGICA_GROUPS } from '../src/lib/circuits/orlandoMagica';
import { CRUISE_SHIPS, INTERNATIONAL_CRUISE_SHIPS } from '../src/lib/cruiseShips';
import disney from '../src/lib/cruiseShips/data/disney-cruise-line.editorial.json';
import { BAGAGEM_DISNEY_SHIPS } from '../src/lib/cruiseShips/disneyAgencyRelease';
import { resolveContentPages } from '../src/lib/agencySiteContentPages';

const pages: Record<string, { title: string; description: string; name: string; type: string; address?: string; sitemap?: boolean }> = {};
function add(path: string, name: string, description: string, type = 'Service', address?: string, sitemap = true) {
  if (pages[path]) throw new Error(`Duplicate ${path}`);
  pages[path] = { name, title: `${name} | O Mundo em Cores`, description, type, ...(address ? { address } : {}), ...(sitemap ? {} : { sitemap }) };
}
for (const entry of BRAZIL_RESORTS) {
  const h = getResortPage(entry.slug);
  if (!h) throw new Error(`Missing resort ${entry.slug}`);
  add(`/resorts-brasil/${h.slug}`, h.name, `Conheça ${h.name}${h.city ? ` em ${h.city}` : ''}. Veja informações de hospedagem e solicite sua viagem com a O Mundo em Cores.`, 'Hotel', h.address);
}
for (const h of DISNEY_HOTELS) add(`/disney/hoteis/${h.slug}`, h.name, `Conheça ${h.name} no Walt Disney World. Confira a apresentação desta hospedagem e planeje sua viagem com a O Mundo em Cores.`, h.kind === 'camping' ? 'Campground' : 'Hotel', h.address);
for (const slug of Object.keys(UNIVERSAL_HOTEL_TEXTS)) {
  const h = getUniversalHotelPage(slug);
  if (!h) throw new Error(`Missing Universal hotel ${slug}`);
  add(`/universal/hoteis/${slug}`, h.name, `Conheça ${h.name} na Universal Orlando. Veja informações de hospedagem e planeje sua viagem com a O Mundo em Cores.`, 'Hotel', h.address);
}
for (const h of CLUB_MED_SNOW) add(`/club-med-neve/${h.slug}`, h.name, `Conheça ${h.name}${h.country ? ` em ${h.country}` : ''}. Confira informações sobre férias na neve e solicite sua viagem com a O Mundo em Cores.`, 'Hotel', [h.village, h.region, h.country].filter(Boolean).join(', '));
for (const c of [...CIRCUITS, GRUPO_JAPAO_2027, ...ORLANDO_MAGICA_GROUPS]) {
  if (findCircuit(c.slug, 'omundoemcores.com.br')) add(`/circuitos/${c.slug}`, c.title, `Explore ${c.title}. Conheça o roteiro, os serviços apresentados e solicite uma viagem personalizada com a O Mundo em Cores.`, 'TouristTrip');
}
for (const s of CRUISE_SHIPS) add(`/cruzeiros/${s.lineSlug}/${s.shipSlug}`, s.shipName, `Conheça ${s.shipName}, da ${s.lineName}. Explore as informações do navio e solicite seu cruzeiro com a O Mundo em Cores.`);
for (const s of INTERNATIONAL_CRUISE_SHIPS) if (s.shipSlug === 'norwegian-luna') add(`/cruzeiros/${s.lineSlug}/${s.shipSlug}`, s.shipName, `Conheça ${s.shipName}, da ${s.lineName}. Explore as informações do navio e solicite seu cruzeiro com a O Mundo em Cores.`, 'Service', undefined, false);
for (const key of BAGAGEM_DISNEY_SHIPS) {
  const s = disney.ships.find(s => s.shipSlug === `disney-${key}`);
  if (!s) throw new Error(`Missing Disney ship ${key}`);
  add(`/cruzeiros/${s.lineSlug}/${s.shipSlug}`, s.shipName, `Conheça ${s.shipName}, da Disney Cruise Line. Explore as informações do navio e planeje seu cruzeiro com a O Mundo em Cores.`);
}
for (const p of resolveContentPages('omundoemcores.com.br')) add(p.path, p.title, `Conheça ${p.title} com a O Mundo em Cores. Confira informações e planeje sua próxima viagem com atendimento personalizado.`, 'WebPage');
writeFileSync('src/lib/mundoSeoCatalog.json', JSON.stringify(pages, null, 2) + '\n');
console.log(`Generated ${Object.keys(pages).length} catalogue pages`);
