import DOMPurify from "dompurify";

/** Escapa texto digitado por usuários antes de entrar em HTML montado como string. */
export function escapeHtml(value: unknown): string {
  if (value == null) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const KEEP_ATTRS = ["target", "crossorigin"];
// Padrão da biblioteca acrescido de `blob:` (imagens locais já carregadas).
const SAFE_URI = /^(?:(?:https?|mailto|tel|sms|blob):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i;

/**
 * Documento completo de impressão (PDF pelo navegador): mantém layout, estilos e
 * imagens, remove scripts, manipuladores de evento e links `javascript:`.
 */
export function sanitizePrintDocument(html: string): string {
  const clean = DOMPurify.sanitize(html, {
    WHOLE_DOCUMENT: true,
    ADD_TAGS: ["meta", "title"],
    ADD_ATTR: [...KEEP_ATTRS, "charset"],
    ALLOWED_URI_REGEXP: SAFE_URI,
    FORBID_TAGS: ["form", "input", "textarea", "select", "iframe", "object", "embed"],
  });
  return `<!DOCTYPE html>${clean}`;
}

/** Trecho de HTML inserido na própria página (ex.: captura do cartão para PDF). */
export function sanitizePrintFragment(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_ATTR: KEEP_ATTRS,
    ALLOWED_URI_REGEXP: SAFE_URI,
    FORBID_TAGS: ["form", "input", "textarea", "select", "iframe", "object", "embed", "style"],
  });
}
