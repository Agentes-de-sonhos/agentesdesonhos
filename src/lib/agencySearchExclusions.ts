/** Legal-page search exclusions; exact host/path only. Resorts are included in the SEO pilot. */
const MUNDO_HOSTS = new Set(["omundoemcores.com.br", "www.omundoemcores.com.br"]);
const MUNDO_EXCLUDED_PATHS = new Set([
  "/politicasdeprivacidade",
  "/termosdeuso",
]);

export function isAgencySearchExcluded(hostname: string, pathname: string): boolean {
  const host = hostname.trim().toLowerCase();
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (host === "pristur.com.br" || host === "www.pristur.com.br") return true;
  return MUNDO_HOSTS.has(host) && MUNDO_EXCLUDED_PATHS.has(path);
}
