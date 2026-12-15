// Opt-in edge pilot: no deployment, Worker route, or DNS is configured by this file.
const HOSTS = new Set(["omundoemcores.com.br", "www.omundoemcores.com.br"]);
const url = "https://www.omundoemcores.com.br/";
const image = new URL("og/share-mundo.jpg", url).href;
const title = "O Mundo em Cores | Studio de Viagens";
const description = "Consultoria exclusiva · Experiências sob medida com Vanessa Figueiredo. Planeje sua viagem com atendimento personalizado.";
const alt = "Logotipo do Studio de Viagens O Mundo em Cores";
const meta = {
  property: {
    "og:type": "website",
    "og:site_name": "O Mundo em Cores",
    "og:locale": "pt_BR",
    "og:url": url,
    "og:title": title,
    "og:description": description,
    "og:image": image,
    "og:image:secure_url": image,
    "og:image:type": "image/jpeg",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
  },
  name: {
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": alt,
  },
};
const escape = (value) => value.replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const tags = Object.entries(meta).flatMap(([attribute, fields]) =>
  Object.entries(fields).map(([key, value]) => `<meta ${attribute}="${key}" content="${escape(value)}">`)).join("\n");

export function isMundoHome(request) {
  const target = new URL(request.url);
  return request.method === "GET" && target.protocol === "https:" &&
    HOSTS.has(target.hostname) && !target.port && target.pathname === "/";
}

export function rewriteMundoHome(response, Rewriter) {
  if (response.status !== 200 || !/^text\/html(?:\s*;|$)/i.test(response.headers.get("content-type") ?? "") ||
      /attachment/i.test(response.headers.get("content-disposition") ?? "")) return response;
  // Remove only social tags in the initial head, leaving body, JS, redirects, SEO
  // title/canonical and every ordinary response header intact, barring validators.
  const out = new Rewriter()
    .on('head meta', { element(el) {
      const key = (el.getAttribute("property") ?? el.getAttribute("name") ?? "").toLowerCase();
      if (key.startsWith("og:") || key.startsWith("twitter:")) el.remove();
    } })
    .on("head", { element(el) { el.append(tags, { html: true }); } })
    .transform(response);
  const headers = new Headers(out.headers);
  for (const key of ["content-length", "etag", "last-modified", "digest", "content-digest"]) headers.delete(key);
  return new Response(out.body, { status: out.status, statusText: out.statusText, headers });
}

export async function handlePilot(request, originFetch, Rewriter) {
  if (!isMundoHome(request)) return originFetch(request);
  const headers = new Headers(request.headers);
  // Avoid returning an origin 304 before the new representation can be read.
  for (const key of ["if-none-match", "if-modified-since", "range", "if-range"]) headers.delete(key);
  const upstream = await originFetch(new Request(request, { headers, redirect: "manual" }));
  return rewriteMundoHome(upstream, Rewriter);
}

export default {
  fetch(request) {
    return handlePilot(request, (upstream) => fetch(upstream), HTMLRewriter);
  },
};
