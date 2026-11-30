import { useMemo, useState } from "react";
import { FilePlus2, FolderPlus, Luggage, Plus, UserPlus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { QuickAddClientDialog } from "@/components/crm/QuickAddClientDialog";
import {
  QuickCreateItineraryDialog,
  QuickCreateQuoteDialog,
  QuickCreateWalletDialog,
} from "@/components/whitelabel/admin/quickstart/QuickCreateDialogs";
import { UpgradeDialog } from "@/components/subscription/UpgradeDialog";
import { usePermissions } from "@/hooks/usePermissions";
import { useSubscription } from "@/hooks/useSubscription";
import { useOpenInternalWindow } from "@/workspace/useOpenInternalWindow";
import type { Feature } from "@/types/subscription";

interface DashboardAction {
  key: "client" | "quote" | "itinerary" | "wallet";
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  permission: string;
  badge?: boolean;
  feature?: Feature;
}

export const AGENTES_DASHBOARD_ACTIONS: DashboardAction[] = [
  { key: "client", label: "Criar cliente", shortLabel: "Cliente", icon: UserPlus, permission: "clients.create", feature: "crm_basic" },
  { key: "quote", label: "Criar orçamento", shortLabel: "Orçamento", icon: FilePlus2, permission: "quotes.create", feature: "quote_generator" },
  { key: "itinerary", label: "Criar roteiro", shortLabel: "Roteiro", icon: Luggage, badge: true, permission: "itineraries.create", feature: "itinerary" },
  { key: "wallet", label: "Criar carteira digital", shortLabel: "Carteira", icon: FolderPlus, permission: "wallet.create", feature: "trip_wallet" },
];

export function DashboardQuickActions() {
  const { can } = usePermissions();
  const { hasFeature } = useSubscription();
  const openInternalWindow = useOpenInternalWindow();
  const [activeDialog, setActiveDialog] = useState<DashboardAction["key"] | null>(null);
  const [upgradeFeature, setUpgradeFeature] = useState<Feature | null>(null);

  const actions = useMemo(
    () => AGENTES_DASHBOARD_ACTIONS.filter((action) => can(action.permission)),
    [can],
  );

  const activate = (action: DashboardAction) => {
    if (action.feature && !hasFeature(action.feature)) {
      setUpgradeFeature(action.feature);
      return;
    }
    setActiveDialog(action.key);
  };

  return (
    <>
      <TooltipProvider delayDuration={200}>
        <div
          className="flex flex-nowrap items-center gap-2"
          role="group"
          aria-label="Atalhos de criação"
          data-dashboard-quick-actions
        >
          {actions.map((action) => (
            <Tooltip key={action.key}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={action.label}
                  onClick={() => activate(action)}
                  className="relative h-10 w-10 shrink-0 rounded-xl bg-primary/10 text-[hsl(215_60%_22%)] hover:bg-primary/20 hover:text-[hsl(215_60%_22%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <action.icon className="h-5 w-5" strokeWidth={1.75} />
                  {action.badge && (
                    <Plus aria-hidden="true" className="absolute right-1 top-1 h-2.5 w-2.5" strokeWidth={2.5} />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{action.label}</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>

      <QuickAddClientDialog
        open={activeDialog === "client"}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        onCreated={(client) => openInternalWindow(`/gestao-clientes/clientes?client=${client.id}`, "Clientes")}
      />
      <QuickCreateQuoteDialog
        open={activeDialog === "quote"}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        onCreated={(id) => openInternalWindow(`/ferramentas-ia/gerar-orcamento/${id}`, "Orçamento")}
      />
      <QuickCreateItineraryDialog
        open={activeDialog === "itinerary"}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        onCreated={(id) => openInternalWindow(`/ferramentas-ia/criar-roteiro/${id}`, "Roteiro")}
      />
      <QuickCreateWalletDialog
        open={activeDialog === "wallet"}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        onCreated={(id) => openInternalWindow(`/ferramentas-ia/trip-wallet/${id}`, "Carteira digital")}
      />
      <UpgradeDialog
        open={upgradeFeature !== null}
        onOpenChange={(open) => !open && setUpgradeFeature(null)}
        requiredFeature={upgradeFeature || undefined}
      />
    </>
  );
}