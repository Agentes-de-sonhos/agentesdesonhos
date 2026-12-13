import React, { lazy, Suspense } from "react";
const FeedbackPopup = lazy(() => import("@/components/feedback/FeedbackPopup").then(m => ({ default: m.FeedbackPopup })));
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useGamification } from "@/hooks/useGamification";
import { Loader2, User, LogOut, Users } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardContainer } from "@/components/dashboard/DashboardContainer";
import { TrialCountdownBadge } from "@/components/subscription/TrialCountdownBadge";
import { usePermissions } from "@/hooks/usePermissions";

// Lazy load heavy dashboard cards to reduce initial bundle
const UpcomingAgendaEventsCard = lazy(() => import("@/components/dashboard/UpcomingAgendaEventsCard").then(m => ({ default: m.UpcomingAgendaEventsCard })));
const CommunitySocialFeed = lazy(() => import("@/components/dashboard/CommunitySocialFeed").then(m => ({ default: m.CommunitySocialFeed })));
const CuratedNewsFeed = lazy(() => import("@/components/dashboard/CuratedNewsFeed").then(m => ({ default: m.CuratedNewsFeed })));
const TripRemindersCard = lazy(() => import("@/components/dashboard/TripRemindersCard").then(m => ({ default: m.TripRemindersCard })));
import { ExchangeRateCard } from "@/components/dashboard/ExchangeRateCard";
import { NotificationsDropdown } from "@/components/dashboard/NotificationsDropdown";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { DashboardQuickActions } from "@/components/dashboard/DashboardQuickActions";
import { useOpenInternalWindow } from "@/workspace/useOpenInternalWindow";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function Dashboard() {
  const navigate = useNavigate();
  const openInternalWindow = useOpenInternalWindow();
  const { signOut, user } = useAuth();
  const { can } = usePermissions();

  // Register daily login for gamification
  const { registerDailyLogin } = useGamification();
  React.useEffect(() => {
    registerDailyLogin();
  }, [registerDailyLogin]);

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  // Fetch user profile for first name
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("name")
        .eq("user_id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const firstName = profile?.name?.split(" ")[0] || "Agente";

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  };

  return (
    <DashboardLayout flushHorizontal>
      <DashboardContainer className="space-y-4 sm:space-y-6 animate-fade-in">
        <div
          className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3 px-2 sm:px-4 lg:px-0"
          data-dashboard-mobile-header
        >
          <div className="min-w-0">
            <h1 className="min-w-0 truncate whitespace-nowrap font-display text-base font-bold text-foreground min-[360px]:text-xl lg:text-xl xl:text-3xl">
              {getGreeting()}, {firstName}!
            </h1>
            <TrialCountdownBadge variant="greeting" />
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3" data-dashboard-action-bar>
            <DashboardQuickActions />
            <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />
            <ExchangeRateCard />
            <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />
            <div className="flex flex-nowrap items-center gap-2" role="group" aria-label="Conta">
              <NotificationsDropdown />
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 rounded-xl bg-muted text-foreground hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      aria-label="Minhas Configurações"
                      onClick={() => openInternalWindow("/perfil", "Minhas Configurações")}
                    >
                      <User className="h-5 w-5" strokeWidth={1.75} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Minhas Configurações</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 rounded-xl bg-muted text-foreground hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      aria-label="Sair"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-5 w-5" strokeWidth={1.75} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Sair</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>

        <Suspense fallback={<div className="flex items-center justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}>
          <section className="grid w-full items-stretch gap-4 px-2 sm:gap-6 sm:px-4 lg:grid-cols-2 lg:px-0" data-dashboard-section="agenda-trips">
            {can("agenda.view") && (
              <div className="flex h-full min-h-0 min-w-0 flex-col [&>*]:h-full [&>*]:min-h-0"><UpcomingAgendaEventsCard /></div>
            )}
            {(can("trips.view") || can("agenda.view")) && (
              <div className="flex h-full min-h-0 min-w-0 flex-col [&>*]:h-full [&>*]:min-h-0"><TripRemindersCard /></div>
            )}
          </section>
          <section className="grid w-full items-start gap-4 px-2 sm:gap-6 sm:px-4 md:px-0" data-dashboard-section="news-community">
            <div className="min-w-0" data-dashboard-section="news">
              <CuratedNewsFeed />
            </div>
            {can("community.public.view") && (
              <div className="min-w-0" data-dashboard-section="community">
                <CommunitySocialFeed />
              </div>
            )}
          </section>
        </Suspense>
      </DashboardContainer>
    </DashboardLayout>
  );
}