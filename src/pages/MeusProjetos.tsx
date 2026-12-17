import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  SlidersHorizontal,
  FileText,
  Wallet,
  Route,
  StickyNote,
  Loader2,
  FolderOpen,
  MapPin,
  Calendar,
  Star,
  Plus,
  Images,
} from "lucide-react";
import { Ticket, Tag } from "lucide-react";
import BibliotecaImagens from "@/pages/BibliotecaImagens";
import { usePermissions } from "@/hooks/usePermissions";
import { OffersTab } from "@/components/offers/OffersTab";
import { useOffersEnabled } from "@/hooks/useOffers";
import { useQuoteFileNumbers } from "@/hooks/useTravelFiles";
import { useBookingRequestCapability } from "@/hooks/useBookingRequestCapability";
import { ClientAvatar, getPersonInitials } from "@/components/shared/ClientAvatar";
import {
  ItineraryListItem,
  itineraryMatchesSearch,
} from "@/components/itinerary/ItineraryListItem";
import { useNotes } from "@/hooks/useNotes";
import { BlocoNotasContent } from "@/pages/BlocoNotas";
import { useQuotes } from "@/hooks/useQuotes";
import { useTrips } from "@/hooks/useTrips";
import { useItineraries } from "@/hooks/useItineraries";
import { useSubscription } from "@/hooks/useSubscription";
import { useItineraryTemplates } from "@/hooks/useItineraryTemplates";
import { TemplatesGrid } from "@/components/itinerary/TemplatesGrid";
import { SaveAsTemplateDialog } from "@/components/itinerary/SaveAsTemplateDialog";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Itinerary } from "@/types/itinerary";
import { useAdminNav } from "@/lib/agencyAdminNav";
import { ProjectRowActions } from "@/components/shared/ProjectRowActions";
import { useOpenInternalWindow } from "@/workspace/useOpenInternalWindow";
import { buildProjectPublicUrl } from "@/lib/projectPublicUrl";
import { useAgencyPublicLinkContext } from "@/hooks/useAgencyPublicLinkContext";

type StatusFilter = "all" | "draft" | "published";
type SortOrder = "recent" | "az";
type ProjectType = "quote" | "trip" | "itinerary";

interface ProjectItem {
  id: string;
  name: string;
  destination: string;
  date: string;
  startDate?: string | null;
  endDate?: string | null;
  status: "draft" | "published";
  type: ProjectType;
  clientName?: string | null;
  /** Status bruto do banco, usado para decidir o link público. */
  rawStatus?: string | null;
  publicAccessCode?: string | null;
}

const TYPE_LABELS: Record<ProjectType, string> = {
  quote: "Orçamento",
  trip: "Carteira Digital",
  itinerary: "Roteiro",
};

const TYPE_ICON: Record<ProjectType, React.ElementType> = {
  quote: FileText,
  trip: Wallet,
  itinerary: Route,
};

function normalizeItems(
  quotes: any[],
  trips: any[],
  itineraries: any[]
): { quotes: ProjectItem[]; trips: ProjectItem[]; itineraries: ProjectItem[] } {
  return {
    quotes: quotes.map((q) => ({
      id: q.id,
      name: q.trip_title?.trim() || q.client_name?.trim() || "Sem nome",
      clientName: q.client_name?.trim() || null,
      destination: q.destination || "—",
      date: q.created_at,
      startDate: q.start_date ?? null,
      endDate: q.end_date ?? null,
      status: q.status === "published" ? "published" : "draft",
      type: "quote" as const,
      rawStatus: q.status ?? null,
      publicAccessCode: q.public_access_code ?? null,
    })),
    trips: trips.map((t) => ({
      id: t.id,
      name: t.client_name || "Sem nome",
      destination: t.destination || "—",
      date: t.created_at,
      startDate: t.start_date ?? null,
      endDate: t.end_date ?? null,
      status: t.status === "active" ? "published" : "draft",
      type: "trip" as const,
      rawStatus: t.status ?? null,
      publicAccessCode: t.public_access_code ?? null,
    })),
    itineraries: itineraries.map((i) => ({
      id: i.id,
      name: i.destination || "Sem nome",
      destination: i.destination || "—",
      date: i.createdAt || i.created_at,
      status: i.status === "published" || i.status === "approved" ? "published" : "draft",
      type: "itinerary" as const,
      clientName: i.clientName ?? null,
      rawStatus: i.status ?? null,
      publicAccessCode: i.publicAccessCode ?? i.public_access_code ?? null,
    })),
  };
}

function filterAndSort(
  items: ProjectItem[],
  search: string,
  statusFilter: StatusFilter,
  sortOrder: SortOrder
): ProjectItem[] {
  let filtered = items;

  if (search.trim()) {
    const q = normalizeText(search);
    filtered = filtered.filter((item) => {
      const hay = normalizeText(
        [item.name, item.destination, item.clientName ?? ""].join(" | "),
      );
      return hay.includes(q);
    });
  }

  if (statusFilter !== "all") {
    filtered = filtered.filter((item) => item.status === statusFilter);
  }

  if (sortOrder === "az") {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  } else {
    filtered = [...filtered].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  return filtered;
}

function normalizeText(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function parseYmd(v?: string | null): Date | null {
  if (!v) return null;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

/** Período da viagem + noites (ex.: "10/11/2026 — 17/11/2026 · 7 noites"). */
export function formatTripPeriod(start?: string | null, end?: string | null): string {
  const s = parseYmd(start);
  const e = parseYmd(end);
  if (!s && !e) return "Datas a definir";
  const f = (d: Date) => format(d, "dd/MM/yyyy", { locale: ptBR });
  if (s && e) {
    const nights = Math.round((e.getTime() - s.getTime()) / 86400000);
    const label = nights > 0 ? ` · ${nights} ${nights === 1 ? "noite" : "noites"}` : "";
    return `${f(s)} — ${f(e)}${label}`;
  }
  return f((s ?? e)!);
}

function StatusBadge({ status }: { status: ProjectItem["status"] }) {
  if (status === "published") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Publicado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border/60">
      Rascunho
    </span>
  );
}


function TypeBadge({ type }: { type: ProjectType }) {
  const Icon = TYPE_ICON[type];
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
      <Icon className="h-3 w-3" />
      {TYPE_LABELS[type]}
    </span>
  );
}

export default function MeusProjetos() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { plan, isPromotor } = useSubscription();
  const isStartPlan = !isPromotor && plan === "start";
  const nav = useAdminNav();
  /**
   * No painel white label a página mostra apenas Orçamentos, Roteiros,
   * Carteiras e Modelos. Na plataforma tradicional nada muda.
   */
  const { can } = usePermissions();
  const canUseImageLibrary = can("quotes.view") || can("wallet.view");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("recent");
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [templateTarget, setTemplateTarget] = useState<Itinerary | null>(null);

  /** Abre a edição em nova aba interna (gerenciador existente, limite de 10). */
  const openInternalWindow = useOpenInternalWindow();
  const { agencyName, customDomain, domainPending } = useAgencyPublicLinkContext();

  const { quotes, isLoading: quotesLoading, deleteQuote, duplicateQuote } = useQuotes();
  const { trips, isLoading: tripsLoading, deleteTrip, duplicateTrip } = useTrips();
  const { itineraries, isLoading: itinerariesLoading, deleteItinerary, duplicateItinerary } = useItineraries();
  const { templates } = useItineraryTemplates();
  const { notes } = useNotes();
  const { canUseBookingRequests } = useBookingRequestCapability();
  const { enabled: offersEnabled, isLoading: offersLoading } = useOffersEnabled();

  /**
   * A URL é a fonte de verdade da aba ativa: acesso direto, F5, voltar e
   * avançar do navegador refletem sempre o parâmetro `?tab=`. Parâmetros
   * inválidos (ou bloqueados por plano/permissão) caem na primeira aba
   * permitida.
   */
  const allowedTabs = useMemo(() => {
    const tabs: string[] = [];
    if (!isStartPlan) tabs.push("orcamentos");
    if (!isStartPlan) tabs.push("carteiras");
    tabs.push("roteiros", "outros", "modelos");
    if (!isStartPlan) tabs.push("bloco-notas");
    if (!isStartPlan && offersEnabled) tabs.push("offers");
    return tabs;
  }, [isStartPlan, offersEnabled]);

  const defaultTab = isStartPlan ? "roteiros" : "orcamentos";
  const requestedTab = searchParams.get("tab");
  const activeTab =
    requestedTab && (allowedTabs.includes(requestedTab) || (requestedTab === "offers" && offersLoading))
      ? requestedTab
      : defaultTab;

  useEffect(() => {
    if (requestedTab === activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", activeTab);
    setSearchParams(next, { replace: true });
  }, [requestedTab, activeTab, searchParams, setSearchParams]);

  const setActiveTab = (tab: string) => {
    if (tab === activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next);
  };
  /**
   * "Modelos" passou a ser uma visualização com duas subabas (Roteiros e
   * Textos Prontos). Links antigos com ?tab=bloco-notas continuam abrindo
   * direto em Textos Prontos, sem alterar rota, dados ou tabela.
   */
  const isModelosTab = activeTab === "outros" || activeTab === "modelos" || activeTab === "bloco-notas";
  const tabsValue = isModelosTab ? "outros" : activeTab;
  const isProjectTab =
    activeTab === "orcamentos" || activeTab === "carteiras" || activeTab === "roteiros";
  /** Textos Prontos segue apenas a limitação de plano/assinatura do Bloco de Notas. */
  const canUseTextosProntos = !isStartPlan;
  const [modelosSub, setModelosSub] = useState<"roteiros" | "textos" | "imagens">(
    activeTab === "bloco-notas" && canUseTextosProntos ? "textos" : "roteiros"
  );

  useEffect(() => {
    if (activeTab === "bloco-notas" && canUseTextosProntos) setModelosSub("textos");
  }, [activeTab, canUseTextosProntos]);
  const { quoteFiles } = useQuoteFileNumbers(canUseBookingRequests);

  const normalized = useMemo(
    () => normalizeItems(quotes, trips, itineraries),
    [quotes, trips, itineraries]
  );

  const itemsByTab = useMemo(() => {
    switch (activeTab) {
      case "orcamentos":
        return normalized.quotes;
      case "carteiras":
        return normalized.trips;
      case "roteiros":
        return normalized.itineraries;
      default:
        return [];
    }
  }, [activeTab, normalized]);

  const filteredItems = useMemo(
    () => filterAndSort(itemsByTab, search, statusFilter, sortOrder),
    [itemsByTab, search, statusFilter, sortOrder]
  );

  const isLoading = quotesLoading || tripsLoading || itinerariesLoading;

  /** Caminho de edição de cada projeto — chave estável por tipo + ID. */
  const editPathFor = (item: ProjectItem): string => {
    switch (item.type) {
      case "quote":
        return nav.quote(item.id);
      case "trip":
        return nav.wallet(item.id);
      case "itinerary":
        return nav.itinerary(item.id);
    }
  };

  /**
   * Clicar no nome do projeto e clicar no lápis executam exatamente esta ação:
   * abrir a edição em nova aba interna (ou focar a aba já aberta do mesmo
   * projeto), respeitando o limite de 10 abas do gerenciador atual.
   */
  const handleEdit = (item: ProjectItem) => {
    openInternalWindow(editPathFor(item), `${TYPE_LABELS[item.type]} — ${item.name}`);
  };

  /** Link público oficial, ou `null` quando não há versão publicada válida. */
  const publicUrlFor = (item: ProjectItem): string | null =>
    domainPending ? null : buildProjectPublicUrl({
      kind: item.type,
      status: item.rawStatus,
      publicAccessCode: item.publicAccessCode,
      agencyName,
      customDomain,
    });


  const handleDuplicate = (item: ProjectItem) => {
    switch (item.type) {
      case "quote":
        duplicateQuote(item.id);
        break;
      case "trip":
        duplicateTrip(item.id);
        break;
      case "itinerary":
        duplicateItinerary.mutate(item.id);
        break;
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    switch (deleteTarget.type) {
      case "quote":
        deleteQuote(deleteTarget.id);
        break;
      case "trip":
        deleteTrip(deleteTarget.id);
        break;
      case "itinerary":
        deleteItinerary.mutate(deleteTarget.id);
        break;
    }
    setDeleteTarget(null);
  };

  const getTabCount = (tab: string) => {
    switch (tab) {
      case "orcamentos":
        return normalized.quotes.length;
      case "carteiras":
        return normalized.trips.length;
      case "roteiros":
        return normalized.itineraries.length;
      case "modelos":
        return templates.length;
      case "bloco-notas":
        return notes.length;
      default:
        return 0;
    }
  };

  const metrics = useMemo(() => {
    const total = itemsByTab.length;
    const published = itemsByTab.filter((i) => i.status === "published").length;
    const draft = total - published;
    return { total, published, draft };
  }, [itemsByTab]);

  const emptyStateMessage = () => {
    if (search || statusFilter !== "all") {
      return {
        title: "Nenhum resultado encontrado",
        description: "Ajuste sua busca ou filtros para encontrar o projeto desejado.",
      };
    }
    switch (activeTab) {
      case "orcamentos":
        return {
          title: "Nenhum orçamento ainda",
          description: "Crie seu primeiro orçamento profissional para compartilhar com seus clientes.",
          cta: { label: "Novo Orçamento", path: nav.quote() },
        };
      case "carteiras":
        return {
          title: "Nenhuma carteira digital ainda",
          description: "Crie sua primeira carteira digital para organizar a viagem do seu cliente.",
          cta: { label: "Nova Carteira", path: nav.wallet() },
        };
      case "roteiros":
        return {
          title: "Nenhum roteiro ainda",
          description: "Crie seu primeiro roteiro com a ajuda da IA ou manualmente.",
          cta: { label: "Novo Roteiro", path: nav.itinerary() },
        };
      default:
        return { title: "Nenhum item encontrado", description: "" };
    }
  };

  const ProjectRow = ({ item }: { item: ProjectItem }) => {
    if (item.type === "itinerary") {
      const found = itineraries.find((i: any) => i.id === item.id);
      if (found) {
        return (
          <ItineraryListItem
            itinerary={found as Itinerary}
            onTitleClick={() => handleEdit(item)}
            actions={
              /* Somente olho, lápis, duplicar e excluir nesta listagem.
                 Modelo, link e PDF continuam disponíveis no editor. */
              <ProjectRowActions
                publicUrl={publicUrlFor(item)}
                onEdit={() => handleEdit(item)}
                onDuplicate={() => handleDuplicate(item)}
                onDelete={() => setDeleteTarget(item)}
              />
            }
          />
        );
      }
    }
    return (
      <div className="group grid grid-cols-1 md:grid-cols-[1fr_140px_180px] gap-3 md:gap-6 items-start md:items-center px-4 md:px-5 py-3.5 transition-colors hover:bg-muted/40">
        <div className="flex items-start gap-3 min-w-0">
          <ClientAvatar name={item.type === "quote" ? item.clientName || "Sem nome" : item.name} className="h-10 w-10" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p
                className="max-w-full font-medium text-foreground truncate text-[14px] leading-5 cursor-pointer hover:text-primary transition-colors"
                title={item.name}
                onClick={() => handleEdit(item)}
              >
                {item.name}
              </p>
              <TypeBadge type={item.type} />
              {item.type === "quote" && quoteFiles[item.id] && (
                <button
                  type="button"
                  onClick={() => navigate(nav.reservas(quoteFiles[item.id].id))}
                  className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary transition-colors hover:bg-primary/15"
                >
                  <Ticket className="h-3 w-3" />
                  Reserva solicitada · File nº {quoteFiles[item.id].number}
                </button>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
              {item.type === "quote" && item.clientName && item.clientName !== item.name && (
                <span className="max-w-full truncate" title={item.clientName}>{item.clientName}</span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                <span className="truncate max-w-[200px]">{item.destination}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatTripPeriod(item.startDate, item.endDate)}
              </span>
            </div>
          </div>
        </div>

        <div className="md:justify-self-start">
          <StatusBadge status={item.status} />
        </div>

        <div className="flex items-center gap-0.5 md:justify-self-end opacity-100 md:opacity-70 md:group-hover:opacity-100 transition-opacity">
          <ProjectRowActions
            publicUrl={publicUrlFor(item)}
            onEdit={() => handleEdit(item)}
            onDuplicate={() => handleDuplicate(item)}
            onDelete={() => setDeleteTarget(item)}
          />
        </div>
      </div>
    );
  };

  const renderList = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (filteredItems.length === 0) {
      const message = emptyStateMessage();
      const Icon = TYPE_ICON[activeTab as ProjectType] || FolderOpen;
      return (
        <div className="flex flex-col items-center justify-center text-center py-16 px-6">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
            <Icon className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">{message.title}</p>
          {message.description && (
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">{message.description}</p>
          )}
          {message.cta && (
            <Button onClick={() => navigate(message.cta!.path)} className="mt-4 h-10 rounded-lg">
              <Plus className="h-4 w-4" />
              {message.cta!.label}
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="divide-y divide-border/50">
        {filteredItems.map((item) => (
          <ProjectRow key={`${item.type}-${item.id}`} item={item} />
        ))}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <TooltipProvider delayDuration={200}>
        <div className="w-full space-y-6">
          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 flex-shrink-0">
              <FolderOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                Meus Projetos
              </h1>
              <p className="text-muted-foreground text-sm mt-0.5">
                Gerencie todos os seus orçamentos, carteiras digitais e roteiros em um só lugar.
              </p>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={tabsValue} onValueChange={setActiveTab}>
            <div className="border-b border-border/60">
              <TabsList className="h-auto w-full sm:w-auto bg-transparent p-0 gap-4 sm:gap-6 rounded-none justify-start overflow-x-auto overflow-y-hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

                {!isStartPlan && (
                  <TabsTrigger
                    value="orcamentos"
                    className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                  >
                    <FileText className="h-4 w-4" />
                    <span className="hidden sm:inline">Orçamentos</span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">
                      {getTabCount("orcamentos")}
                    </Badge>
                  </TabsTrigger>
                )}
                {!isStartPlan && (
                  <TabsTrigger
                    value="carteiras"
                    className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                  >
                    <Wallet className="h-4 w-4" />
                    <span className="hidden sm:inline">Carteiras digitais</span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">
                      {getTabCount("carteiras")}
                    </Badge>
                  </TabsTrigger>
                )}
                <TabsTrigger
                  value="roteiros"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  <Route className="h-4 w-4" />
                  <span className={cn(isStartPlan ? "inline" : "hidden sm:inline")}>Roteiros</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">
                    {getTabCount("roteiros")}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger
                  value="outros"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  <Star className="h-4 w-4" />
                  <span className={cn(isStartPlan ? "inline" : "hidden sm:inline")}>Outros</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">
                    {getTabCount("modelos")}
                  </Badge>
                </TabsTrigger>
                {!isStartPlan && offersEnabled && (
                  <TabsTrigger
                    value="offers"
                    className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                  >
                    <Tag className="h-4 w-4" />
                    <span className="hidden sm:inline">Ofertas</span>
                  </TabsTrigger>
                )}
              </TabsList>
            </div>

            {isProjectTab && (
              /* Toolbar de busca, filtros e ordenação (Orçamentos/Carteiras/Roteiros) */
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1 sm:max-w-[380px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={activeTab === "orcamentos" ? "Buscar por título, cliente ou destino..." : "Buscar por nome, cliente ou destino..."}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-10 rounded-lg bg-background"
                />
              </div>
              <div className="flex items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-10 rounded-lg gap-2 text-muted-foreground hover:text-foreground"
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      <span className="text-sm">
                        Filtros
                        {statusFilter !== "all" && (
                          <span className="ml-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-semibold text-primary">
                            1
                          </span>
                        )}
                      </span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-56 p-2">
                    <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Status</p>
                    {(
                      [
                        { v: "all", label: "Todos" },
                        { v: "published", label: "Publicado" },
                        { v: "draft", label: "Rascunho" },
                      ] as { v: StatusFilter; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setStatusFilter(opt.v)}
                        className={cn(
                          "w-full text-left rounded-md px-2 py-1.5 text-sm transition-colors",
                          statusFilter === opt.v
                            ? "bg-muted text-foreground font-medium"
                            : "hover:bg-muted/60"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </PopoverContent>
                </Popover>
                <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as SortOrder)}>
                  <SelectTrigger className="w-[150px] h-10 rounded-lg">
                    <SelectValue placeholder="Ordenar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recent">Mais recentes</SelectItem>
                    <SelectItem value="az">{activeTab === "orcamentos" ? "Título A-Z" : "Nome A-Z"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            )}

            {!isStartPlan && (
              <TabsContent value="orcamentos" className="mt-5 space-y-4">
                {metrics.total > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      { label: "Total", value: metrics.total, dot: "bg-foreground/40" },
                      { label: "Publicados", value: metrics.published, dot: "bg-emerald-500" },
                      { label: "Rascunhos", value: metrics.draft, dot: "bg-muted-foreground/50" },
                    ].map((m) => (
                      <Card
                        key={m.label}
                        className="rounded-xl border-border/60 bg-card px-4 py-3 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
                          <span className="text-xs font-medium text-muted-foreground truncate">{m.label}</span>
                        </div>
                        <span className="text-lg font-semibold text-foreground tabular-nums">{m.value}</span>
                      </Card>
                    ))}
                  </div>
                )}
                <Card className="rounded-2xl border-border/60 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
                  {filteredItems.length > 0 && (
                    <div className="hidden md:grid grid-cols-[1fr_140px_180px] gap-6 items-center px-5 py-2.5 border-b border-border/60 bg-muted/20 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <div>Orçamento</div>
                      <div>Status</div>
                      <div className="justify-self-end pr-1">Ações</div>
                    </div>
                  )}
                  {renderList()}
                </Card>
              </TabsContent>
            )}
            {!isStartPlan && (
              <TabsContent value="carteiras" className="mt-5 space-y-4">
                {metrics.total > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      { label: "Total", value: metrics.total, dot: "bg-foreground/40" },
                      { label: "Ativas", value: metrics.published, dot: "bg-emerald-500" },
                      { label: "Rascunhos", value: metrics.draft, dot: "bg-muted-foreground/50" },
                    ].map((m) => (
                      <Card
                        key={m.label}
                        className="rounded-xl border-border/60 bg-card px-4 py-3 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
                          <span className="text-xs font-medium text-muted-foreground truncate">{m.label}</span>
                        </div>
                        <span className="text-lg font-semibold text-foreground tabular-nums">{m.value}</span>
                      </Card>
                    ))}
                  </div>
                )}
                <Card className="rounded-2xl border-border/60 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
                  {filteredItems.length > 0 && (
                    <div className="hidden md:grid grid-cols-[1fr_140px_180px] gap-6 items-center px-5 py-2.5 border-b border-border/60 bg-muted/20 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <div>Cliente</div>
                      <div>Status</div>
                      <div className="justify-self-end pr-1">Ações</div>
                    </div>
                  )}
                  {renderList()}
                </Card>
              </TabsContent>
            )}
            <TabsContent value="roteiros" className="mt-5 space-y-4">
              {metrics.total > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {[
                    { label: "Total", value: metrics.total, dot: "bg-foreground/40" },
                    { label: "Publicados", value: metrics.published, dot: "bg-emerald-500" },
                    { label: "Rascunhos", value: metrics.draft, dot: "bg-muted-foreground/50" },
                  ].map((m) => (
                    <Card
                      key={m.label}
                      className="rounded-xl border-border/60 bg-card px-4 py-3 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
                        <span className="text-xs font-medium text-muted-foreground truncate">{m.label}</span>
                      </div>
                      <span className="text-lg font-semibold text-foreground tabular-nums">{m.value}</span>
                    </Card>
                  ))}
                </div>
              )}
              <Card className="rounded-2xl border-border/60 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
                {filteredItems.length > 0 && (
                  <div className="hidden md:grid grid-cols-[1fr_140px_180px] gap-6 items-center px-5 py-2.5 border-b border-border/60 bg-muted/20 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <div>Cliente</div>
                    <div>Status</div>
                    <div className="justify-self-end pr-1">Ações</div>
                  </div>
                )}
                {renderList()}
              </Card>
            </TabsContent>
            <TabsContent value="outros" className="mt-5 space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground">Outros</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Modelos de roteiro, textos prontos e imagens da sua agência.
                </p>
              </div>
              <Tabs
                value={modelosSub}
                onValueChange={(v) => {
                  if (v === "roteiros" || (v === "textos" && canUseTextosProntos) || (v === "imagens" && canUseImageLibrary)) setModelosSub(v);
                }}
              >
                <div className="border-b border-border/60">
                  <TabsList className="h-auto w-full sm:w-auto bg-transparent p-0 gap-4 sm:gap-6 rounded-none justify-start overflow-x-auto overflow-y-hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <TabsTrigger value="roteiros" className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100">
                      <Route className="h-4 w-4" />
                      Modelos de Roteiro
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">
                        {getTabCount("modelos")}
                      </Badge>
                    </TabsTrigger>
                    {canUseTextosProntos && (
                      <TabsTrigger value="textos" className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100">
                        <StickyNote className="h-4 w-4" />
                        Textos Prontos
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">
                          {getTabCount("bloco-notas")}
                        </Badge>
                      </TabsTrigger>
                    )}
                    {canUseImageLibrary && (
                      <TabsTrigger value="imagens" className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100">
                        <Images className="h-4 w-4" />
                        Biblioteca de Imagens
                      </TabsTrigger>
                    )}
                  </TabsList>
                </div>
                <TabsContent value="roteiros" className="mt-5">
                  <TemplatesGrid />
                </TabsContent>
                {canUseTextosProntos && (
                  <TabsContent value="textos" className="mt-5">
                    <BlocoNotasContent variant="texts" />
                  </TabsContent>
                )}
                {canUseImageLibrary && (
                  <TabsContent value="imagens" className="mt-5">
                    <BibliotecaImagens embedded />
                  </TabsContent>
                )}
              </Tabs>
            </TabsContent>
            {offersEnabled && !isStartPlan && (
              <TabsContent value="offers" className="mt-5">
                <OffersTab />
              </TabsContent>
            )}
          </Tabs>
        </div>

        {/* Delete confirmation */}
        <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir item</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir "{deleteTarget?.name}"? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Save as template */}
        {templateTarget && (
          <SaveAsTemplateDialog
            open={!!templateTarget}
            onOpenChange={(open) => !open && setTemplateTarget(null)}
            itinerary={templateTarget}
          />
        )}
      </TooltipProvider>
    </DashboardLayout>
  );
}
