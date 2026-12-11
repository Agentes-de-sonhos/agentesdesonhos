import { useState } from "react";
import {
  FileText,
  FileImage,
  FileSpreadsheet,
  File as FileIcon,
  Paperclip,
  Download,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SecureDocumentViewer } from "@/components/wallet/SecureDocumentViewer";
import { useSecureDocument } from "@/hooks/useSecureDocument";
import { toast } from "sonner";
import type { SecureDocumentSource } from "@/lib/secureDocumentFetch";
import {
  collectServiceDocuments,
  type ServiceDocument,
  type ServiceDocumentKind,
} from "@/lib/serviceDocuments";
import { tWallet } from "@/i18n/publicMaterials/wallet";
import type { PublicLocale } from "@/i18n/publicMaterials/locale";
import { tPublicHotel } from "@/i18n/publicMaterials/hotels";
import { tPublicCar } from "@/i18n/publicMaterials/cars";
import { tPublicFlight } from "@/i18n/publicMaterials/flights";

const KIND_ICON: Record<ServiceDocumentKind, typeof FileText> = {
  pdf: FileText,
  image: FileImage,
  doc: FileText,
  sheet: FileSpreadsheet,
  file: FileIcon,
};

export interface ServiceDocumentsAccess {
  mode: "public" | "authenticated";
  slug?: string;
  shareToken?: string;
  password?: string;
}

interface Props {
  /** Serviço da viagem (qualquer tipo). Os anexos são normalizados internamente. */
  service: unknown;
  access: ServiceDocumentsAccess;
  /** Quando false, o bloco não é renderizado (respeita a config de exibição ao passageiro). */
  visible?: boolean;
  /** Quantos itens mostrar antes de recolher o restante. */
  initialVisible?: number;
  className?: string;
  locale?: PublicLocale;
  variant?: "default" | "flight" | "hotel" | "car";
  detailStyle?: "modern";
}

const INITIAL_LIMIT = 3;

function DocumentRow({
  doc,
  onOpen,
  onDownload,
  downloading,
  locale = "pt-BR",
  variant = "default",
  detailStyle,
}: {
  doc: ServiceDocument;
  onOpen: (doc: ServiceDocument) => void;
  onDownload: (doc: ServiceDocument) => void;
  downloading: boolean;
  locale?: PublicLocale;
  variant?: "default" | "flight" | "hotel" | "car";
  detailStyle?: "modern";
}) {
  const t = tWallet(locale);
  const tf = tPublicFlight(locale);
  const flight = variant === "flight" || variant === "hotel" || variant === "car";
  const th = tPublicHotel(locale);
  const tc = tPublicCar(locale);
  const Icon = KIND_ICON[doc.kind];
  const meta = [doc.ext, doc.size].filter(Boolean).join(" · ");
  const styled = detailStyle === "modern";

  return (
    <li className={cn("flex flex-col gap-2.5 rounded-xl border border-border/70 bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3", flight && "border-0 bg-transparent p-0 sm:flex-col sm:items-stretch", styled && "border border-border/60 bg-muted/30 p-3 sm:flex-row sm:items-center")}>
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-foreground break-words [overflow-wrap:anywhere]">
            {doc.name}
          </p>
          {meta && (
            <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
              {meta}
            </p>
          )}
        </div>
      </div>

      <div className={cn("flex w-full shrink-0 items-center gap-2 sm:w-auto", styled && "sm:shrink")}>
        <Button
          type="button"
          onClick={() => onOpen(doc)}
          aria-label={t("docsOpenAria", { name: doc.name })}
          className={cn(
            "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12px] font-semibold text-primary-foreground sm:flex-none",
            "transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            flight && "h-auto min-h-12 rounded-xl px-3 py-3 text-sm whitespace-normal sm:flex-1",
            styled && "min-h-11 leading-snug sm:flex-none",
          )}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden />
          {variant === "car" ? tc("openVoucher") : variant === "hotel" ? th("openVoucher") : flight && doc.kind === "pdf" ? tf("openPdf") : t("docsOpenBtn")}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onDownload(doc)}
          disabled={downloading}
          aria-label={t("docsDownloadAria", { name: doc.name })}
          className={cn(
            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground",
            "transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
            flight && "h-12 w-12 rounded-xl",
            styled && "h-11 w-11",
          )}
        >
          <Download className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
    </li>
  );
}

export function ServiceDocumentsCard({
  service,
  access,
  visible = true,
  initialVisible = INITIAL_LIMIT,
  className,
  locale = "pt-BR",
  variant = "default",
  detailStyle,
}: Props) {
  const t = tWallet(locale);
  const tf = tPublicFlight(locale);
  const flight = variant === "flight" || variant === "hotel" || variant === "car";
  const th = tPublicHotel(locale);
  const tc = tPublicCar(locale);
  const [expanded, setExpanded] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<ServiceDocument | null>(null);
  const viewer = useSecureDocument();
  if (!visible) return null;

  const docs = collectServiceDocuments(service);
  if (docs.length === 0) return null;

  const shown = expanded ? docs : docs.slice(0, initialVisible);
  const hidden = docs.length - shown.length;

  const toSource = (doc: ServiceDocument): SecureDocumentSource => ({
    filePath: doc.path,
    fileName: doc.name,
    mode: access.mode,
    slug: access.slug,
    shareToken: access.shareToken,
    password: access.password,
  });

  const handleDownload = (doc: ServiceDocument) => {
    void viewer.download(toSource(doc)).catch((err) =>
      toast.error(err instanceof Error ? err.message : t("docsDownloadError")),
    );
  };

  const openDocument = (doc: ServiceDocument) => {
    setSelectedDocument(doc);
    void viewer.openDocument(toSource(doc));
  };

  const closeViewer = () => {
    viewer.close();
    setSelectedDocument(null);
  };

  const selectedMeta = selectedDocument
    ? [selectedDocument.ext, selectedDocument.size].filter(Boolean).join(" · ") || null
    : null;

  return (
    <>
    <section
      className={cn(
        "mt-3 w-full min-w-0 rounded-2xl border border-border bg-background p-3.5",
        className,
        flight && "m-0 bg-card p-4 sm:p-5",
        detailStyle && "shadow-sm",
      )}
      aria-label={t("docsHeading")}
    >
      <header className={cn("mb-2.5 flex items-center gap-1.5", detailStyle && "mb-4 gap-2.5")}>
        {detailStyle ? <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary" aria-hidden="true"><Paperclip className="size-[18px]" /></span> : <Paperclip className="h-3.5 w-3.5 text-primary" aria-hidden />}
        <h4 className={cn("text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground", flight && "text-base font-bold normal-case tracking-normal")}>
          {variant === "car" ? tc("documents") : variant === "hotel" ? th("documents") : flight ? tf("documents") : t("docsHeading")}
        </h4>
        {docs.length > 1 && (
          <span className="ml-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
            {docs.length}
          </span>
        )}
      </header>

      <ul className="space-y-2">
        {shown.map((doc) => (
          <DocumentRow
            key={doc.path}
            doc={doc}
            onOpen={openDocument}
            onDownload={handleDownload}
            downloading={viewer.downloading}
            locale={locale}
            variant={variant}
            detailStyle={detailStyle}
          />
        ))}
      </ul>

      {hidden > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(true)}
          className="mt-2 h-8 w-full rounded-full text-[12px] font-semibold text-primary hover:bg-primary/10"
        >
          {t("docsViewAllBtn", { count: docs.length })}
        </Button>
      )}
    </section>

    <SecureDocumentViewer
      open={viewer.open}
      loading={viewer.loading}
      downloading={viewer.downloading}
      error={viewer.error}
      doc={viewer.doc}
      fileName={selectedDocument?.name || t("docsDefaultFileName")}
      fileMeta={selectedMeta}
      onClose={closeViewer}
      onRetry={() => {
        if (selectedDocument) void viewer.openDocument(toSource(selectedDocument));
      }}
      onDownload={() => {
        if (selectedDocument) handleDownload(selectedDocument);
      }}
    />
    </>
  );
}
