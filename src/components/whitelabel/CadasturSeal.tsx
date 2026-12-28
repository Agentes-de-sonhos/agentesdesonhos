import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import cadasturSeal from "@/assets/whitelabel/selo-cadastur.png.asset.json";
import certLimites from "@/assets/whitelabel/certificado-cadastur-100-limites.jpg.asset.json";
import certMundo from "@/assets/whitelabel/certificado-cadastur-o-mundo-em-cores.jpg.asset.json";
import certParaiso from "@/assets/paraiso/certificado-cadastur.pdf.asset.json";
import certJu from "@/assets/whitelabel/certificado-cadastur-destinos-com-a-ju.jpg.asset.json";
import certCurti from "@/assets/whitelabel/certificado-cadastur-curti.jpg.asset.json";
import certEssya from "@/assets/whitelabel/certificado-cadastur-essyatur.jpg.asset.json";
import certPristur from "@/assets/whitelabel/certificado-cadastur-pristur.png.asset.json";
import certJe from "@/assets/whitelabel/certificado-cadastur-je-viagens.webp.asset.json";
import certRequinte from "@/assets/requinte/certificado-cadastur.png.asset.json";
import { generatorPreviewContext } from "@/lib/siteGeneratorPreviewRegistry";

interface CadasturCertificate {
  url: string;
  agency: string;
  validityLabel?: string;
}

export const isImmCadasturHostname = (hostname?: string | null) =>
  hostname === "immturismo.com.br" || hostname === "www.immturismo.com.br";

/** Certificado por agência autorizada (hostname). */
export function cadasturCertificateFor(hostname?: string | null): CadasturCertificate | null {
  const generator = generatorPreviewContext(hostname);
  if (generator) return generator.draft.navigation.cadastur && (generator.draft.institutional.cadastur || generator.draft.institutional.certificate) ? { url: generator.draft.institutional.certificate || "", agency: generator.profile.about?.title || "Agência" } : null;
  const h = hostname ?? "";
  if (h === "briefing-26-v1.preview.local" || h === "requinteturismo.com.br" || h === "www.requinteturismo.com.br") return {
    url: certRequinte.url,
    agency: "Requinte Turismo",
    validityLabel: "26/11/2026 a 26/11/2028",
  };
  if (isImmCadasturHostname(h)) return {
    url: "/imm-turismo/certificado-cadastur-2026-2028.webp",
    agency: "IMM Turismo",
    validityLabel: "04/12/2026 a 04/12/2028",
  };
  if (h === "bagagemnamao.com.br" || h === "www.bagagemnamao.com.br") return {
    url: "/bagagem-na-mao/certificado-cadastur.webp",
    agency: "Bagagem na Mão Viagens",
    validityLabel: "07/04/2026 a 07/04/2028",
  };
  if (h === "shoppingviagens.com.br" || h === "www.shoppingviagens.com.br") return {
    url: "/shopping-viagens/certificado-cadastur.webp",
    agency: "Shopping Viagens",
    validityLabel: "07/12/2025 a 07/12/2027",
  };
  if (h === "innovati.tur.br" || h === "www.innovati.tur.br") return {
    url: "/innovati-travel/certificado-cadastur.webp",
    agency: "Innovati Travel",
    validityLabel: "23/04/2025 a 23/04/2027",
  };
  if (["briefing-21-v1.preview.local", "kaributurismo.com.br", "www.kaributurismo.com.br"].includes(h)) return {
    url: "/karibu/certificado-cadastur.webp",
    agency: "Karibu Viagens e Turismo",
    validityLabel: "08/10/2025 a 08/10/2027",
  };
  if (["briefing-22-v1.preview.local", "pristur.com.br", "www.pristur.com.br"].includes(h)) return { url: certPristur.url, agency: "Pristur Viagens" };
  // Arena: documento enviado pelo proprietário, mantido sem alterar a validade impressa.
  if (["briefing-23-v1.preview.local", "arenatravelgroup.com.br", "www.arenatravelgroup.com.br"].includes(h)) return {
    url: "/arena-travel-group/certificado-cadastur-2026-2028.webp",
    agency: "Arena Travel Group",
    validityLabel: "13/11/2026 a 13/11/2028",
  };
  // JE VIAGENS: documento original, exibido integralmente.
  if (["briefing-30-v1.preview.local", "jeviagens.tur.br", "www.jeviagens.tur.br"].includes(h)) return { url: certJe.url, agency: "JE VIAGENS", validityLabel: "09/09/2026 a 09/09/2028" };
  if (/(^|\.)destinoscomaju\.com\.br$/i.test(h)) return { url: certJu.url, agency: "Destinos com a Ju" };
  if (h === "briefing-14-v1.preview.local" || /(^|\.)omundoemcores\.com\.br$/i.test(h)) return { url: certMundo.url, agency: "O Mundo em Cores" };
  if (/(^|\.)paraisoviagens\.com$/i.test(h)) return { url: certParaiso.url, agency: "Paraíso Viagens" };
  if (/100limites/i.test(h)) return { url: certLimites.url, agency: "100 Limites" };
  // Curti Viagens: site oficial e prévia técnica compartilham o certificado real (PDF 35.133.431/0001-00).
  if (/(^|\.)curtiviagens\.com\.br$/i.test(h) || h === "briefing-20-v1.preview.local") return { url: certCurti.url, agency: "Curti Viagens" };
  // Essyatur: certificado real (CNPJ 63.501.397/0001-15, válido 05/11/2025 a 05/11/2027).
  if (/(^|\.)essyatur\.com\.br$/i.test(h) || h === "essya-curti-v1.preview.local") return { url: certEssya.url, agency: "Essyatur" };
  return null;
}

/** Selo Cadastur clicável que abre o certificado em pop-up (fundo preto 75%). */
export function CadasturSeal({ className, lazy, hostname }: { className: string; lazy?: boolean; hostname?: string | null }) {
  const [open, setOpen] = useState(false);
  const imm = isImmCadasturHostname(hostname);
  const trigger = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tipPosition, setTipPosition] = useState<{ left: number; top: number; width: number; above: boolean } | null>(null);
  const showImmTip = imm && !open && (hovered || focused);

  useLayoutEffect(() => {
    if (!showImmTip) return;
    const position = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const viewport = document.documentElement.clientWidth;
      const width = Math.min(256, Math.max(0, viewport - 24));
      const left = Math.max(12, Math.min(rect.left + (rect.width - width) / 2, viewport - width - 12));
      const above = rect.bottom + 100 > window.innerHeight;
      if (rect.bottom <= 0 || rect.top >= window.innerHeight || width === 0) {
        setTipPosition(null);
      } else {
        setTipPosition({ left, width, top: above ? rect.top - 8 : rect.bottom + 8, above });
      }
    };
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [showImmTip]);
  const certificate: CadasturCertificate = cadasturCertificateFor(hostname) ?? { url: certLimites.url, agency: "100 Limites" };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!certificate.url) {
    return <img src={cadasturSeal.url} alt="Somos certificados Cadastur" loading={lazy ? "lazy" : undefined} className={`shrink-0 ${className}`} />;
  }

  const tip = imm
    ? "IMM Turismo, agência cadastrada no Ministério do Turismo"
    : `${certificate.agency}, uma Agência de Viagens licenciada pelo Ministério do Turismo`;
  const sealAlt = certificate.validityLabel ? "Certificado Cadastur" : "Somos certificados Cadastur";

  return (
    <>
      <span className="group relative inline-flex shrink-0">
      <button
        type="button"
        ref={imm ? trigger : undefined}
        onMouseEnter={imm ? () => setHovered(true) : undefined}
        onMouseLeave={imm ? () => setHovered(false) : undefined}
        onFocus={imm ? () => setFocused(true) : undefined}
        onBlur={imm ? () => setFocused(false) : undefined}
        onClick={() => setOpen(true)}
        aria-label="Ver certificado Cadastur"
        aria-describedby={showImmTip && tipPosition ? tooltipId : undefined}
        data-preview-local="true"
        className="shrink-0 cursor-pointer rounded transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <img src={cadasturSeal.url} alt={sealAlt} loading={lazy ? "lazy" : undefined} className={className} />
      </button>
      {!imm && tip && (
        <span
          role="tooltip"
          className="wl-cadastur-tooltip pointer-events-none absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] invisible group-hover:visible group-focus-within:visible rounded-lg border px-4 py-2.5 text-center text-sm leading-snug opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
        >
          <span className="block font-semibold">Certificado CADASTUR</span>
          {tip}
        </span>
      )}
      </span>
      {/* A posição é limitada à área visível, sem alargar o rodapé ou a página. */}
      {showImmTip && tipPosition && createPortal(
        <span
          id={tooltipId}
          role="tooltip"
          className="wl-cadastur-tooltip pointer-events-none fixed z-[90] break-words rounded-lg border border-gray-200 px-4 py-2.5 text-center text-sm leading-snug shadow-lg"
          style={{ left: tipPosition.left, top: tipPosition.top, width: tipPosition.width, transform: tipPosition.above ? "translateY(-100%)" : undefined }}
        >
          <span className="block font-semibold">Certificado CADASTUR</span>
          {tip}
        </span>,
        document.body,
      )}
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Certificado Cadastur"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in md:p-10"
          >
            <div className="relative w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                autoFocus
                className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition-transform hover:scale-105"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              {/\.pdf$/i.test(certificate.url) || certificate.url.startsWith("data:application/pdf;") ? (
                <iframe
                  src={`${certificate.url}#view=FitH&toolbar=0`}
                  title={`Certificado Cadastur da ${certificate.agency}`}
                  className="h-[80vh] w-full rounded-lg bg-white shadow-2xl"
                />
              ) : (
                <img
                  src={certificate.url}
                  alt={`Certificado Cadastur da ${certificate.agency}`}
                  className="max-h-[80vh] w-full rounded-lg object-contain shadow-2xl"
                />
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
