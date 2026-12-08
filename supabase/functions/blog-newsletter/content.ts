/** Regras puras do e-mail do blog (compartilhadas com o teste do app). */
type Node = { type?: string; text?: string; attrs?: Record<string, unknown>; content?: Node[] };

export const TEASER_MAX = 400;
export const SUBJECT_MAX = 150;

/** Texto corrido do artigo, para a IA ler. */
export function articleText(node: unknown, max = 6000): string {
  const out: string[] = [];
  const walk = (n: Node | undefined) => {
    if (!n || typeof n !== "object") return;
    if (typeof n.text === "string") out.push(n.text);
    if (Array.isArray(n.content)) { n.content.forEach(walk); out.push("\n"); }
  };
  walk(node as Node);
  return out.join("").replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim().slice(0, max);
}

function firstImagePath(n: Node | undefined): string | null {
  if (!n || typeof n !== "object") return null;
  if (typeof n.attrs?.path === "string") return n.attrs.path;
  const imgs = n.attrs?.images;
  if (Array.isArray(imgs)) {
    const hit = imgs.find((i) => typeof (i as { path?: unknown })?.path === "string") as { path: string } | undefined;
    if (hit) return hit.path;
  }
  for (const c of Array.isArray(n.content) ? n.content : []) {
    const p = firstImagePath(c);
    if (p) return p;
  }
  return null;
}

/** Imagem principal: a capa; sem capa, a primeira imagem do texto. Só arquivos do próprio artigo. */
export function mainImagePath(pub: { cover_path?: unknown; content?: unknown }, agencyId: string, postId: string): string | null {
  const own = (p: unknown): p is string => typeof p === "string" && p.startsWith(`${agencyId}/${postId}/`) && !p.includes("..");
  if (own(pub.cover_path)) return pub.cover_path;
  const first = firstImagePath(pub.content as Node);
  return own(first) ? first : null;
}

export const cleanTeaser = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, TEASER_MAX);
