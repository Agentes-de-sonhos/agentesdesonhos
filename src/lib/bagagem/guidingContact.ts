import { resolveSiteProfile } from "@/lib/agencySiteProfile";

/** Same approved contact as the official site's footer, not the group invite. */
export function bagagemGuidingContactHref() {
  const number = resolveSiteProfile("bagagemnamao.com.br").footer?.whatsapp?.replace(/\D/g, "");
  if (!number) return null;
  return `https://wa.me/${number.startsWith("55") ? number : `55${number}`}`;
}