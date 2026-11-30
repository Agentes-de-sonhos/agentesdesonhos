import { useState, useEffect } from "react";
import { PUBLIC_DOMAIN } from "@/lib/platform-version";
import { buildRoteiroLink } from "@/lib/roteiro-domain";
import { useAgencyPublicLinkContext } from "@/hooks/useAgencyPublicLinkContext";
import { PublicShareBar } from "@/components/shared/PublicShareBar";
import { buildProjectPublicUrl } from "@/lib/projectPublicUrl";
import { copyTextToClipboard } from "@/lib/public-share-message";
import { useAuth } from "@/hooks/useAuth";
import { fetchAgentProfile, type AgentProfile } from "@/hooks/useAgentProfile";
import { useParams, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { ItineraryForm } from "@/components/itinerary/ItineraryForm";
import { ItineraryBriefingWizard } from "@/components/itinerary/ItineraryBriefingWizard";
import { ItineraryEditor } from "@/components/itinerary/ItineraryEditor";
import { PricingSectionCard } from "@/components/itinerary/PricingSectionCard";
import { DocumentSignatureCard } from "@/components/quote/QuoteSignatureCard";
import { QuoteStepCard } from "@/components/quote/QuoteStepCard";
import { QuoteStepsGuide } from "@/components/quote/QuoteStepsGuide";
import { ItinerarySettingsModal } from "@/components/itinerary/ItinerarySettingsModal";
import { ItineraryDaysOrganizer } from "@/components/itinerary/ItineraryDaysOrganizer";
import { ItineraryDatesEditor } from "@/components/itinerary/ItineraryDatesEditor";
import { ItineraryPassengersCard } from "@/components/itinerary/ItineraryPassengersCard";
import { ImportSourceDialog } from "@/components/itinerary/ImportSourceDialog";
import { ImportQuoteItineraryDialog } from "@/components/itinerary/ImportQuoteItineraryDialog";
import { AIGeneratingOverlay } from "@/components/itinerary/AIGeneratingOverlay";
import { CriticalErrorState } from "@/components/common/CriticalErrorState";
import { BrandCloudLoader } from "@/components/shared/BrandCloudLoader";
import { ItineraryCard } from "@/components/itinerary/ItineraryCard";
import {
  ItineraryListItem,
  itineraryMatchesSearch,
} from "@/components/itinerary/ItineraryListItem";
import { useDebounce } from "@/hooks/useDebounce";
import {
  Search as SearchIcon,
  Eye,
  Trash2,
} from "lucide-react";
import { downloadPDF } from "@/components/itinerary/ItineraryPDF";
import { resolvePublicLocale } from "@/i18n/publicMaterials/locale";
import { PublishReviewDialog } from "@/components/itinerary/PublishReviewDialog";
import { useItineraries } from "@/hooks/useItineraries";
import { useDailyLimit } from "@/hooks/useDailyLimit";
import { useItineraryDaysWeather } from "@/hooks/useTripWeather";
import { parseLocalDate } from "@/lib/dateParsing";
import { ItineraryFormData, Itinerary, ItineraryDay } from "@/types/itinerary";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { attachItineraryToTrip } from "@/lib/roteiro-domain";
import { Wand2, Check, Download, FileText, Link2, Loader2, Lock, Pencil, X, ImageIcon, Sparkles, Star, Users, Quote } from "lucide-react";
import { SaveAsTemplateDialog } from "@/components/itinerary/SaveAsTemplateDialog";

import { ImportItineraryWizard } from "@/components/itinerary/ImportItineraryWizard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ExternalLink, Copy } from "lucide-react";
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
import { useAdminNav } from "@/lib/agencyAdminNav";
import { useOpenInternalWindow } from "@/workspace/useOpenInternalWindow";

export default function CriarRoteiro() {
  const nav = useAdminNav();
  const openInternalWindow = useOpenInternalWindow();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const fromTripId = searchParams.get("fromTrip");
  const prefillDestination = searchParams.get("destination") || undefined;
  const prefillStart = searchParams.get("start") || undefined;
  const prefillEnd = searchParams.get("end") || undefined;
  const prefillClientId = searchParams.get("clientId") || undefined;
  const prefillClientName = searchParams.get("clientName") || undefined;

  const initialFormValues = (prefillDestination || prefillStart || prefillEnd || prefillClientId)
    ? {
        destination: prefillDestination,
        startDate: prefillStart ? parseLocalDate(prefillStart) : undefined,
        endDate: prefillEnd ? parseLocalDate(prefillEnd) : undefined,
        client: prefillClientId && prefillClientName
          ? { id: prefillClientId, name: prefillClientName }
          : null,
      }
    : undefined;
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"create" | "list" | "templates">("create");

  const [isGenerating, setIsGenerating] = useState(false);
  const [currentItinerary, setCurrentItinerary] = useState<(Itinerary & { days: ItineraryDay[] }) | null>(null);
  const [formData, setFormData] = useState<ItineraryFormData | null>(null);
  const [publishReviewOpen, setPublishReviewOpen] = useState(false);
  const [pendingPublishId, setPendingPublishId] = useState<string | null>(null);
  const [editTextOpen, setEditTextOpen] = useState(false);
  const [editPhotosOpen, setEditPhotosOpen] = useState(false);
  const [isEditingIntro, setIsEditingIntro] = useState(false);
  const [editIntroText, setEditIntroText] = useState("");
  const [savingIntro, setSavingIntro] = useState(false);
  const [agentProfile, setAgentProfile] = useState<AgentProfile | null>(null);
  const { agencyName: publicAgencyName, customDomain } = useAgencyPublicLinkContext();
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [lastFormData, setLastFormData] = useState<ItineraryFormData | null>(null);
  const [approvalPromptOpen, setApprovalPromptOpen] = useState(false);
  const [approveAllConfirmOpen, setApproveAllConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"pdf" | "link" | null>(null);
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [generatedLinkUrl, setGeneratedLinkUrl] = useState<string | null>(null);
  const [templateTargetItinerary, setTemplateTargetItinerary] = useState<Itinerary | null>(null);
  const [importWizardOpen, setImportWizardOpen] = useState(false);
  const [importSourceOpen, setImportSourceOpen] = useState(false);
  const [importQuoteOpen, setImportQuoteOpen] = useState(false);
  const [listSearch, setListSearch] = useState("");
  const debouncedListSearch = useDebounce(listSearch, 200);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isRouteItineraryLoading, setIsRouteItineraryLoading] = useState(Boolean(id));
  const [routeItineraryLoadFailed, setRouteItineraryLoadFailed] = useState(false);
  const [routeLoadAttempt, setRouteLoadAttempt] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isApprovingAll, setIsApprovingAll] = useState(false);

  const {
    itineraries,
    isLoading,
    createItinerary,
    createItineraryWithAI,
    generateWithAI,
    saveGeneratedItinerary,
    getItineraryWithDetails,
    updateActivity,
    deleteActivity,
    addActivity,
    moveActivity,
    reorderActivities,
    updateItineraryStatus,
    updateItineraryDetails,
    adjustItineraryDates,
    reorderDays,
    mutateItineraryDays,
    deleteItinerary,
  } = useItineraries();

  const [isEditingDestination, setIsEditingDestination] = useState(false);
  const [editDestination, setEditDestination] = useState("");
  const [travelersPopoverOpen, setTravelersPopoverOpen] = useState(false);
  const [editAdults, setEditAdults] = useState(1);
  const [editChildren, setEditChildren] = useState(0);
  const [savingTravelers, setSavingTravelers] = useState(false);
  const [savingDates, setSavingDates] = useState(false);
  const [savingPassengers, setSavingPassengers] = useState(false);
  const [isEditingHeadline, setIsEditingHeadline] = useState(false);
  const [editHeadline, setEditHeadline] = useState("");
  const [savingHeadline, setSavingHeadline] = useState(false);

  const { canUse: canCreateItinerary, remaining: itinerariesRemaining, hasLimit, incrementUsage } = useDailyLimit("itinerary");

  // Weather for current itinerary (used for PDF + future UI)
  const wxStart = currentItinerary ? parseLocalDate(currentItinerary.startDate) : new Date();
  const wxEnd = currentItinerary ? parseLocalDate(currentItinerary.endDate) : new Date();
  const { weatherByDate } = useItineraryDaysWeather(currentItinerary?.destination, currentItinerary?.days, wxStart, wxEnd);

  useEffect(() => {
    if (user?.id) {
      fetchAgentProfile(user.id, supabase).then(setAgentProfile);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!id) {
      setIsRouteItineraryLoading(false);
      setRouteItineraryLoadFailed(false);
      return;
    }

    let isCurrentRequest = true;
    setCurrentItinerary(null);
    setIsRouteItineraryLoading(true);
    setRouteItineraryLoadFailed(false);

    getItineraryWithDetails(id)
      .then((data) => {
        if (!isCurrentRequest) return;
        setCurrentItinerary(data);
        setActiveTab("create");
        if (data.status === "published" && data.shareToken) {
          setGeneratedLinkUrl(buildItineraryUrl(data));
        }
      })
      .catch(() => {
        if (!isCurrentRequest) return;
        setRouteItineraryLoadFailed(true);
        toast.error("Erro ao carregar roteiro");
      })
      .finally(() => {
        if (isCurrentRequest) setIsRouteItineraryLoading(false);
      });

    return () => {
      isCurrentRequest = false;
    };
    // A nova tentativa é intencionalmente controlada pelo botão de erro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, routeLoadAttempt]);

  // Recompute the public link once the agency profile finishes loading, so
  // we always prefer seuroteiro.tur.br/{agencia}/{code} over the legacy
  // vitrine.tur.br/roteiro/{token} fallback.
  useEffect(() => {
    if (!currentItinerary) return;
    if (currentItinerary.status !== "published" || !currentItinerary.shareToken) return;
    setGeneratedLinkUrl(buildItineraryUrl(currentItinerary));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicAgencyName, agentProfile?.agency_name, customDomain, currentItinerary?.id, currentItinerary?.publicAccessCode, currentItinerary?.shareToken, currentItinerary?.status]);

  const loadItinerary = async (itineraryId: string) => {
    try {
      const data = await getItineraryWithDetails(itineraryId);
      setCurrentItinerary((current) => current?.id === data.id
        ? { ...data, adultsCount: current.adultsCount, childrenCount: current.childrenCount }
        : data);
      setActiveTab("create");
      if (data.status === "published" && data.shareToken) {
        setGeneratedLinkUrl(buildItineraryUrl(data));
      }
    } catch (error) {
      toast.error("Erro ao carregar roteiro");
    }
  };

  const [briefingWizardOpen, setBriefingWizardOpen] = useState(false);

  const handleCreateItinerary = async (data: ItineraryFormData): Promise<boolean> => {
    if (!canCreateItinerary) {
      toast.error("Limite diário atingido. Faça upgrade para o Plano Fundador para criar roteiros ilimitados.");
      return false;
    }
    setIsGenerating(true);
    setFormData(data);
    setLastFormData(data);
    setGenerationError(null);

    try {
      // Fluxo compartilhado: cria, gera com IA, salva e limpa em caso de falha
      const itinerary = await createItineraryWithAI(data);

      // Load complete itinerary
      const completeItinerary = await getItineraryWithDetails(itinerary.id);
      setCurrentItinerary({ ...completeItinerary, adultsCount: data.adultsCount ?? data.travelersCount, childrenCount: data.childrenCount ?? 0 });

      // Only increment usage AFTER successful creation
      await incrementUsage();

      // Se veio de uma Carteira Digital, vincular o roteiro recém-criado
      if (fromTripId) {
        try {
          await attachItineraryToTrip(fromTripId, itinerary.id);
          toast.success("Roteiro vinculado à Carteira Digital com sucesso!");
        } catch (attachErr) {
          console.error("Erro ao vincular roteiro à carteira:", attachErr);
          toast.error("Erro ao vincular roteiro à Carteira Digital.");
        }
      }

      toast.success("Roteiro gerado com sucesso!");
      return true;
    } catch (error) {
      console.error("Error creating itinerary:", error);
      const message = error instanceof Error ? error.message : "Erro ao gerar roteiro";
      setGenerationError(message);
      toast.error(message);
      return false;
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRetryGeneration = () => {
    if (lastFormData) {
      setGenerationError(null);
      handleCreateItinerary(lastFormData);
    } else {
      setGenerationError(null);
    }
  };

  // Apenas campos explicitamente mapeados são enviados ao banco.
  // Novos campos precisam ser adicionados manualmente aqui.
  const handleUpdateDayCity = async (dayId: string, city: string) => {
    const value = city.trim() || null;
    const { error } = await supabase.from("itinerary_days").update({ city: value }).eq("id", dayId);
    if (error) {
      toast.error("Não foi possível salvar a cidade do dia.");
      return;
    }
    setCurrentItinerary((cur) => cur ? { ...cur, days: cur.days.map((d) => d.id === dayId ? { ...d, city: value } : d) } : cur);
  };

  const handleUpdateActivity = (activityId: string, updates: Partial<Record<string, unknown>>) => {
    const dbUpdates: Record<string, unknown> = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.location !== undefined) dbUpdates.location = updates.location;
    if (updates.estimatedDuration !== undefined) dbUpdates.estimated_duration = updates.estimatedDuration;
    if (updates.estimatedCost !== undefined) dbUpdates.estimated_cost = updates.estimatedCost;
    if (updates.isApproved !== undefined) dbUpdates.is_approved = updates.isApproved;
    if (updates.photo_url !== undefined) dbUpdates.photo_url = updates.photo_url;
    if (updates.document_urls !== undefined) dbUpdates.document_urls = updates.document_urls;
    if (updates.linkedTripServiceId !== undefined) dbUpdates.linked_trip_service_id = updates.linkedTripServiceId;
    if (updates.mapsUrl !== undefined) dbUpdates.maps_url = updates.mapsUrl;

    updateActivity.mutate(
      { activityId, updates: dbUpdates },
      {
        onSuccess: () => {
          if (currentItinerary) {
            loadItinerary(currentItinerary.id);
          }
          toast.success("Atividade atualizada");
        },
      }
    );
  };

  const handleDeleteActivity = (activityId: string) => {
    deleteActivity.mutate(activityId, {
      onSuccess: () => {
        if (currentItinerary) {
          loadItinerary(currentItinerary.id);
        }
        toast.success("Atividade removida");
      },
    });
  };

  const handleAddActivity = (dayId: string, activity: Parameters<typeof addActivity.mutate>[0]["activity"]) => {
    addActivity.mutate(
      { dayId, activity },
      {
        onSuccess: () => {
          if (currentItinerary) {
            loadItinerary(currentItinerary.id);
          }
          toast.success("Atividade adicionada");
        },
      }
    );
  };

  const handleMoveActivity = (
    activityId: string,
    dayId: string,
    period: "manha" | "tarde" | "noite"
  ) => {
    moveActivity.mutate(
      { activityId, dayId, period },
      {
        onSuccess: () => {
          if (currentItinerary) {
            loadItinerary(currentItinerary.id);
          }
          toast.success("Atividade movida");
        },
      }
    );
  };

  const handleReorderActivities = (
    updates: { id: string; orderIndex: number }[]
  ) => {
    if (!updates.length) return;
    reorderActivities.mutate(updates, {
      onSuccess: () => {
        if (currentItinerary) {
          loadItinerary(currentItinerary.id);
        }
      },
    });
  };

  const handleApproveAll = async () => {
    if (!currentItinerary) return;
    setIsApprovingAll(true);
    try {
      for (const day of currentItinerary.days) {
        for (const activity of day.activities) {
          if (!activity.isApproved && activity.id) {
            await updateActivity.mutateAsync({
              activityId: activity.id,
              updates: { is_approved: true },
            });
          }
        }
      }

      await updateItineraryStatus.mutateAsync({
        itineraryId: currentItinerary.id,
        status: "approved",
      });

      await loadItinerary(currentItinerary.id);
      toast.success("Roteiro aprovado!");
    } finally {
      setIsApprovingAll(false);
    }
  };

  const handleGeneratePDF = async (itineraryId: string) => {
    try {
      const data = await getItineraryWithDetails(itineraryId);
      downloadPDF(data, agentProfile, weatherByDate, resolvePublicLocale(agentProfile));
    } catch (error) {
      toast.error("Erro ao gerar PDF");
    }
  };

  const buildItineraryUrl = (itinerary: Itinerary) => {
    const code = itinerary.publicAccessCode;
    const agencyName = publicAgencyName || agentProfile?.agency_name;
    if (code && agencyName) {
      return buildRoteiroLink(agencyName, code, customDomain);
    }
    return `${PUBLIC_DOMAIN}/roteiro/${itinerary.shareToken}`;
  };

  const openPublishReview = async (itineraryId: string) => {
    // Ensure currentItinerary is loaded for the dialog
    if (!currentItinerary || currentItinerary.id !== itineraryId) {
      await loadItinerary(itineraryId);
    }
    setPendingPublishId(itineraryId);
    setPublishReviewOpen(true);
  };

  const handlePublish = async (itineraryId: string) => {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    const shareToken = Array.from(array)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    await updateItineraryStatus.mutateAsync({
      itineraryId,
      status: "published",
      shareToken,
    });

    // Refetch to get public_access_code
    const { data: refreshed } = await supabase
      .from("itineraries")
      .select("public_access_code, share_token")
      .eq("id", itineraryId)
      .single();

    const code = (refreshed as any)?.public_access_code;
    const agencyName = publicAgencyName || agentProfile?.agency_name;
    const url = code && agencyName
      ? buildRoteiroLink(agencyName, code, customDomain)
      : `${PUBLIC_DOMAIN}/roteiro/${shareToken}`;

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // A publicação já foi concluída; indisponibilidade do clipboard não deve
      // impedir a interface de refletir o status oficial salvo.
    }
    toast.success("Link copiado! O roteiro foi publicado.");
    setGeneratedLinkUrl(url);
    return url;
  };

  const handleConfirmPublish = async (data: {
    introText: string | null;
    images: string[];
    coverUrl: string | null;
    showIntro: boolean;
  }) => {
    if (!pendingPublishId) return;
    await updateItineraryDetails.mutateAsync({
      itineraryId: pendingPublishId,
      updates: {
        destination_intro_text: data.introText,
        destination_intro_images: data.images,
        cover_image_url: data.coverUrl,
        show_destination_intro: data.showIntro,
      },
    });
    await handlePublish(pendingPublishId);
    if (currentItinerary?.id === pendingPublishId) {
      await loadItinerary(pendingPublishId);
    }
    setPendingPublishId(null);
  };

  const handleCopyLink = async (shareToken: string) => {
    // Find itinerary by shareToken to use new URL if available
    const found = itineraries.find(i => i.shareToken === shareToken);
    const url = found ? buildItineraryUrl(found) : `${PUBLIC_DOMAIN}/roteiro/${shareToken}`;
    const ok = await copyTextToClipboard(url);
    if (ok) toast.success("Link copiado!");
    else toast.error("Não foi possível copiar automaticamente. Tente novamente.");
  };

  const handleDelete = (itineraryId: string) => {
    // Confirmation is handled inside ItineraryCard's own AlertDialog
    deleteItinerary.mutate(itineraryId, {
      onSuccess: () => {
        if (currentItinerary?.id === itineraryId) {
          setCurrentItinerary(null);
        }
      },
    });
  };


  const areAllActivitiesApproved = (itinerary: Itinerary & { days: ItineraryDay[] }) => {
    if (!itinerary.days || itinerary.days.length === 0) return false;
    return itinerary.days.every((d) =>
      d.activities.length === 0 ? true : d.activities.every((a) => a.isApproved)
    );
  };

  const proceedWithAction = async (action: "pdf" | "link") => {
    if (!currentItinerary) return;
    if (action === "pdf") {
      await handleGeneratePDF(currentItinerary.id);
      return;
    }
    // link
    if (currentItinerary.status === "published" && currentItinerary.shareToken) {
      const url = buildItineraryUrl(currentItinerary);
      setGeneratedLinkUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copiado!");
      } catch {}
      return;
    }
    setPendingPublishId(currentItinerary.id);
    setPublishReviewOpen(true);
  };

  const handleActionClick = (action: "pdf" | "link") => {
    if (!currentItinerary) return;
    if (!areAllActivitiesApproved(currentItinerary)) {
      setPendingAction(action);
      setApprovalPromptOpen(true);
      return;
    }
    proceedWithAction(action);
  };

  const handleConfirmApprovalAndProceed = async () => {
    if (!currentItinerary || !pendingAction) return;
    setIsProcessingAction(true);
    try {
      await handleApproveAll();
      // Reload to get fresh approved state
      const fresh = await getItineraryWithDetails(currentItinerary.id);
      setCurrentItinerary(fresh);
      const action = pendingAction;
      setApprovalPromptOpen(false);
      setPendingAction(null);
      if (action === "pdf") {
        await handleGeneratePDF(fresh.id);
      } else {
        if (fresh.status === "published" && fresh.shareToken) {
          const url = buildItineraryUrl(fresh);
          setGeneratedLinkUrl(url);
          try { await navigator.clipboard.writeText(url); } catch {}
          toast.success("Link copiado!");
        } else {
          setPendingPublishId(fresh.id);
          setPublishReviewOpen(true);
        }
      }
    } finally {
      setIsProcessingAction(false);
    }
  };

  if (id && (isRouteItineraryLoading || !currentItinerary)) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[40vh] w-full items-center justify-center">
          {routeItineraryLoadFailed ? (
            <CriticalErrorState
              title="Não foi possível carregar o roteiro"
              description="Tente novamente para abrir este roteiro."
              onRetry={() => setRouteLoadAttempt((attempt) => attempt + 1)}
              retryLabel="Tentar novamente"
            />
          ) : (
            <BrandCloudLoader label="Carregando roteiro" />
          )}
        </div>
      </DashboardLayout>
    );
  }

  const itineraryPublicUrl = currentItinerary ? buildProjectPublicUrl({
    kind: "itinerary",
    status: currentItinerary.status,
    publicAccessCode: currentItinerary.publicAccessCode,
    agencyName: publicAgencyName || agentProfile?.agency_name,
    customDomain,
  }) : null;
  const isPublished = currentItinerary?.status === "published";
  const itineraryGuideSteps = [
    { step: 1, short: "Revisar e editar", hint: "Revise, edite, adicione ou remova atividades.", accentClass: "bg-sky-500" },
    { step: 2, short: "Aprovar atividades", hint: "Confirme todas as atividades que farão parte do roteiro.", accentClass: "bg-emerald-500" },
    { step: 3, short: "Configurar roteiro", hint: "Ajuste dados, dias, valores, condições e assinatura.", accentClass: "bg-violet-500" },
    ...(!isPublished ? [{ step: 4, short: "Publicar roteiro", hint: "Publique para liberar o link, a mensagem, o PDF e o modelo.", accentClass: "bg-rose-500" }] : []),
  ];

  return (
    <DashboardLayout>
      <div className="w-full min-w-0 max-w-full space-y-6 animate-fade-in">
        <PageHeader
          pageKey="criar-roteiro"
          title="Criar Roteiro"
          subtitle="Gere roteiros personalizados com inteligência artificial"
          icon={Wand2}
        />

        {!currentItinerary ? (
          <Tabs
            value={activeTab}
            onValueChange={(v) => {
              // "Meus Roteiros" e "Meus Modelos" abrem Meus Projetos em NOVA ABA,
              // mantendo esta página de criação aberta (plataforma, SiteLab e
              // sites das agências) sem perder o formulário em andamento.
              if (v === "list") { openInternalWindow(nav.projects("roteiros")); return; }
              if (v === "templates") { openInternalWindow(nav.projects("modelos")); return; }
              setActiveTab(v as "create" | "list" | "templates");
            }}
          >
            <div className="flex items-end justify-between gap-4 border-b border-border/60">
              <TabsList className="h-auto bg-transparent p-0 gap-6 rounded-none justify-start">
                <TabsTrigger
                  value="create"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  Novo Roteiro
                </TabsTrigger>
                <TabsTrigger
                  value="list"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  Meus Roteiros
                </TabsTrigger>
                <TabsTrigger
                  value="templates"
                  className="relative h-auto rounded-none border-0 bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-muted-foreground shadow-none data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
                >
                  Meus Modelos
                </TabsTrigger>
              </TabsList>

              {activeTab === "list" && (
                <Button
                  size="sm"
                  onClick={() => setActiveTab("create")}
                  className="mb-2 h-9 rounded-lg px-3.5 text-sm shadow-sm"
                >
                  <Wand2 className="h-4 w-4" />
                  Novo Roteiro
                </Button>
              )}
            </div>

            <TabsContent value="create" className="mt-5 space-y-4">
              {hasLimit && (
                <div className={`max-w-3xl p-3 rounded-xl border text-sm flex items-center gap-2 ${canCreateItinerary ? 'bg-muted/40 border-border/60 text-muted-foreground' : 'bg-destructive/10 border-destructive/30 text-destructive'}`}>
                  {canCreateItinerary ? (
                    <><Wand2 className="h-4 w-4" /> Você pode criar mais {itinerariesRemaining} roteiro(s) hoje.</>
                  ) : (
                    <><Lock className="h-4 w-4" /> Limite diário atingido. Faça upgrade para o Plano Fundador para roteiros ilimitados.</>
                  )}
                </div>
              )}
              {generationError ? (
                <div className="max-w-3xl">
                  <CriticalErrorState
                    title="Não foi possível gerar o roteiro"
                    description="A geração foi interrompida. Você pode tentar novamente. Se o erro persistir, resete sua sessão para limpar dados temporários do navegador."
                    errorMessage={generationError}
                    onRetry={lastFormData ? handleRetryGeneration : undefined}
                    retryLabel="Tentar novamente"
                  />
                </div>
              ) : null}
              <Card className="max-w-4xl rounded-2xl border-border/60 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
                <CardHeader className="px-6 py-5 border-b border-border/60 bg-muted/20">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 md:flex-1">
                      <CardTitle className="text-lg font-semibold tracking-tight flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        Novo Roteiro de Viagem
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1 md:whitespace-nowrap">
                        Preencha os dados e deixe a IA criar um roteiro personalizado.
                      </p>
                    </div>

                    {/* Importação unificada: roteiro pronto (arquivo) ou orçamento */}
                    <div className="flex flex-col items-start gap-1 md:shrink-0 md:items-end">
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <FileText className="h-4 w-4 text-primary" />
                        Já tem um roteiro ou orçamento?
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setImportSourceOpen(true)}
                        className="shrink-0 h-9 rounded-lg"
                      >
                        <Download className="h-4 w-4" />
                        Importar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setBriefingWizardOpen(true)}
                        className="shrink-0 h-9 rounded-lg"
                      >
                        <Sparkles className="h-4 w-4" />
                        Novo assistente (teste)
                      </Button>
                      <ItineraryBriefingWizard
                        open={briefingWizardOpen}
                        onOpenChange={setBriefingWizardOpen}
                        isLoading={isGenerating}
                        onGenerate={async (data) => {
                          const ok = await handleCreateItinerary(data);
                          if (ok) setBriefingWizardOpen(false);
                        }}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <ItineraryForm
                    onSubmit={handleCreateItinerary}
                    isLoading={isGenerating}
                    initialValues={initialFormValues}
                  />
                </CardContent>
              </Card>

            </TabsContent>

            <TabsContent value="list" className="mt-5">
              <div className="relative mb-4 max-w-md">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por roteiro, cliente ou destino..."
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  className="pl-9 h-10 rounded-lg bg-background"
                />
              </div>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : itineraries.length === 0 ? (
                <Card className="p-8 text-center">
                  <Wand2 className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 font-display text-lg font-semibold">
                    Nenhum roteiro criado
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Crie seu primeiro roteiro com IA
                  </p>
                  <Button className="mt-4" onClick={() => setActiveTab("create")}>
                    Criar Roteiro
                  </Button>
                </Card>
              ) : (() => {
                const filtered = itineraries.filter((it) =>
                  itineraryMatchesSearch(it, debouncedListSearch),
                );
                if (filtered.length === 0) {
                  return (
                    <Card className="p-8 text-center">
                      <h3 className="font-display text-lg font-semibold">
                        Nenhum roteiro encontrado
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Tente buscar por outro nome de cliente, roteiro ou destino.
                      </p>
                      {listSearch && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-4"
                          onClick={() => setListSearch("")}
                        >
                          Limpar busca
                        </Button>
                      )}
                    </Card>
                  );
                }
                return (
                  <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
                    <div className="hidden md:grid grid-cols-[1fr_140px_180px] gap-6 px-5 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-muted/30 border-b border-border/60">
                      <span>Roteiro e Cliente</span>
                      <span>Status</span>
                      <span className="justify-self-end">Ações</span>
                    </div>
                    <div className="divide-y divide-border/50">
                      {filtered.map((itinerary) => (
                        <ItineraryListItem
                          key={itinerary.id}
                          itinerary={itinerary}
                          onTitleClick={() => loadItinerary(itinerary.id)}
                          actions={
                            <>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Visualizar"
                                    className="h-8 w-8"
                                    onClick={() => loadItinerary(itinerary.id)}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Visualizar</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Editar"
                                    className="h-8 w-8"
                                    onClick={() => loadItinerary(itinerary.id)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Editar</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Publicar / Link"
                                    className="h-8 w-8"
                                    onClick={() => openPublishReview(itinerary.id)}
                                  >
                                    <Link2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Publicar / Link</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Gerar PDF"
                                    className="h-8 w-8"
                                    onClick={() => handleGeneratePDF(itinerary.id)}
                                  >
                                    <FileText className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Gerar PDF</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Salvar como modelo"
                                    className="h-8 w-8"
                                    onClick={() =>
                                      setTemplateTargetItinerary(itinerary)
                                    }
                                  >
                                    <Star className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Salvar como modelo</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Excluir"
                                    className="h-8 w-8 text-muted-foreground hover:text-rose-600 hover:bg-rose-50"
                                    onClick={() => setDeleteTargetId(itinerary.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Excluir</TooltipContent>
                              </Tooltip>
                            </>
                          }
                        />
                      ))}
                    </div>
                  </div>
                );
              })()}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-6">
            <QuoteStepsGuide
              ariaLabel="Etapas de revisão e publicação do roteiro"
              steps={itineraryGuideSteps}
              actions={!isPublished ? (
                  <Button onClick={() => handleActionClick("link")} disabled={publishReviewOpen || isProcessingAction || updateItineraryStatus.isPending}>
                    <Link2 className="mr-2 h-4 w-4" />
                    Publicar
                  </Button>
              ) : undefined}
            />

            {isPublished && <PublicShareBar
              type="itinerary"
              publicUrl={itineraryPublicUrl}
              message={{
                clientFirstName: currentItinerary.clientName,
                destination: currentItinerary.destination,
                startDate: currentItinerary.startDate,
                endDate: currentItinerary.endDate,
                highlights: (currentItinerary.days || [])
                  .flatMap((day) => (day.activities || []).map((activity) => activity.title))
                  .filter(Boolean),
                agencyName: publicAgencyName || agentProfile?.agency_name,
              }}
              onGeneratePDF={() => handleActionClick("pdf")}
              pdfLabel="Gerar roteiro PDF"
              description="Preparamos uma mensagem com os principais dados deste roteiro e o link de acesso. Você pode copiá-la e enviá-la pelo WhatsApp, e-mail ou pelo canal que preferir."
              className="justify-start"
            />}

            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <QuoteStepCard
                  step={3}
                  hideStep
                  id="itinerary-settings"
                  title="Configurar roteiro"
                  hint="Dados iniciais, organização dos dias, valores e condições e assinatura."
                  accentClass="bg-violet-500"
                  icon={<Sparkles className="h-5 w-5 text-violet-500" />}
                  open={false}
                  direct
                  onToggle={() => setSettingsOpen(true)}
                />
              </div>
              {isPublished && (
                <Button variant="outline" className="shrink-0" onClick={() => setTemplateTargetItinerary(currentItinerary)}>
                  <Star className="mr-2 h-4 w-4" />
                  Salvar como modelo
                </Button>
              )}
            </div>

            <ItineraryEditor
                itineraryId={currentItinerary.id}
                days={currentItinerary.days}
                onUpdateActivity={handleUpdateActivity}
                onUpdateDayCity={handleUpdateDayCity}
                onDeleteActivity={handleDeleteActivity}
                onAddActivity={handleAddActivity}
                onMoveActivity={handleMoveActivity}
                onReorderActivities={handleReorderActivities}
                onReorderDays={async (orderedDayIds) => {
                  if (!currentItinerary) return;
                  await reorderDays.mutateAsync({
                    itineraryId: currentItinerary.id,
                    orderedDayIds,
                  });
                  await loadItinerary(currentItinerary.id);
                  toast.success("Ordem dos dias atualizada");
                }}
                itineraryStartDate={currentItinerary.startDate}
                itineraryEndDate={currentItinerary.endDate}
                showDayManagement={false}
                onAddDay={async (plan) => {
                  if (!currentItinerary) return;
                  await mutateItineraryDays.mutateAsync({
                    itineraryId: currentItinerary.id,
                    sequence: plan.sequence,
                    newStartDate: plan.newStartDate,
                    newEndDate: plan.newEndDate,
                  });
                  await loadItinerary(currentItinerary.id);
                  toast.success("Novo dia adicionado ao roteiro");
                }}
                onDeleteDay={async (plan, _mode, day) => {
                  if (!currentItinerary) return;
                  await mutateItineraryDays.mutateAsync({
                    itineraryId: currentItinerary.id,
                    sequence: plan.sequence,
                    newStartDate: plan.newStartDate,
                    newEndDate: plan.newEndDate,
                  });
                  await loadItinerary(currentItinerary.id);
                  toast.success(`Dia ${day.dayNumber} excluído`);
                }}
                onApproveAll={() => setApproveAllConfirmOpen(true)}
                isApprovingAll={isApprovingAll}
                aiContext={{
                  destination: currentItinerary.destination,
                  tripType: currentItinerary.tripType,
                  budgetLevel: currentItinerary.budgetLevel,
                  travelersCount: currentItinerary.travelersCount,
                  travelPace: lastFormData?.travelPace,
                  interests: lastFormData?.interests,
                  observations: lastFormData?.additionalPreferences?.serviceContext,
                }}
              />

            <ItinerarySettingsModal
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
              renderInitial={() => (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Configurações do Roteiro
                </CardTitle>
                <CardDescription>
                  Centralize aqui as informações principais que aparecem no topo do roteiro e no link público.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0 space-y-5">
                {/* Destino */}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Destino</div>
                  <div className="flex items-center gap-2">
                  {isEditingDestination ? (
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        value={editDestination}
                        onChange={(e) => setEditDestination(e.target.value)}
                        className="text-lg font-semibold"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            updateItineraryDetails.mutate(
                              { itineraryId: currentItinerary.id, updates: { destination: editDestination } },
                              {
                                onSuccess: () => {
                                  setCurrentItinerary({ ...currentItinerary, destination: editDestination });
                                  setIsEditingDestination(false);
                                  toast.success("Destino atualizado!");
                                },
                              }
                            );
                          }
                          if (e.key === "Escape") setIsEditingDestination(false);
                        }}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0"
                        onClick={() => {
                          updateItineraryDetails.mutate(
                            { itineraryId: currentItinerary.id, updates: { destination: editDestination } },
                            {
                              onSuccess: () => {
                                setCurrentItinerary({ ...currentItinerary, destination: editDestination });
                                setIsEditingDestination(false);
                                toast.success("Destino atualizado!");
                              },
                            }
                          );
                        }}
                      >
                        <Check className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0"
                        onClick={() => setIsEditingDestination(false)}
                      >
                        <X className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="text-lg font-semibold">{currentItinerary.destination}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0"
                        onClick={() => {
                          setEditDestination(currentItinerary.destination);
                          setIsEditingDestination(true);
                        }}
                      >
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </>
                  )}
                  </div>
                </div>

                {/* Viajantes + Datas + Duração */}
                <div className="grid sm:grid-cols-3 gap-3">
                  {/* Viajantes */}
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Viajantes</div>
                    <Popover open={travelersPopoverOpen} onOpenChange={(open) => {
                      setTravelersPopoverOpen(open);
                      if (open) {
                        setEditAdults(currentItinerary.adultsCount ?? currentItinerary.travelersCount);
                        setEditChildren(currentItinerary.childrenCount ?? 0);
                      }
                    }}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between rounded-xl">
                          <span className="inline-flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            {currentItinerary.adultsCount ?? currentItinerary.travelersCount} adulto(s) · {currentItinerary.childrenCount ?? 0} criança(s)
                          </span>
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-3" align="start">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1.5"><Label htmlFor="itinerary-adults" className="text-xs text-muted-foreground">Adultos</Label><Input id="itinerary-adults" type="number" min={1} max={99} value={editAdults} onChange={(e) => setEditAdults(Math.max(1, parseInt(e.target.value) || 1))} autoFocus /></div>
                          <div className="space-y-1.5"><Label htmlFor="itinerary-children" className="text-xs text-muted-foreground">Crianças</Label><Input id="itinerary-children" type="number" min={0} max={99} value={editChildren} onChange={(e) => setEditChildren(Math.max(0, parseInt(e.target.value) || 0))} /></div>
                        </div>
                        <div className="flex justify-end gap-2 mt-3">
                          <Button variant="ghost" size="sm" onClick={() => setTravelersPopoverOpen(false)} disabled={savingTravelers}>
                            Cancelar
                          </Button>
                          <Button
                            size="sm"
                            disabled={savingTravelers}
                            onClick={async () => {
                              setSavingTravelers(true);
                              try {
                                await updateItineraryDetails.mutateAsync({
                                  itineraryId: currentItinerary.id,
                                  updates: { travelers_count: editAdults + editChildren },
                                });
                                setCurrentItinerary({ ...currentItinerary, travelersCount: editAdults + editChildren, adultsCount: editAdults, childrenCount: editChildren });
                                setTravelersPopoverOpen(false);
                                toast.success("Viajantes atualizado!");
                              } catch {
                                toast.error("Não foi possível salvar.");
                              } finally {
                                setSavingTravelers(false);
                              }
                            }}
                          >
                            {savingTravelers ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Salvar"}
                          </Button>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Datas */}
                  <div className="sm:col-span-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Datas da viagem</div>
                    <ItineraryDatesEditor
                      start={currentItinerary.startDate}
                      end={currentItinerary.endDate}
                      days={currentItinerary.days || []}
                      saving={savingDates}
                      onApply={async ({ start, end, extraDaysStrategy }) => {
                        if (!start || !end || savingDates) return;
                        setSavingDates(true);
                        try {
                          await adjustItineraryDates.mutateAsync({ itineraryId: currentItinerary.id, startDate: parseLocalDate(start), endDate: parseLocalDate(end), extraDaysStrategy });
                          await loadItinerary(currentItinerary.id);
                          toast.success("Datas atualizadas!");
                        } catch (err: any) { toast.error(err?.message || "Não foi possível salvar."); }
                        finally { setSavingDates(false); }
                      }}
                    />
                  </div>
                </div>

                {/* Nomes dos viajantes */}
                <ItineraryPassengersCard
                  passengers={currentItinerary.passengers || []}
                  saving={savingPassengers}
                  onSave={async (passengers) => {
                    setSavingPassengers(true);
                    try {
                      await updateItineraryDetails.mutateAsync({
                        itineraryId: currentItinerary.id,
                        updates: { passengers },
                      });
                      setCurrentItinerary({ ...currentItinerary, passengers });
                      toast.success("Viajantes atualizados!");
                    } catch {
                      toast.error("Não foi possível salvar os nomes.");
                    } finally {
                      setSavingPassengers(false);
                    }
                  }}
                />

                {/* Frase de destaque */}
                {(() => {
                  const fallbackHeadline = `${currentItinerary.days?.length || 0} ${(currentItinerary.days?.length || 0) === 1 ? "dia" : "dias"} para viver ${currentItinerary.destination} de um jeito único`;
                  return (
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
                          <Quote className="h-3.5 w-3.5 text-primary" />
                          Frase de destaque do roteiro
                        </span>
                        {!isEditingHeadline && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditHeadline(currentItinerary.headline || "");
                              setIsEditingHeadline(true);
                            }}
                            title="Editar frase"
                          >
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                      {isEditingHeadline ? (
                        <div className="space-y-2">
                          <Textarea
                            value={editHeadline}
                            onChange={(e) => setEditHeadline(e.target.value)}
                            rows={2}
                            autoFocus
                            placeholder={fallbackHeadline}
                            className="resize-none text-sm"
                            onKeyDown={(e) => {
                              if (e.key === "Escape") setIsEditingHeadline(false);
                            }}
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              disabled={savingHeadline}
                              onClick={async () => {
                                setSavingHeadline(true);
                                try {
                                  const value = editHeadline.trim() || null;
                                  await updateItineraryDetails.mutateAsync({
                                    itineraryId: currentItinerary.id,
                                    updates: { headline: value },
                                  });
                                  setCurrentItinerary({ ...currentItinerary, headline: value });
                                  setIsEditingHeadline(false);
                                  toast.success("Frase atualizada!");
                                } catch {
                                  toast.error("Não foi possível salvar.");
                                } finally {
                                  setSavingHeadline(false);
                                }
                              }}
                            >
                              {savingHeadline ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                              Salvar
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setIsEditingHeadline(false)} disabled={savingHeadline}>
                              Cancelar
                            </Button>
                            {!editHeadline.trim() && (
                              <span className="ml-auto text-[11px] text-muted-foreground italic">
                                Em branco usa a sugestão automática
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className={`text-sm leading-relaxed ${currentItinerary.headline ? "text-foreground/85" : "text-muted-foreground italic"}`}>
                          {currentItinerary.headline || `Sugestão automática: "${fallbackHeadline}"`}
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Apresentação do destino + Capa */}
                <div className="flex flex-col md:flex-row gap-4 pt-2 border-t border-border/60">
                  {/* Cover thumbnail */}
                  <div className="md:w-48 shrink-0">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border bg-muted">
                      {currentItinerary.coverImageUrl || currentItinerary.destinationIntroImages?.[0] ? (
                        <img
                          src={currentItinerary.coverImageUrl || currentItinerary.destinationIntroImages?.[0]}
                          alt="Capa do destino"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground gap-1">
                          <ImageIcon className="h-6 w-6" />
                          <span className="text-[10px] uppercase tracking-wider">Sem capa</span>
                        </div>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full mt-2"
                      onClick={() => setEditPhotosOpen(true)}
                    >
                      <ImageIcon className="h-3.5 w-3.5 mr-1.5" />
                      Capa e fotos
                    </Button>
                  </div>

                  {/* Intro text */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        Apresentação do destino
                      </span>
                      {!isEditingIntro && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditIntroText(currentItinerary.destinationIntroText || "");
                            setIsEditingIntro(true);
                          }}
                          title="Editar descrição"
                        >
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      )}
                      <div className="ml-auto">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex">
                              <Switch
                                id="show-intro-inline"
                                checked={currentItinerary.showDestinationIntro !== false}
                                onCheckedChange={async (checked) => {
                                  const prev = currentItinerary;
                                  setCurrentItinerary({ ...prev, showDestinationIntro: checked });
                                  try {
                                    await updateItineraryDetails.mutateAsync({
                                      itineraryId: prev.id,
                                      updates: { show_destination_intro: checked },
                                    });
                                  } catch (err) {
                                    setCurrentItinerary(prev);
                                    toast.error("Não foi possível atualizar a visibilidade.");
                                  }
                                }}
                              />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <p className="max-w-[220px]">Mostra o texto e a galeria de fotos no topo do roteiro público.</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    {isEditingIntro ? (
                      <div className="space-y-2">
                        <Textarea
                          value={editIntroText}
                          onChange={(e) => setEditIntroText(e.target.value)}
                          rows={6}
                          autoFocus
                          placeholder="Apresentação do destino..."
                          className="resize-none text-sm"
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setIsEditingIntro(false);
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            disabled={savingIntro}
                            onClick={async () => {
                              setSavingIntro(true);
                              try {
                                const value = editIntroText.trim() || null;
                                await updateItineraryDetails.mutateAsync({
                                  itineraryId: currentItinerary.id,
                                  updates: { destination_intro_text: value },
                                });
                                setCurrentItinerary({
                                  ...currentItinerary,
                                  destinationIntroText: value || undefined,
                                });
                                setIsEditingIntro(false);
                                toast.success("Descrição atualizada!");
                              } catch {
                                toast.error("Não foi possível salvar.");
                              } finally {
                                setSavingIntro(false);
                              }
                            }}
                          >
                            {savingIntro ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                            Salvar
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setIsEditingIntro(false)} disabled={savingIntro}>
                            Cancelar
                          </Button>
                          <span className="ml-auto text-xs text-muted-foreground">{editIntroText.length} caracteres</span>
                        </div>
                      </div>
                    ) : currentItinerary.destinationIntroText ? (
                      <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line line-clamp-6">
                        {currentItinerary.destinationIntroText}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">
                        Nenhum texto gerado ainda. Clique no lápis para criar a apresentação do destino.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

              )}
              renderDays={() => (
                <ItineraryDaysOrganizer
                  days={currentItinerary.days || []}
                  startDate={currentItinerary.startDate}
                  endDate={currentItinerary.endDate}
                  onReorder={async (orderedDayIds) => {
                    await reorderDays.mutateAsync({ itineraryId: currentItinerary.id, orderedDayIds });
                    await loadItinerary(currentItinerary.id);
                    toast.success("Ordem dos dias atualizada");
                  }}
                  onAdd={async (plan) => {
                    await mutateItineraryDays.mutateAsync({ itineraryId: currentItinerary.id, sequence: plan.sequence, newStartDate: plan.newStartDate, newEndDate: plan.newEndDate });
                    await loadItinerary(currentItinerary.id);
                    toast.success("Novo dia adicionado ao roteiro");
                  }}
                  onDelete={async (plan, _mode, day) => {
                    await mutateItineraryDays.mutateAsync({ itineraryId: currentItinerary.id, sequence: plan.sequence, newStartDate: plan.newStartDate, newEndDate: plan.newEndDate });
                    await loadItinerary(currentItinerary.id);
                    toast.success(`Dia ${day.dayNumber} excluído`);
                  }}
                />
              )}
              renderPricing={() => (
                <PricingSectionCard
                  enabled={currentItinerary.showPricingSection === true}
                  content={currentItinerary.pricingContent || ""}
                  onToggle={async (checked) => {
                    const prev = currentItinerary;
                    setCurrentItinerary({ ...prev, showPricingSection: checked });
                    try { await updateItineraryDetails.mutateAsync({ itineraryId: prev.id, updates: { show_pricing_section: checked } }); }
                    catch { setCurrentItinerary(prev); toast.error("Não foi possível atualizar a seção comercial."); }
                  }}
                  onSave={async (html) => {
                    await updateItineraryDetails.mutateAsync({ itineraryId: currentItinerary.id, updates: { pricing_content: html || null } });
                    setCurrentItinerary({ ...currentItinerary, pricingContent: html || null });
                  }}
                />
              )}
              renderAdvanced={() => (
                <DocumentSignatureCard table="itineraries" docId={currentItinerary.id} initialSnapshot={(currentItinerary as any).signature_snapshot ?? (currentItinerary as any).signatureSnapshot ?? null} onSaved={() => loadItinerary(currentItinerary.id)} unwrapped inlineSelector hideUseDefaultAction />
              )}
            />
          </div>
        )}

      </div>

      {currentItinerary && publishReviewOpen && (
        <PublishReviewDialog
          open={publishReviewOpen}
          onOpenChange={setPublishReviewOpen}
          itinerary={currentItinerary}
          onConfirm={handleConfirmPublish}
        />
      )}

      {currentItinerary && editTextOpen && (
        <PublishReviewDialog
          open={editTextOpen}
          onOpenChange={setEditTextOpen}
          itinerary={currentItinerary}
          mode="edit"
          section="text"
          onConfirm={async (data) => {
            await updateItineraryDetails.mutateAsync({
              itineraryId: currentItinerary.id,
              updates: { destination_intro_text: data.introText },
            });
            setCurrentItinerary({
              ...currentItinerary,
              destinationIntroText: data.introText || undefined,
            });
            toast.success("Descrição atualizada!");
          }}
        />
      )}

      {currentItinerary && editPhotosOpen && (
        <PublishReviewDialog
          open={editPhotosOpen}
          onOpenChange={setEditPhotosOpen}
          itinerary={currentItinerary}
          mode="edit"
          section="photos"
          onConfirm={async (data) => {
            await updateItineraryDetails.mutateAsync({
              itineraryId: currentItinerary.id,
              updates: {
                destination_intro_images: data.images,
                cover_image_url: data.coverUrl,
              },
            });
            setCurrentItinerary({
              ...currentItinerary,
              destinationIntroImages: data.images,
              coverImageUrl: data.coverUrl || undefined,
            });
            toast.success("Fotos atualizadas!");
          }}
        />
      )}

      <AIGeneratingOverlay visible={isGenerating} />

      <AlertDialog open={approvalPromptOpen} onOpenChange={(o) => { if (!o && !isProcessingAction) { setApprovalPromptOpen(false); setPendingAction(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Aprovar todas as atividades?</AlertDialogTitle>
            <AlertDialogDescription>
              Para {pendingAction === "pdf" ? "gerar o PDF" : "gerar o link público"} é necessário aprovar todas as atividades do roteiro. Deseja aprovar agora?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessingAction}>Não</AlertDialogCancel>
            <AlertDialogAction
              disabled={isProcessingAction}
              onClick={(e) => { e.preventDefault(); handleConfirmApprovalAndProceed(); }}
            >
              {isProcessingAction ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Aprovando...</>
              ) : (
                "Sim, aprovar e continuar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={approveAllConfirmOpen} onOpenChange={setApproveAllConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza que deseja aprovar todas as atividades deste roteiro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação marcará todas as atividades pendentes como aprovadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={isApprovingAll}
              onClick={(e) => {
                e.preventDefault();
                void handleApproveAll().then(() => setApproveAllConfirmOpen(false));
              }}
            >
              {isApprovingAll ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Aprovando...</> : "Confirmar aprovação"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(currentItinerary || templateTargetItinerary) && (
        <SaveAsTemplateDialog
          open={!!templateTargetItinerary}
          onOpenChange={(open) => !open && setTemplateTargetItinerary(null)}
          itinerary={templateTargetItinerary || currentItinerary!}
        />
      )}

      <ImportSourceDialog
        open={importSourceOpen}
        onOpenChange={setImportSourceOpen}
        onPickFile={() => setImportWizardOpen(true)}
        onPickQuote={() => setImportQuoteOpen(true)}
      />

      <ImportItineraryWizard
        open={importWizardOpen}
        onOpenChange={setImportWizardOpen}
      />

      <ImportQuoteItineraryDialog
        open={importQuoteOpen}
        onOpenChange={setImportQuoteOpen}
      />

      <AlertDialog
        open={!!deleteTargetId}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir roteiro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O roteiro será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTargetId) handleDelete(deleteTargetId);
                setDeleteTargetId(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
