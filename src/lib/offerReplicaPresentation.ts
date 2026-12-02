// The four sites that share the IMM Réveillon showcase. Not a tenant/CRM
// alias: every offer and request continues to belong to the current domain.
const REPLICA_HOSTS = new Set([
  "curtiviagens.com.br",
  "pristur.com.br",
  "shoppingviagens.com.br",
  "innovati.tur.br",
]);

export function hasReplicatedOffersHome(hostname: string): boolean {
  return REPLICA_HOSTS.has(hostname.toLowerCase().replace(/^www\./, ""));
}
