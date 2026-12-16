import { removeServiceImage } from "@/lib/serviceImages";
import { AgencyLibraryPicker, LibraryThumb } from "@/components/image-library/AgencyLibraryPicker";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useSearchParams, useLocation, Link } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Plus, FileText, Copy, Download, Loader2, Wallet, Lock, RefreshCw, Eye, EyeOff, Pencil, Archive, Trash2, ShieldAlert, Unlock, Check, X, Upload, Camera, Image as ImageIcon, Map as MapIcon, Plane, Hotel, Car, ArrowRightLeft, Ticket, Shield, Ship, TramFront, Package, ClipboardSignature, UserCircle2, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Search, Globe2, Sparkles } from "lucide-react";
import { parseDestinationParts } from "@/lib/destination-parts";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ServiceFormHeader } from "@/components/quote/ServiceModeChooser";
import type { ServiceType as QuoteServiceType } from "@/types/quote";
const toQuoteServiceType = (t: string): QuoteServiceType =>
  (t === "train" ? "rail_transport" : t) as QuoteServiceType;
import { TripItineraryV2 } from "@/components/wallet/TripItineraryV2";
import { LegacyItinerarySection } from "@/components/wallet/LegacyItinerarySection";
import { TripForm } from "@/components/trip/TripForm";
import { TripServiceForm } from "@/components/trip/TripServiceForms";
import { GoogleHotelPhotos } from "@/components/shared/GoogleHotelPhotos";
import { ResolvedServiceThumb } from "@/components/shared/ResolvedServiceImage";
import { resolveServicePlaceId } from "@/lib/serviceImages";
import { PassengerPoolProvider } from "@/components/trip/PassengerPoolContext";
import { TravelImporter } from "@/components/trip/TravelImporter";
import { TripServiceList } from "@/components/trip/TripServiceCard";
import { TripWalletList } from "@/components/trip/TripWalletList";
import { TripEditForm } from "@/components/trip/TripEditForm";
import { DocumentSignatureCard } from "@/components/quote/QuoteSignatureCard";
import { TripWalletModulesCard } from "@/components/wallet/TripWalletModulesCard";

import { generateTripPDF, pdfSignatureOptions, type ItineraryActivityForPDF } from "@/components/trip/TripPDF";
import { fetchTripAgencyWalletDefaults, resolveWalletSettings } from "@/lib/walletSettings";
import { resolvePublicLocale } from "@/i18n/publicMaterials/locale";
import { useItineraryActivities } from "@/hooks/useItineraryActivities";
import { PublicShareBar } from "@/components/shared/PublicShareBar";
import { AIImportServiceModal, type AIImportResult } from "@/components/shared/AIImportServiceModal";
import { parsedAirfareToTripFlightData } from "@/lib/tripFlightImport";
import { FileText as FileTextIcon } from "lucide-react";
import { ImportQuoteIntoWalletDialog } from "@/components/trip/ImportQuoteIntoWalletDialog";
import { ImportFullPackageIntoWalletDialog } from "@/components/trip/ImportFullPackageIntoWalletDialog";
import { ImportQuoteAsNewWalletDialog } from "@/components/trip/ImportQuoteAsNewWalletDialog";
import { ClientSelector } from "@/components/shared/ClientSelector";
import { SupplierSelector, type SupplierSelectorValue } from "@/components/financial/SupplierSelector";
import { useWalletAiStatus } from "@/hooks/useWalletAiStatus";
import { useTrips, useTrip } from "@/hooks/useTrips";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { fetchAgentProfile, AgentProfile } from "@/hooks/useAgentProfile";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}
import { ptBR } from "date-fns/locale";
import type { TripServiceType, TripFormData, TripService } from "@/types/trip";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { useOpenInternalWindow } from "@/workspace/useOpenInternalWindow";
import { QuoteStepsGuide } from "@/components/quote/QuoteStepsGuide";
import { QuoteStepCard } from "@/components/quote/QuoteStepCard";
import { WalletSettingsModal, type WalletSettingsStep } from "@/components/wallet/WalletSettingsModal";
import { WalletInitialSettings } from "@/components/wallet/WalletInitialSettings";
import { WalletAccessSettings } from "@/components/wallet/WalletAccessSettings";
import { useAgencyPublicLinkContext } from "@/hooks/useAgencyPublicLinkContext";
import { buildProjectPublicUrl } from "@/lib/projectPublicUrl";
// A edição do período continua centralizada no TripPeriodField, renderizado por WalletInitialSettings.

const SERVICE_TYPE_LABELS: Record<TripServiceType, string> = {
  flight: "Passagem Aérea", hotel: "Hospedagem", car_rental: "Locação de Veículo",
  transfer: "Transfer", attraction: "Ingressos/Atrações", insurance: "Seguro Viagem",
  cruise: "Cruzeiro", train: "Trem", other: "Outros",
};

const TRIP_CATEGORIES: Array<{ type: TripServiceType; title: string; icon: any; color: string; iconColor: string }> = [
  { type: "flight",     title: "Passagem Aérea", icon: Plane,          color: "bg-sky-100 text-sky-700",         iconColor: "text-sky-500" },
  { type: "hotel",      title: "Hospedagem",      icon: Hotel,          color: "bg-amber-100 text-amber-700",     iconColor: "text-amber-500" },
  { type: "car_rental", title: "Locação",         icon: Car,            color: "bg-emerald-100 text-emerald-700", iconColor: "text-emerald-500" },
  { type: "transfer",   title: "Transfer",        icon: ArrowRightLeft, color: "bg-indigo-100 text-indigo-700",   iconColor: "text-indigo-500" },
  { type: "attraction", title: "Ingressos",       icon: Ticket,         color: "bg-pink-100 text-pink-700",       iconColor: "text-pink-500" },
  { type: "insurance",  title: "Seguro",          icon: Shield,         color: "bg-rose-100 text-rose-700",       iconColor: "text-rose-500" },
  { type: "cruise",     title: "Cruzeiro",        icon: Ship,           color: "bg-cyan-100 text-cyan-700",       iconColor: "text-cyan-500" },
  { type: "train",      title: "Trem",            icon: TramFront,      color: "bg-teal-100 text-teal-700",       iconColor: "text-teal-500" },
  { type: "other",      title: "Outros",          icon: Package,        color: "bg-slate-100 text-slate-700",     iconColor: "text-slate-500" },
];

function TripServiceCategoryGrid({
  services,
  onSelect,
  onImportQuote,
  onImportPackage,
}: {
  services: TripService[];
  onSelect: (type: TripServiceType) => void;
  onImportQuote: () => void;
  onImportPackage: () => void;
}) {
  const countByType = services.reduce<Record<string, number>>((acc, s) => {
    acc[s.service_type] = (acc[s.service_type] || 0) + 1;
    return acc;
  }, {});
  return (
    <div className="grid gap-3 w-full" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))" }}>
      {TRIP_CATEGORIES.map((cat) => {
        const Icon = cat.icon;
        const count = countByType[cat.type] || 0;
        return (
          <button
            key={cat.type}
            type="button"
            onClick={() => onSelect(cat.type)}
            aria-label={`Adicionar ${cat.title}`}
            className={cn(
              "group relative flex flex-col items-center justify-center gap-2 rounded-2xl w-full aspect-square text-xs font-medium transition-all duration-200 border",
              cat.color,
              "border-transparent hover:scale-[1.02] hover:shadow-md hover:border-border/60",
            )}
          >
            <span className="absolute top-2 right-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/80 text-foreground/70 shadow-sm opacity-80 group-hover:opacity-100">
              <Plus className="h-3 w-3" />
            </span>
            {count > 0 && (
              <span className="absolute top-2 left-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/90 px-1 text-[10px] font-semibold shadow-sm">
                {count}
              </span>
            )}
            <Icon className={cn("h-6 w-6", cat.iconColor)} />
            <span className="text-center leading-tight px-1">{cat.title}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onImportQuote}
        aria-label="Importar orçamento"
        className={cn(
          "group relative flex flex-col items-center justify-center gap-2 rounded-2xl w-full aspect-square text-xs font-medium transition-all duration-200 border",
          "bg-gradient-to-br from-fuchsia-100 to-fuchsia-50 text-fuchsia-700",
          "border-transparent hover:scale-[1.02] hover:shadow-md hover:border-border/60",
        )}
      >
        <FileTextIcon className="h-6 w-6 text-fuchsia-500" />
        <span className="text-center leading-tight px-1">Importar orçamento</span>
      </button>
    </div>
  );
}

function WalletCoverPicker({
  trip,
  onChange,
  isSaving,
}: {
  trip: any;
  onChange: (url: string | null) => void | Promise<void>;
  isSaving?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const current: string | null = trip?.wallet_cover_url || null;
  // Candidatos guardam a referência persistida (URL do Storage ou `gplace://`)
  // junto do place_id do serviço, para que a exibição possa ser resolvida sem
  // nunca substituir a referência estável que será salva.
  const serviceCandidates: Array<{ ref: string; placeId: string | null }> = (() => {
    const seen = new Set<string>();
    const out: Array<{ ref: string; placeId: string | null }> = [];
    for (const s of (trip?.services || []) as TripService[]) {
      const placeId = resolveServicePlaceId(s);
      const all = [s.image_url, ...((s as any).image_urls || [])].filter(
        (u): u is string => typeof u === "string" && !!u
      );
      for (const u of all) {
        if (!seen.has(u)) { seen.add(u); out.push({ ref: u, placeId }); }
      }
    }
    return out;
  })();
  const currentPlaceId =
    serviceCandidates.find((c) => c.ref === current)?.placeId ?? null;

  const destinationParts = parseDestinationParts(trip?.destination);
  const initialQuery = destinationParts[0] || trip?.destination || "";
  const [query, setQuery] = useState<string>(initialQuery);
  const [searchInput, setSearchInput] = useState<string>(initialQuery);
  const [internetPhotos, setInternetPhotos] = useState<Array<{ photo_url: string; thumb_url: string; source: string }>>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const MAX_COVER_PHOTOS = 15;
  const MORE_VARIANTS = ["paisagem", "turismo", "cidade", "pontos turísticos"];
  const loadMorePhotos = async () => {
    const q = query.trim();
    if (q.length < 2 || internetPhotos.length >= MAX_COVER_PHOTOS) return;
    setLoadingMore(true);
    const seen = new Set(internetPhotos.map((p) => p.photo_url));
    let next = [...internetPhotos];
    try {
      for (const v of MORE_VARIANTS) {
        if (next.length - internetPhotos.length >= 5 || next.length >= MAX_COVER_PHOTOS) break;
        const { data } = await supabase.functions.invoke("activity-photo", { body: { query: `${q} ${v}`, destination: `${q} ${v}`, limit: 5 } });
        for (const ph of ((data?.photos ?? []) as typeof internetPhotos)) {
          if (!ph?.photo_url || seen.has(ph.photo_url) || next.length >= MAX_COVER_PHOTOS) continue;
          seen.add(ph.photo_url); next.push(ph);
        }
      }
      photoCache.set(q, next);
      setInternetPhotos(next);
      if (next.length === internetPhotos.length) toast({ title: "Nenhuma foto nova encontrada" });
    } catch { toast({ title: "Erro ao buscar mais fotos", variant: "destructive" }); }
    finally { setLoadingMore(false); }
  };
  const uploadCoverFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast({ title: "Selecione uma imagem JPG, PNG ou WEBP", variant: "destructive" }); return; }
    if (file.size > 5 * 1024 * 1024) { toast({ title: "Imagem maior que 5MB", variant: "destructive" }); return; }
    setUploadingCover(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Faça login novamente.");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${auth.user.id}/trip-covers/${trip?.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("quote-images").upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("quote-images").getPublicUrl(path);
      await onChange(data.publicUrl);
      setOpen(false);
    } catch (e: any) { toast({ title: "Erro ao enviar imagem", description: e?.message, variant: "destructive" }); }
    finally { setUploadingCover(false); if (coverFileRef.current) coverFileRef.current.value = ""; }
  };
  const photoCache = useState(() => new Map<string, Array<{ photo_url: string; thumb_url: string; source: string }>>())[0];

  const runInternetSearch = async (term: string) => {
    const q = (term || "").trim();
    if (q.length < 2) return;
    setQuery(q);
    if (photoCache.has(q)) {
      setInternetPhotos(photoCache.get(q)!);
      return;
    }
    setLoadingPhotos(true);
    setInternetPhotos([]);
    try {
      const { data, error } = await supabase.functions.invoke("activity-photo", {
        body: { query: q, destination: q, limit: 18 },
      });
      if (error) throw error;
      const list = (data?.photos ?? []) as Array<{ photo_url: string; thumb_url: string; source: string }>;
      photoCache.set(q, list);
      setInternetPhotos(list);
    } catch (e) {
      console.warn("cover internet search failed", e);
      setInternetPhotos([]);
    } finally {
      setLoadingPhotos(false);
    }
  };

  // Auto-run initial search when opening
  useEffect(() => {
    if (open && initialQuery) {
      setSearchInput(initialQuery);
      runInternetSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-muted-foreground">Foto de capa:</span>
      {current ? (
        <ResolvedServiceThumb
          imageRef={current}
          placeId={currentPlaceId}
          alt="Foto de capa atual"
          className="h-10 w-16 rounded-md object-cover border"
        />
      ) : (
        <span className="text-muted-foreground italic font-normal">Automática</span>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => setOpen(true)}
      >
        <ImageIcon className="h-3.5 w-3.5 mr-1" />
        {current ? "Trocar" : "Escolher"}
      </Button>
      {current && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground"
          onClick={() => onChange(null)}
          disabled={isSaving}
        >
          Remover
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Escolher foto de capa</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            A foto selecionada aparece como capa principal da Carteira Digital pública.
            Busque imagens panorâmicas do destino ou escolha uma foto já adicionada aos serviços.
          </p>

          {/* Search bar */}
          <form
            onSubmit={(e) => { e.preventDefault(); runInternetSearch(searchInput); }}
            className="flex gap-2"
          >
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ex: Florença, Coliseu, Duomo de Florença…"
            />
            <Button type="submit" size="sm" disabled={loadingPhotos} className="gap-1.5">
              {loadingPhotos ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Buscar
            </Button>
          </form>

          {/* Suggestion chips from destination parts */}
          {destinationParts.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[11px] text-muted-foreground self-center mr-1">Sugestões:</span>
              {destinationParts.map((part) => (
                <button
                  key={part}
                  type="button"
                  onClick={() => { setSearchInput(part); runInternetSearch(part); }}
                  className={cn(
                    "text-[11px] px-2.5 py-1 rounded-full border transition",
                    query.toLowerCase() === part.toLowerCase()
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/40 hover:bg-muted text-foreground border-border"
                  )}
                >
                  {part}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <AgencyLibraryPicker existingUrls={current ? [current] : []} maxSelectable={1} onAdd={async (urls) => { if (urls[0]) { await onChange(urls[0]); setOpen(false); } }} />
            <input ref={coverFileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadCoverFile(e.target.files?.[0])} />
            <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={uploadingCover} onClick={() => coverFileRef.current?.click()}>
              {uploadingCover ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Meu computador
            </Button>
          </div>

          {/* Automática */}
          <button
            type="button"
            onClick={async () => { await onChange(null); setOpen(false); }}
            className={cn(
              "w-full flex items-center gap-3 rounded-lg border p-3 text-left text-sm hover:bg-muted/40 transition",
              !current && "border-primary ring-2 ring-primary"
            )}
          >
            <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
              <ImageIcon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <div className="font-medium">Automática</div>
              <div className="text-xs text-muted-foreground">Usar a foto sugerida pelo destino.</div>
            </div>
          </button>

          {/* Internet photo grid */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Globe2 className="h-3.5 w-3.5" />
              Imagens da internet {query ? `— "${query}"` : ""}
            </div>
            {loadingPhotos && internetPhotos.length === 0 ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : internetPhotos.length === 0 ? (
              <div className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
                Nenhuma foto encontrada. Tente refinar a busca.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {internetPhotos.map((p) => {
                  const selected = current === p.photo_url;
                  return (
                    <button
                      key={p.photo_url}
                      type="button"
                      onClick={async () => { await onChange(p.photo_url); setOpen(false); }}
                      className={cn(
                        "relative aspect-[16/10] rounded-lg overflow-hidden border bg-muted transition",
                        selected ? "border-primary ring-2 ring-primary" : "hover:opacity-90"
                      )}
                    >
                      <img
                        src={p.thumb_url || p.photo_url}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 bg-primary text-primary-foreground rounded-full h-6 w-6 flex items-center justify-center">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span className="absolute bottom-1 right-1 text-[9px] uppercase tracking-wider bg-black/55 text-white rounded px-1 py-0.5">
                        {p.source.replace("_", " ")}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {internetPhotos.length > 0 && internetPhotos.length < MAX_COVER_PHOTOS && (
              <div className="flex justify-center pt-1">
                <Button type="button" variant="outline" size="sm" disabled={loadingMore} onClick={loadMorePhotos} className="gap-1.5">
                  {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Ver mais fotos ({internetPhotos.length}/{MAX_COVER_PHOTOS})
                </Button>
              </div>
            )}
          </div>

          {/* Photos from trip services */}
          {serviceCandidates.length > 0 && (
            <div className="space-y-2 pt-2 border-t">
              <div className="text-xs font-medium text-muted-foreground">
                Fotos dos serviços da viagem
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[260px] overflow-y-auto pr-1">
                {serviceCandidates.map(({ ref: url, placeId }) => {
                  const selected = current === url;
                  return (
                    <button
                      key={url}
                      type="button"
                      onClick={async () => { await onChange(url); setOpen(false); }}
                      className={cn(
                        "relative aspect-[16/10] rounded-lg overflow-hidden border bg-muted transition",
                        selected ? "border-primary ring-2 ring-primary" : "hover:opacity-90"
                      )}
                    >
                      <ResolvedServiceThumb
                        imageRef={url}
                        placeId={placeId}
                        alt="Foto de serviço da viagem"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 bg-primary text-primary-foreground rounded-full h-6 w-6 flex items-center justify-center">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function TripWallet() {
  return (
    <SubscriptionGuard feature="trip_wallet">
      <TripWalletContent />
    </SubscriptionGuard>
  );
}

function TripWalletContent() {
  const walletAiStatus = useWalletAiStatus();
  const navigate = useNavigate();
  const nav = useAdminNav();
  const openInternalWindow = useOpenInternalWindow();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { createTrip, isCreating, updateTrip, isUpdating, updatePassword, regeneratePassword, deleteTrip, unlockTrip } = useTrips();
  const { 
    trip, addService, updateService, deleteService, uploadVoucher, 
    replaceVoucher, removeVoucher, isAddingService, isUpdatingService, editHistory,
    reorderServices,
  } = useTrip(id && id !== "nova" ? id : undefined);

  const { activities: itineraryActivities } = useItineraryActivities(id && id !== "nova" ? id : undefined);

  const [selectedServiceType, setSelectedServiceType] = useState<TripServiceType | null>(null);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  // Dirty tracking + close confirmation for the EDIT service dialog
  const [editDirty, setEditDirty] = useState(false);
  const [confirmCloseEditOpen, setConfirmCloseEditOpen] = useState(false);
  const editFormContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setEditDirty(false); setConfirmCloseEditOpen(false); }, [editingServiceId]);
  // Hotel autocomplete / gallery state for ADD flow
  const [addPlaceId, setAddPlaceId] = useState<string | null>(null);
  const [addImageUrls, setAddImageUrls] = useState<string[]>([]);
  // Supplier (tour_operators) link for the ADD flow
  const [addSupplier, setAddSupplier] = useState<SupplierSelectorValue>({ operator_id: null, supplier_name: "" });
  // Supplier confirmation flow (asked AFTER first save when nothing was provided)
  const [confirmSupplierOpen, setConfirmSupplierOpen] = useState(false);
  const [confirmLinkMode, setConfirmLinkMode] = useState(false);
  const [pendingSupplier, setPendingSupplier] = useState<SupplierSelectorValue>({ operator_id: null, supplier_name: "" });
  const pendingAddPayloadRef = useRef<{ serviceData: any; files?: File[] } | null>(null);
  // Hotel place id for EDIT flow (mirrors DB and is updated when user picks new prediction)
  const [editPlaceId, setEditPlaceId] = useState<string | null>(null);
  // Supplier (tour_operators) link for the EDIT flow
  const [editSupplier, setEditSupplier] = useState<SupplierSelectorValue>({ operator_id: null, supplier_name: "" });
  const editingService = editingServiceId
    ? trip?.services?.find((s) => s.id === editingServiceId) ?? null
    : null;
  useEffect(() => {
    setEditPlaceId(editingService?.place_id ?? null);
    const sd = (editingService?.service_data as any) || {};
    setEditSupplier({
      operator_id: sd?.supplier_operator_id ?? null,
      supplier_name: sd?.supplier_name ?? "",
    });
  }, [editingServiceId, editingService?.place_id]);
  const [isUploading, setIsUploading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [agentProfile, setAgentProfile] = useState<AgentProfile | null>(null);
  const [showAIImport, setShowAIImport] = useState(false);
  const [showImportQuote, setShowImportQuote] = useState(false);
  const [showImportPackage, setShowImportPackage] = useState(false);
  const [showImportQuoteAsNew, setShowImportQuoteAsNew] = useState(false);
  const [openSections, setOpenSections] = useState({ add: false, services: false });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsStep, setSettingsStep] = useState<WalletSettingsStep>("initial");
  const { agencyName: publicAgencyName, customDomain, domainPending } = useAgencyPublicLinkContext();

  const openServicesAccordion = () => {
    setOpenSections((current) => ({ ...current, services: true }));
    setTimeout(() => document.getElementById("trip-services-section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  };

  useEffect(() => {
    if (user?.id) {
      fetchAgentProfile(user.id, supabase).then(setAgentProfile);
    }
  }, [user?.id]);

  const handleCreateTrip = async (data: TripFormData) => {
    const newTrip = await createTrip(data);
    // Register event in opportunity timeline when created from CRM
    if (data.opportunity_id) {
      try {
        await supabase.from("opportunity_history").insert({
          opportunity_id: data.opportunity_id,
          to_stage: "Carteira digital criada",
          notes: `Carteira "${data.client_name} • ${data.destination}" criada.`,
        } as any);
      } catch { /* non-fatal */ }
    }
    navigate(nav.wallet(newTrip.id), { replace: true });
  };

  // Persist a brand-new service. Supplier is asked AFTER the user fills the form.
  const persistNewService = async (
    serviceData: any,
    files: File[] | undefined,
    supplier: SupplierSelectorValue,
  ) => {
    if (!selectedServiceType) return;
    try {
      setIsUploading(true);
      const attachments: { url: string; name: string }[] = [];
      if (files && files.length > 0) {
        for (const file of files) {
          const result = await uploadVoucher(file);
          attachments.push(result);
        }
      }
      const mergedServiceData = {
        ...(serviceData || {}),
        ...(supplier.operator_id ? { supplier_operator_id: supplier.operator_id } : {}),
        ...(supplier.supplier_name ? { supplier_name: supplier.supplier_name } : {}),
      };
      await addService({
        service_type: selectedServiceType,
        service_data: mergedServiceData,
        voucher_url: attachments[0]?.url,
        voucher_name: attachments[0]?.name,
        attachments,
        image_urls: addImageUrls,
        place_id: addPlaceId,
      });
      setSelectedServiceType(null);
      setAddPlaceId(null);
      setAddImageUrls([]);
      setAddSupplier({ operator_id: null, supplier_name: "" });
    } finally {
      setIsUploading(false);
    }
  };

  // Called when TripServiceForm submits (Add flow). Ask the supplier question
  // ONLY now — never up-front. If something was already typed (rare, since the
  // selector is hidden), skip the prompt.
  const handleAddService = async (serviceData: any, files?: File[]) => {
    if (!selectedServiceType) return;
    const hasSupplier = Boolean(addSupplier.operator_id || (addSupplier.supplier_name || "").trim());
    if (hasSupplier) {
      await persistNewService(serviceData, files, addSupplier);
      return;
    }
    pendingAddPayloadRef.current = { serviceData, files };
    setPendingSupplier({ operator_id: null, supplier_name: "" });
    setConfirmLinkMode(false);
    setConfirmSupplierOpen(true);
  };

  const handleImportServices = async (services: { service_type: TripServiceType; service_data: any }[]) => {
    setIsImporting(true);
    try {
      for (const svc of services) {
        await addService({
          service_type: svc.service_type,
          service_data: svc.service_data,
        });
      }
      toast({ title: "Serviços importados", description: `${services.length} serviço(s) importado(s) com sucesso.` });
    } catch (err: any) {
      toast({ title: "Erro ao importar", description: err.message, variant: "destructive" });
    } finally {
      setIsImporting(false);
    }
  };

  const handleEditService = (service: TripService) => {
    setEditingServiceId(service.id);
    setSelectedServiceType(service.service_type);
  };

  const handleUpdateService = async (serviceData: any, files?: File[]) => {
    if (!editingService) return;
    try {
      setIsUploading(true);
      let newAttachments: { url: string; name: string }[] | undefined;
      if (files && files.length > 0) {
        newAttachments = [];
        for (const file of files) {
          const result = await uploadVoucher(file);
          newAttachments.push(result);
        }
      }
      const mergedServiceData = {
        ...(serviceData || {}),
        supplier_operator_id: editSupplier.operator_id ?? null,
        ...(editSupplier.supplier_name
          ? { supplier_name: editSupplier.supplier_name }
          : { supplier_name: null }),
      };
      await updateService({
        serviceId: editingService.id,
        service_data: mergedServiceData,
        ...(newAttachments ? { 
          voucher_url: newAttachments[0]?.url, 
          voucher_name: newAttachments[0]?.name,
          attachments: [...(editingService.attachments || []), ...newAttachments],
        } : {}),
      });
      setEditingServiceId(null);
      setSelectedServiceType(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddAttachment = async (serviceId: string, file: File) => {
    try {
      setIsUploading(true);
      const result = await uploadVoucher(file);
      const service = trip?.services?.find(s => s.id === serviceId);
      const currentAttachments = service?.attachments || [];
      await updateService({
        serviceId,
        service_data: service?.service_data!,
        attachments: [...currentAttachments, result],
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAttachment = async (serviceId: string, index: number) => {
    const service = trip?.services?.find(s => s.id === serviceId);
    if (!service) return;
    const newAttachments = (service.attachments || []).filter((_, i) => i !== index);
    await updateService({
      serviceId,
      service_data: service.service_data,
      attachments: newAttachments,
    });
  };

  const handleCancelServiceForm = () => {
    setSelectedServiceType(null);
    setEditingServiceId(null);
    setAddPlaceId(null);
    setAddImageUrls([]);
    setEditPlaceId(null);
  };

  const handleAIImport = async (result: AIImportResult) => {
    const attachments: { url: string; name: string }[] = [];
    if (result.file) {
      try {
        attachments.push(await uploadVoucher(result.file));
      } catch (err: any) {
        toast({ title: "Arquivo não anexado", description: "Os dados foram importados, mas anexe o documento manualmente.", variant: "destructive" });
      }
    }
    await addService({
      ...(attachments.length > 0
        ? { voucher_url: attachments[0].url, voucher_name: attachments[0].name, attachments }
        : {}),
      service_type: result.service_type as TripServiceType,
      service_data: (result.service_type === "flight" && result.raw_airfare
        ? parsedAirfareToTripFlightData(result.raw_airfare)
        : result.service_data) as any,
    });
  };

  const handleReplaceVoucher = async (serviceId: string, file: File) => {
    await replaceVoucher({ serviceId, file });
  };

  const handleUploadServiceImage = async (serviceId: string, file: File) => {
    try {
      setIsUploading(true);
      if (!user?.id) {
        toast({ title: "Sessão expirada", description: "Faça login novamente.", variant: "destructive" });
        return;
      }
      const fileExt = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${user.id}/trip-services/${id}/${crypto.randomUUID()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("quote-images")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("quote-images").getPublicUrl(path);
      const service = trip?.services?.find(s => s.id === serviceId);
      const current = service?.image_urls || [];
      const next = [...current, urlData.publicUrl];
      await supabase
        .from("trip_services")
        .update({ image_urls: next })
        .eq("id", serviceId);
      queryClient.invalidateQueries({ queryKey: ["trip", id] });
      toast({ title: "Imagem adicionada" });
    } catch (err: any) {
      toast({ title: "Erro ao enviar imagem", description: err.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveServiceImage = async (serviceId: string) => {
    const { error } = await supabase.from("trip_services").update({ image_url: null, image_urls: [] }).eq("id", serviceId);
    queryClient.invalidateQueries({ queryKey: ["trip", id] });
    if (error) toast({ title: "Erro ao remover imagens", description: "As imagens foram mantidas. Tente novamente.", variant: "destructive" });
    else toast({ title: "Imagens removidas" });
  };

  const handleAddServiceImageUrls = async (serviceId: string, urls: string[]) => {
    if (urls.length === 0) return;
    try {
      const service = trip?.services?.find(s => s.id === serviceId);
      const current = service?.image_urls || [];
      const next = [...current, ...urls.filter(u => !current.includes(u))];
      await supabase.from("trip_services").update({ image_urls: next }).eq("id", serviceId);
      queryClient.invalidateQueries({ queryKey: ["trip", id] });
      toast({ title: "Fotos adicionadas" });
    } catch (err: any) {
      toast({ title: "Erro ao adicionar fotos", description: err.message, variant: "destructive" });
    }
  };

  // Remove a foto na hora (lista + capa legada) e só depois confirma no banco;
  // em caso de falha, recarrega o estado real e avisa.
  const handleRemoveServiceImageUrl = async (serviceId: string, url: string) => {
    const service = trip?.services?.find(s => s.id === serviceId);
    if (!service) return;
    const values = removeServiceImage(service.image_url, service.image_urls, url);
    queryClient.setQueryData(["trip", id], (old: any) => old?.services
      ? { ...old, services: old.services.map((s: any) => s.id === serviceId ? { ...s, ...values } : s) }
      : old);
    const { error } = await supabase.from("trip_services").update(values).eq("id", serviceId);
    queryClient.invalidateQueries({ queryKey: ["trip", id] });
    if (error) toast({ title: "Erro ao remover foto", description: "A foto foi mantida. Tente novamente.", variant: "destructive" });
  };

  const handleEditPlaceIdChange = async (serviceId: string, newPlaceId: string | null) => {
    setEditPlaceId(newPlaceId);
    try {
      await supabase.from("trip_services").update({ place_id: newPlaceId }).eq("id", serviceId);
      queryClient.invalidateQueries({ queryKey: ["trip", id] });
    } catch {}
  };

  const handleCopyPassword = () => {
    if (!trip?.access_password) return;
    navigator.clipboard.writeText(trip.access_password);
    toast({ title: "Senha copiada!", description: "A senha foi copiada." });
  };

  const handleRegeneratePassword = async () => {
    if (!id) return;
    await regeneratePassword(id);
  };

  const handleDeleteTrip = async () => {
    if (!id) return;
    await deleteTrip(id);
    navigate(nav.wallet());
  };

  const handleArchiveTrip = async () => {
    if (!id || !trip) return;
    const newStatus = trip.status === "archived" ? "active" : "archived";
    await updateTrip({ id, status: newStatus });
  };

  const handleGeneratePDF = async () => {
    if (!trip) return;
    // Mesmas flags resolvidas da carteira (carteira > agência dona > sistema).
    // A busca roda depois que a janela do PDF já abriu (sem bloqueio de pop-up).
    const options = fetchTripAgencyWalletDefaults(trip.id).catch(() => null)
      .then((defaults) => pdfSignatureOptions(resolveWalletSettings(defaults, (trip as any).wallet_modules ?? null), (trip as any).signature_snapshot, agentProfile));
    await generateTripPDF(trip, agentProfile, itineraryActivities as ItineraryActivityForPDF[], { mode: "authenticated" }, resolvePublicLocale(agentProfile), options);
  };

  // Listing view
  if (!id) {
    const activeTab = (location.hash === "#list" ? "list" : "create") as "create" | "list";
    const setActiveTab = (val: "create" | "list") => {
      navigate({ pathname: location.pathname, hash: val === "list" ? "#list" : "" }, { replace: true });
    };

    return (
      <DashboardLayout>
        <div className="space-y-6 animate-fade-in">
          <PageHeader
            pageKey="trip-wallet"
            title="Carteira Digital"
            subtitle="Organize vouchers, documentos e serviços das viagens"
            icon={Wallet}
          />
          {walletAiStatus.data?.eligible && <Button variant="outline" asChild><Link to={nav.walletAi()}><Sparkles className="h-4 w-4" />Criar carteira com IA<Badge variant="secondary">Em teste</Badge></Link></Button>}
          <Tabs
            value={activeTab}
            onValueChange={(v) => {
              // "Minhas Carteiras" abre Meus Projetos em NOVA ABA, preservando
              // a página de criação atual (contexto plataforma/SiteLab/agências).
              if (v === "list") { openInternalWindow(nav.projects("carteiras")); return; }
              setActiveTab(v as "create" | "list");
            }}
            className="w-full"
          >
            <div className="flex items-end justify-between gap-4 border-b border-border/60">
              <TabsList className="h-auto bg-transparent p-0 gap-6 rounded-none justify-start">
                <TabsTrigger
                  value="create"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  Nova Carteira
                </TabsTrigger>
                <TabsTrigger
                  value="list"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  <span className="flex items-center gap-2">
                    Minhas Carteiras
                  </span>
                </TabsTrigger>
              </TabsList>

              {activeTab === "list" && (
                <Button
                  size="sm"
                  onClick={() => setActiveTab("create")}
                  className="mb-2 h-9 rounded-lg px-3.5 text-sm shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Nova Carteira
                </Button>
              )}
            </div>

            <TabsContent value="create" className="mt-5">
              <Card className="max-w-3xl rounded-2xl border-border/60 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
                <CardHeader className="px-6 py-5 border-b border-border/60 bg-muted/20">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <CardTitle className="text-lg font-semibold tracking-tight flex items-center gap-2">
                        <Wallet className="h-5 w-5 text-primary" />
                        Informações da Viagem
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Preencha os dados iniciais para criar uma carteira digital.
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-1 sm:shrink-0 sm:items-end">
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <FileTextIcon className="h-4 w-4 text-primary" />
                        Já tem um orçamento pronto?
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0 h-9 rounded-lg"
                        onClick={() => setShowImportQuoteAsNew(true)}
                      >
                        <Download className="h-4 w-4" />
                        Importar
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <TripForm
                    onSubmit={handleCreateTrip}
                    isLoading={isCreating}
                    defaultValues={(() => {
                      const s = (location.state as {
                        opportunity_id?: string;
                        client_id?: string;
                        client_name?: string;
                        destination?: string;
                        start_date?: string | null;
                        end_date?: string | null;
                      } | null) || null;
                      if (!s) return undefined;
                      return {
                        client_id: s.client_id,
                        client_name: s.client_name || "",
                        destination: s.destination || "",
                        start_date: s.start_date || "",
                        end_date: s.end_date || "",
                        opportunity_id: s.opportunity_id || null,
                      };
                    })()}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="list" className="mt-5">
              <TripWalletList agencyName={agentProfile?.agency_name || undefined} />
            </TabsContent>
          </Tabs>
        </div>
        <ImportQuoteAsNewWalletDialog
          open={showImportQuoteAsNew}
          onOpenChange={setShowImportQuoteAsNew}
        />
      </DashboardLayout>
    );
  }

  // Create new trip
  if (id === "nova") {
    return (
      <DashboardLayout>
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(nav.wallet())}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="font-display text-2xl font-bold flex items-center gap-2">
                <Wallet className="h-6 w-6 text-primary" />
                Nova Carteira
              </h1>
              <p className="text-muted-foreground">Crie uma carteira digital para a viagem do cliente</p>
            </div>
          </div>
          <Card className="max-w-2xl">
            <CardHeader><CardTitle>Informações da Viagem</CardTitle></CardHeader>
            <CardContent>
              <TripForm
                onSubmit={handleCreateTrip}
                isLoading={isCreating}
                defaultValues={(() => {
                  const s = (location.state as {
                    opportunity_id?: string;
                    client_id?: string;
                    client_name?: string;
                    destination?: string;
                    start_date?: string | null;
                    end_date?: string | null;
                  } | null) || null;
                  if (!s) return undefined;
                  return {
                    client_id: s.client_id,
                    client_name: s.client_name || "",
                    destination: s.destination || "",
                    start_date: s.start_date || "",
                    end_date: s.end_date || "",
                    opportunity_id: s.opportunity_id || null,
                  };
                })()}
              />
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Loading
  if (!trip) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  const startDate = parseLocalDate(trip.start_date);
  const endDate = parseLocalDate(trip.end_date);
  const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const walletPublicUrl = domainPending ? null : buildProjectPublicUrl({
    kind: "trip",
    status: trip.status,
    publicAccessCode: trip.public_access_code,
    agencyName: publicAgencyName || agentProfile?.agency_name,
    customDomain,
  });
  const walletServiceTypes = (trip.services || []).map((service) => service.service_type);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold flex items-center gap-2">
                <Wallet className="h-6 w-6 text-primary" />
                {trip.client_name}
              </h1>
              <p className="text-muted-foreground">
                {trip.destination} • {format(startDate, "dd/MM", { locale: ptBR })} - {format(endDate, "dd/MM/yyyy", { locale: ptBR })} ({days} dias)
              </p>
            </div>
          </div>
        </div>

        <PublicShareBar
          type="wallet"
          publicUrl={walletPublicUrl}
          message={{
            clientFirstName: trip.client_name,
            destination: trip.destination,
            tripName: trip.trip_title || trip.destination,
            startDate: trip.start_date,
            endDate: trip.end_date,
            serviceTypes: walletServiceTypes,
            agencyName: publicAgencyName || agentProfile?.agency_name,
            accessPassword: trip.access_password,
          }}
          onGeneratePDF={handleGeneratePDF}
          pdfLabel="Gerar carteira digital PDF"
          description="Preparamos uma mensagem com os principais dados desta carteira digital e o link de acesso. Você pode copiá-la e enviá-la pelo WhatsApp, e-mail ou pelo canal que preferir."
          className="justify-start"
        />

        <QuoteStepsGuide
          steps={[
            { step: 1, short: "Adicionar serviços", hint: "Inclua passagens, hospedagens e outros itens da viagem.", accentClass: "bg-sky-500" },
            { step: 2, short: "Organizar serviços", hint: "Revise, edite e ordene os serviços adicionados.", accentClass: "bg-emerald-500" },
            { step: 3, short: "Configurar carteira", hint: "Defina dados, acesso, roteiro e assinatura.", accentClass: "bg-violet-500" },
          ]}
        />

        <div className="space-y-4 sm:space-y-6" data-testid="wallet-editor-sections">
          <QuoteStepCard step={1} id="wallet-step-add" title="Adicionar serviços" hint="Inclua serviços ou importe um orçamento completo." accentClass="bg-sky-500" icon={<Plus className="h-5 w-5 text-sky-500" />} open={openSections.add} onToggle={() => setOpenSections((current) => ({ ...current, add: !current.add }))}>
            <TripServiceCategoryGrid services={trip.services || []} onSelect={(type) => setSelectedServiceType(type)} onImportQuote={() => setShowImportQuote(true)} onImportPackage={() => setShowImportPackage(true)} />
          </QuoteStepCard>

          <QuoteStepCard step={2} id="trip-services-section" title="Organizar serviços" hint="Edite, exclua e reorganize todos os serviços da carteira." accentClass="bg-emerald-500" icon={<FileText className="h-5 w-5 text-emerald-500" />} badge={trip.services?.length ? <Badge variant="secondary" className="ml-1 text-xs">{trip.services.length}</Badge> : undefined} open={openSections.services} onToggle={() => setOpenSections((current) => ({ ...current, services: !current.services }))}>
            {trip.services?.length ? <TripServiceList services={trip.services} onDeleteService={deleteService} onEditService={handleEditService} onReplaceVoucher={handleReplaceVoucher} onRemoveVoucher={removeVoucher} onAddAttachment={handleAddAttachment} onRemoveAttachment={handleRemoveAttachment} onUploadServiceImage={handleUploadServiceImage} onRemoveServiceImage={handleRemoveServiceImage} groupByType={false} onReorder={reorderServices} /> : <p className="py-6 text-center text-sm text-muted-foreground">Nenhum serviço adicionado ainda. Use a etapa anterior para adicionar.</p>}
          </QuoteStepCard>

          <QuoteStepCard step={3} id="wallet-step-settings" title="Configurar carteira digital" hint="Dados principais, acesso do cliente, roteiro e assinatura." accentClass="bg-violet-500" icon={<Wallet className="h-5 w-5 text-violet-500" />} direct open={false} onToggle={() => { setSettingsStep("initial"); setSettingsOpen(true); }} />
          {/* Add Service Dialog */}
          <Dialog open={!!selectedServiceType && !editingService} onOpenChange={(open) => { if (!open) handleCancelServiceForm(); }}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card">
              <DialogHeader className="sr-only">
                <DialogTitle>
                  Adicionar {selectedServiceType ? SERVICE_TYPE_LABELS[selectedServiceType] : "Serviço"}
                </DialogTitle>
              </DialogHeader>
              {selectedServiceType && !editingService && (
                <ServiceFormHeader
                  serviceType={toQuoteServiceType(selectedServiceType)}
                  rightSlot={<div id="wallet-wizard-ai-slot" className="flex items-center" />}
                />
              )}
              {selectedServiceType && !editingService && (
                <div className="space-y-4">
                  <PassengerPoolProvider services={trip.services || []}>
                    <TripServiceForm
                      serviceType={selectedServiceType}
                      onSubmit={handleAddService}
                      onCancel={handleCancelServiceForm}
                      isLoading={isAddingService || isUpdatingService || isUploading}
                      placeId={addPlaceId}
                      onPlaceIdChange={setAddPlaceId}
                      googlePhotoSlot={
                        ["hotel","attraction","transfer","car_rental","cruise"].includes(selectedServiceType) ? (
                          <>
                          <GoogleHotelPhotos
                            placeId={addPlaceId}
                            existingUrls={addImageUrls}
                            loadingLabel={`Buscando fotos do Google...`}
                            headingLabel="Fotos do Google"
                            autoShow
                            onPhotosSelected={(urls) => setAddImageUrls(prev => [...prev, ...urls.filter(u => !prev.includes(u))])}
                            onPhotoRemoved={(url) => setAddImageUrls(prev => prev.filter(u => u !== url))}
                          />
                          <div className="space-y-2">
                            {addImageUrls.some(u => !u.startsWith("gplace://")) && (
                              <div className="flex gap-2 overflow-x-auto pb-1">
                                {addImageUrls.filter(u => !u.startsWith("gplace://")).map((url) => (
                                  <div key={url} className="relative shrink-0">
                                    <LibraryThumb url={url} alt="Foto da biblioteca" className="h-20 w-28 rounded-md border" />
                                    <button type="button" aria-label="Remover foto" onClick={() => setAddImageUrls(prev => prev.filter(u => u !== url))} className="absolute top-1 right-1 h-6 w-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"><X className="h-3 w-3" /></button>
                                  </div>
                                ))}
                              </div>
                            )}
                            <AgencyLibraryPicker
                              existingUrls={addImageUrls}
                              maxSelectable={10}
                              onAdd={(urls) => setAddImageUrls(prev => [...prev, ...urls.filter(u => !prev.includes(u))])}
                            />
                          </div>
                          </>
                        ) : null
                      }
                    />
                  </PassengerPoolProvider>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Edit Service Dialog */}
          <Dialog
            open={!!editingService && !!selectedServiceType}
            onOpenChange={(open) => {
              if (open) return;
              if (editDirty) { setConfirmCloseEditOpen(true); return; }
              handleCancelServiceForm();
            }}
          >
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card">
              <DialogHeader className="sr-only">
                <DialogTitle>
                  Editar {selectedServiceType ? SERVICE_TYPE_LABELS[selectedServiceType] : "Serviço"}
                </DialogTitle>
              </DialogHeader>
              {editingService && selectedServiceType && (
                <ServiceFormHeader
                  serviceType={toQuoteServiceType(selectedServiceType)}
                  subtitle={`Edite os dados de ${SERVICE_TYPE_LABELS[selectedServiceType].toLowerCase()}.`}
                  rightSlot={<div id="wallet-wizard-ai-slot" className="flex items-center" />}
                />
              )}
              {editingService && selectedServiceType && (
                <div
                  ref={editFormContainerRef}
                  className="space-y-4"
                  onInputCapture={() => { if (!editDirty) setEditDirty(true); }}
                  onChangeCapture={() => { if (!editDirty) setEditDirty(true); }}
                >
                  <PassengerPoolProvider services={trip.services || []}>
                    <TripServiceForm
                      serviceType={selectedServiceType}
                      onSubmit={handleUpdateService}
                      onCancel={handleCancelServiceForm}
                      isLoading={isAddingService || isUpdatingService || isUploading}
                      defaultValues={editingService.service_data as any}
                      isEditing={true}
                      placeId={editPlaceId}
                      onPlaceIdChange={(pid) => handleEditPlaceIdChange(editingService.id, pid)}
                      googlePhotoSlot={
                        ["hotel","attraction","transfer","car_rental","cruise"].includes(selectedServiceType) ? (
                          <GoogleHotelPhotos
                            placeId={editPlaceId}
                            existingUrls={editingService.image_urls || []}
                            loadingLabel={`Buscando fotos do Google...`}
                            headingLabel="Fotos do Google"
                            autoShow
                            onPhotosSelected={(urls) => handleAddServiceImageUrls(editingService.id, urls)}
                            onPhotoRemoved={(url) => handleRemoveServiceImageUrl(editingService.id, url)}
                          />
                        ) : null
                      }
                      imageSlot={
                        <div className="space-y-2">
                          {(() => {
                            const gallery = (editingService.image_urls && editingService.image_urls.length > 0)
                              ? editingService.image_urls
                              : (editingService.image_url ? [editingService.image_url] : []);
                            if (gallery.length === 0) return null;
                            return (
                              <div className="flex gap-2 overflow-x-auto pb-1">
                                {gallery.map((url, i) => (
                                  <div key={url} className="relative shrink-0">
                                    <ResolvedServiceThumb
                                      imageRef={url}
                                      placeId={editPlaceId ?? resolveServicePlaceId(editingService)}
                                      alt={`Foto ${i+1}`}
                                      className="h-24 w-32 object-cover rounded-md border"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveServiceImageUrl(editingService.id, url)}
                                      className="absolute top-0 right-0 h-10 w-10 flex items-center justify-center group/remove"
                                      aria-label="Remover foto"
                                    >
                                      <span className="h-7 w-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-sm opacity-95 group-hover/remove:opacity-100 group-hover/remove:scale-105 transition">
                                        <X className="h-4 w-4" />
                                      </span>
                                    </button>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                          <label className="inline-flex">
                            <input
                              type="file"
                              className="hidden"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleUploadServiceImage(editingService.id, file);
                                e.target.value = "";
                              }}
                            />
                            <Button type="button" variant="outline" size="sm" asChild>
                              <span className="cursor-pointer">
                                <Camera className="h-3.5 w-3.5 mr-1" /> Adicionar foto manual
                              </span>
                            </Button>
                          </label>
                          <AgencyLibraryPicker
                            existingUrls={editingService.image_urls || []}
                            maxSelectable={10}
                            onAdd={(urls) => handleAddServiceImageUrls(editingService.id, urls)}
                          />
                        </div>
                      }
                    />
                  </PassengerPoolProvider>
                  {/* Fornecedor — última seção do formulário de edição */}
                  <div className="rounded-lg border bg-muted/20 p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <label className="text-sm font-semibold">Fornecedor</label>
                    </div>
                    <SupplierSelector value={editSupplier} onChange={setEditSupplier} />
                    <p className="text-xs text-muted-foreground">
                      Selecione um fornecedor cadastrado ou digite livremente. A vinculação é aplicada ao salvar.
                    </p>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Confirmação ao fechar edição com alterações não salvas */}
          <AlertDialog open={confirmCloseEditOpen} onOpenChange={setConfirmCloseEditOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Alterações não salvas</AlertDialogTitle>
                <AlertDialogDescription>
                  Existem alterações não salvas neste serviço. Deseja salvá-las antes de fechar?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setConfirmCloseEditOpen(false)}
                  disabled={isAddingService || isUpdatingService || isUploading}
                >
                  Cancelar
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setConfirmCloseEditOpen(false);
                    setEditDirty(false);
                    handleCancelServiceForm();
                  }}
                  disabled={isAddingService || isUpdatingService || isUploading}
                >
                  Fechar sem salvar
                </Button>
                <Button
                  onClick={() => {
                    const formEl = editFormContainerRef.current?.querySelector("form") as HTMLFormElement | null;
                    if (formEl) {
                      setConfirmCloseEditOpen(false);
                      if (typeof formEl.requestSubmit === "function") formEl.requestSubmit();
                      else formEl.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
                    }
                  }}
                  disabled={isAddingService || isUpdatingService || isUploading}
                >
                  {isUpdatingService || isUploading ? "Salvando..." : "Salvar e fechar"}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Supplier confirmation — shown after Save when no supplier was set */}
          <AlertDialog
            open={confirmSupplierOpen}
            onOpenChange={(o) => { setConfirmSupplierOpen(o); if (!o) setConfirmLinkMode(false); }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {confirmLinkMode ? "Vincular fornecedor" : "Deseja vincular um fornecedor a este serviço?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {confirmLinkMode
                    ? "Busque um fornecedor existente ou digite o nome livremente."
                    : "Vincular um fornecedor ajuda no controle financeiro, pagamentos, comissões e acompanhamento operacional. Você pode fazer isso agora ou depois, na edição do serviço."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {confirmLinkMode && (
                <div className="py-2">
                  <SupplierSelector value={pendingSupplier} onChange={setPendingSupplier} />
                </div>
              )}
              <AlertDialogFooter>
                {confirmLinkMode ? (
                  <>
                    <Button variant="outline" onClick={() => setConfirmLinkMode(false)}>Voltar</Button>
                    <Button
                      disabled={!pendingSupplier.operator_id && !(pendingSupplier.supplier_name || "").trim()}
                      onClick={async () => {
                        const payload = pendingAddPayloadRef.current;
                        pendingAddPayloadRef.current = null;
                        setAddSupplier(pendingSupplier);
                        setConfirmSupplierOpen(false);
                        setConfirmLinkMode(false);
                        if (payload) await persistNewService(payload.serviceData, payload.files, pendingSupplier);
                      }}
                    >
                      Salvar com fornecedor
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setConfirmLinkMode(true)}>
                      Vincular fornecedor
                    </Button>
                    <Button
                      onClick={async () => {
                        const payload = pendingAddPayloadRef.current;
                        pendingAddPayloadRef.current = null;
                        setConfirmSupplierOpen(false);
                        if (payload) await persistNewService(payload.serviceData, payload.files, { operator_id: null, supplier_name: "" });
                      }}
                    >
                      Agora não
                    </Button>
                  </>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

        </div>

        <WalletSettingsModal
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          initialStep={settingsStep}
          renderInitial={() => <WalletInitialSettings trip={trip} isSaving={isUpdating} onUpdate={(updates) => updateTrip({ id: trip.id, ...updates } as any)} coverPicker={<WalletCoverPicker trip={trip} isSaving={isUpdating} onChange={(url) => updateTrip({ id: trip.id, wallet_cover_url: url } as any)} />} />}
          renderAccess={() => <WalletAccessSettings trip={trip} onCopyPassword={handleCopyPassword} onUpdatePassword={(password) => updatePassword({ id: trip.id, password })} onRegeneratePassword={handleRegeneratePassword} onUnlock={() => unlockTrip(trip.id)} />}
          renderItinerary={() => trip.itinerary_mode === "legacy" ? <LegacyItinerarySection trip={trip} onRequestAddService={() => { setSettingsOpen(false); openServicesAccordion(); }} /> : <TripItineraryV2 trip={trip} active={settingsOpen} />}
          renderAdvanced={() => <div className="space-y-6"><DocumentSignatureCard table="trips" docId={trip.id} initialSnapshot={(trip as any).signature_snapshot ?? null} onSaved={() => queryClient.invalidateQueries({ queryKey: ["trip", id] })} unwrapped inlineSelector hideUseDefaultAction /><TripWalletModulesCard tripId={trip.id} initialOverrides={(trip as any).wallet_modules ?? null} onSaved={() => queryClient.invalidateQueries({ queryKey: ["trip", id] })} /></div>}
        />

        {/* AI Import Modal */}
        <AIImportServiceModal
          open={showAIImport}
          onOpenChange={setShowAIImport}
          onImport={handleAIImport}
        />
        <ImportFullPackageIntoWalletDialog
          open={showImportPackage}
          onOpenChange={setShowImportPackage}
          tripId={trip.id}
          currentServiceCount={trip.services?.length || 0}
        />
        <ImportQuoteIntoWalletDialog
          open={showImportQuote}
          onOpenChange={setShowImportQuote}
          tripId={trip.id}
          currentServiceCount={trip.services?.length || 0}
        />
      </div>
    </DashboardLayout>
  );
}
