// Sites that use the same layout as the IMM offer showcase. Not a tenant/CRM
// alias: every offer and request continues to belong to the current domain.
const REPLICA_HOSTS = new Set([
  "curtiviagens.com.br",
  "pristur.com.br",
  "shoppingviagens.com.br",
  "innovati.tur.br",
  "omundoemcores.com.br",
]);

export function hasReplicatedOffersHome(hostname: string): boolean {
  return REPLICA_HOSTS.has(hostname.toLowerCase().replace(/^www\./, ""));
}
