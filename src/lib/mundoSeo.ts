import catalog from "./mundoSeoCatalog.json";

/** Public SEO pilot: exact host + verified catalogue paths, never private documents. */
export const MUNDO_ORIGIN = "https://www.omundoemcores.com.br";
export const MUNDO_SITE_NAME = "O Mundo em Cores";
export interface MundoSeoEntry { title: string; description: string; name?: string; type?: string; address?: string; sitemap?: boolean }
export const MUNDO_SEO_PAGES: Record<string, MundoSeoEntry> = {
  ...catalog,
  "/": { title: "O Mundo em Cores | Studio de Viagens", description: "Planeje sua viagem com a O Mundo em Cores: Disney, Universal Orlando e resorts no Brasil, com roteiros personalizados e atendimento de Vanessa Figueiredo." },
  "/oportunidades-novembro": { title: "Oportunidades de Novembro | O Mundo em Cores", description: "Confira as oportunidades de novembro da O Mundo em Cores: ofertas de viagens selecionadas e atendimento personalizado para planejar sua próxima viagem." },
  "/disney": { title: "Disney: parques, ingressos e hotéis | O Mundo em Cores", description: "Planeje sua viagem ao Walt Disney World com a O Mundo em Cores. Conheça parques, ingressos e hotéis Disney e solicite uma cotação personalizada." },
  "/universal": { title: "Universal Orlando: parques e hotéis | O Mundo em Cores", description: "Conheça parques, ingressos e hotéis da Universal Orlando Resort. Planeje sua viagem com atendimento personalizado da O Mundo em Cores." },
  "/resorts-brasil": { title: "Resorts no Brasil | O Mundo em Cores", description: "Explore resorts no Brasil e encontre opções para viajar em família ou a dois. Consulte hotéis e planeje sua hospedagem com a O Mundo em Cores." },
  "/ofertas": { title: "Ofertas de viagens | O Mundo em Cores", description: "Confira ofertas e pacotes de viagem da O Mundo em Cores. Conheça as condições apresentadas e solicite atendimento para sua próxima viagem." },
  "/xcaret": { title: "Xcaret: parques, hotéis e viagem personalizada | O Mundo em Cores", description: "Descubra parques, hotéis e experiências Xcaret na Riviera Maya. Planeje sua viagem ao México com atendimento personalizado da O Mundo em Cores." },
  "/club-med-neve": { title: "Club Med na neve | O Mundo em Cores", description: "Conheça os resorts Club Med na neve. Explore destinos de esqui e opções de hospedagem e planeje sua viagem com a O Mundo em Cores." },
  "/ingressos-orlando": { title: "Ingressos para parques de Orlando | O Mundo em Cores", description: "Explore ingressos Disney e Universal para sua viagem a Orlando. Selecione as experiências e solicite sua viagem com a O Mundo em Cores." },
  "/passagens-aereas": { title: "Passagens aéreas | O Mundo em Cores", description: "Planeje seus voos com a O Mundo em Cores. Informe destinos, datas e viajantes para solicitar opções de passagens aéreas para sua viagem." },
  "/cruzeiros": { title: "Cruzeiros no Brasil e no exterior | O Mundo em Cores", description: "Explore armadoras e destinos de cruzeiros no Brasil e no exterior. Escolha os meses de interesse e solicite sua viagem com a O Mundo em Cores." },
  "/cruzeiros/temporada-brasileira-2026-2027": { title: "Cruzeiros Brasil 2026–2027 | O Mundo em Cores", description: "Conheça navios e roteiros da temporada brasileira de cruzeiros 2026–2027. Planeje sua viagem com atendimento da O Mundo em Cores." },
  "/cruzeiros/temporada-brasileira-2026-2027/roteiros": { title: "Roteiros de cruzeiros 2026–2027 | O Mundo em Cores", description: "Explore os roteiros apresentados para a temporada de cruzeiros 2026–2027 e solicite sua viagem com a O Mundo em Cores." },
  "/cruzeiros/encontre-seu-cruzeiro": { title: "Encontre seu cruzeiro | O Mundo em Cores", description: "Conheça opções de cruzeiros conforme suas preferências de viagem e solicite atendimento personalizado da O Mundo em Cores." },
  "/locacao-de-carro": { title: "Locação de carro para sua viagem | O Mundo em Cores", description: "Planeje a locação de carro para sua viagem. Informe destino, período e preferências e solicite opções com a O Mundo em Cores." },
  "/seguro-viagem": { title: "Seguro viagem | O Mundo em Cores", description: "Conheça informações sobre seguro viagem. Informe destino e período para solicitar opções de proteção com a O Mundo em Cores." },
};
export function isMundoSeoHost(hostname: string = ""): boolean {
  return ["omundoemcores.com.br", "www.omundoemcores.com.br"].includes(hostname.trim().toLowerCase());
}
export function mundoSeoPage(hostname: string, pathname: string) {
  if (!isMundoSeoHost(hostname)) return null;
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const page = MUNDO_SEO_PAGES[path];
  return page ? { ...page, canonical: `${MUNDO_ORIGIN}${path}` } : null;
}

/** Structured data describes catalogue facts, never invented ratings, prices or availability. */
export function mundoPageJsonLd(pathname: string, phone?: string | null) {
  const page = mundoSeoPage("omundoemcores.com.br", pathname);
  if (!page) return undefined;
  const digits = (phone ?? "").replace(/\D/g, "");
  const telephone = /^\d{10,11}$/.test(digits) ? `+55${digits}` : /^55\d{10,11}$/.test(digits) ? `+${digits}` : undefined;
  const agency = { "@type": "TravelAgency", "@id": `${MUNDO_ORIGIN}/#agency`, name: MUNDO_SITE_NAME, url: `${MUNDO_ORIGIN}/`, ...(telephone ? { telephone } : {}) };
  return { "@context": "https://schema.org", "@graph": [
    agency,
    { "@type": "WebSite", "@id": `${MUNDO_ORIGIN}/#website`, name: MUNDO_SITE_NAME, url: `${MUNDO_ORIGIN}/`, publisher: { "@id": agency["@id"] } },
    { "@type": "WebPage", "@id": `${page.canonical}#webpage`, name: page.title, description: page.description, url: page.canonical, isPartOf: { "@id": `${MUNDO_ORIGIN}/#website` }, publisher: { "@id": agency["@id"] },
      ...(page.name ? { mainEntity: { "@type": page.type ?? "Service", name: page.name, url: page.canonical, ...(page.address ? { address: page.address } : {}), ...(page.type === "Service" ? { provider: { "@id": agency["@id"] } } : {}) } } : {}) },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: MUNDO_SITE_NAME, item: `${MUNDO_ORIGIN}/` },
      ...(page.canonical === `${MUNDO_ORIGIN}/` ? [] : [{ "@type": "ListItem", position: 2, name: page.name ?? page.title.split(" | ")[0], item: page.canonical }]),
    ] },
  ] };
}
