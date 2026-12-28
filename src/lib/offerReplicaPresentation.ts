// Sites that use the same layout as the IMM offer showcase. Not a tenant/CRM
// alias: every offer and request continues to belong to the current domain.
const REPLICA_HOSTS = new Set([
  "curtiviagens.com.br",
  "requinteturismo.com.br",
  "pristur.com.br",
  "shoppingviagens.com.br",
  "innovati.tur.br",
  "omundoemcores.com.br",
  "destinoscomaju.com.br",
  "bardelliviagens.com.br",
  "bardelli-mundo.preview.local",
]);

export function hasReplicatedOffersHome(hostname: string): boolean {
  return REPLICA_HOSTS.has(hostname.toLowerCase().replace(/^www\./, ""));
}

/** Live Destinos com a Ju only; actual section enablement still comes from its tenant. */
export function destinosJuOfferHomeOrder(hasPublishedOffers: boolean): Record<string, number> {
  return {
    signature: 1,
    ...(hasPublishedOffers ? { offers: 1.2 } : {}),
    orlando: 2.5, // The flight showcase immediately precedes the parks in this section.
    destinations: 3,
    resorts: 3.5,
    authority: 4,
    modules: 4.5, // Xcaret
  };
}
