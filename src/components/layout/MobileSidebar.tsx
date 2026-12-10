import React, { useState, useCallback, useMemo, Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Map,
  Newspaper,
  User,
  Cloud,
  LogOut,
  Shield,
  Megaphone,
  Plane,
  Users,
  GraduationCap,
  Lock,
  Calculator,
  ClipboardList,
  Heart,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  MessageCircleQuestion,
  Store,
  CreditCard,
  Wallet,
  StickyNote,
  Images,
  Home,
  BookOpen,
  Compass,
  CalendarDays,
  BookMarked,
  Tag,
  ShoppingCart,
  PlusCircle,
  FileText,
  Route,
  Paintbrush,
  UserPlus,
  Headset,
  DollarSign,
  ArrowDownCircle,
  ShoppingBag,
  ArrowUpCircle,
  LayoutDashboard,
  Building2,
  FolderOpen,
  Receipt,
  MonitorPlay,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGamificationLite } from "@/hooks/useGamificationLite";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useFinancialTransition } from "@/hooks/useFinancialTransition";
import { useUserRole } from "@/hooks/useUserRole";
import { useSubscription } from "@/hooks/useSubscription";
import { isSectionHiddenForUser, isItemHiddenForUser } from "@/lib/sidebarVisibility";
import { Feature } from "@/types/subscription";
import { UpgradeDialog } from "@/components/subscription/UpgradeDialog";
import { useFullMenuOrder } from "@/hooks/useFullMenuOrder";
import { ComingSoonDialog } from "@/components/subscription/ComingSoonDialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface MenuItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredFeature?: Feature;
  isPremium?: boolean;
  isHighlighted?: boolean;
  key?: string;
}

interface MenuSection {
  title: string;
  key?: string;
  icon: React.ComponentType<{ className?: string }>;
  items: MenuItem[];
  hoverColor: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  headerBg: string;
  headerHoverBg: string;
}

// ── Sections identical to desktop (AppSidebar.tsx) ──

const conhecimentoSection: MenuSection = {
  title: "Conhecimento",
  key: "section_conhecimento",
  icon: BookOpen,
  hoverColor: "hover:bg-blue-600 hover:text-white",
  headerBg: "bg-blue-600 text-white",
  headerHoverBg: "hover:bg-blue-700",
  bgColor: "bg-blue-50",
  textColor: "text-blue-700",
  borderColor: "border-blue-600",
  items: [
    { key: "educa_academy", title: "EducaTravel Academy", url: "/educa-academy", icon: GraduationCap },
    { key: "cursos_mentorias", title: "Cursos e Mentorias", url: "/cursos", icon: MonitorPlay },
    { key: "noticias", title: "Notícias do Trade", url: "/noticias", icon: Newspaper, requiredFeature: "news" },
  ],
};

const meusProjetosItem: MenuItem = { key: "meus_projetos", title: "Meus Projetos", url: "/meus-projetos", icon: FolderOpen };
const comunidadeItem: MenuItem = { key: "comunidade", title: "Comunidade", url: "/comunidade", icon: Heart };

const guiasSection: MenuSection = {
  title: "Guias e Referências",
  key: "section_guias",
  icon: BookMarked,
  hoverColor: "hover:bg-emerald-600 hover:text-white",
  headerBg: "bg-emerald-600 text-white",
  headerHoverBg: "hover:bg-emerald-700",
  bgColor: "bg-emerald-50",
  textColor: "text-emerald-700",
  borderColor: "border-emerald-600",
  items: [
    { key: "mapa_turismo", title: "Mapa do Turismo", url: "/mapa-turismo", icon: Map, requiredFeature: "tourism_map" },
    { key: "beneficios", title: "Benefícios e Descontos", url: "/beneficios", icon: Tag, requiredFeature: "community" },
    { key: "requisitos_viagem", title: "Central de Requisitos", url: "/requisitos-viagem", icon: Shield, requiredFeature: "travel_requirements", isPremium: true },
    { key: "hotel_raio_x", title: "Raio-X do Hotel", url: "/hotel-raio-x", icon: Building2, requiredFeature: "hotel_raio_x" },
    { key: "travel_advisor", title: "Travel Advisor", url: "/dream-advisor", icon: Compass },
  ],
};

const recursosVendasSection: MenuSection = {
  title: "Recursos de Vendas",
  key: "section_recursos_vendas",
  icon: ShoppingCart,
  hoverColor: "hover:bg-orange-600 hover:text-white",
  headerBg: "bg-orange-600 text-white",
  headerHoverBg: "hover:bg-orange-700",
  bgColor: "bg-orange-50",
  textColor: "text-orange-700",
  borderColor: "border-orange-600",
  items: [
    { key: "bloqueios_aereos", title: "Bloqueios Aéreos", url: "/bloqueios-aereos", icon: Plane },
    { key: "materiais", title: "Materiais de Divulgação", url: "/materiais", icon: Megaphone, requiredFeature: "materials" },
  ],
};

const criarSection: MenuSection = {
  title: "Criar",
  key: "section_criar",
  icon: PlusCircle,
  hoverColor: "hover:bg-violet-600 hover:text-white",
  headerBg: "bg-violet-600 text-white",
  headerHoverBg: "hover:bg-violet-700",
  bgColor: "bg-violet-50",
  textColor: "text-violet-700",
  borderColor: "border-violet-600",
  items: [
    { key: "carteira_digital", title: "Carteira Digital", url: "/ferramentas-ia/trip-wallet", icon: Wallet, requiredFeature: "trip_wallet" },
    { key: "orcamento", title: "Orçamento", url: "/ferramentas-ia/gerar-orcamento", icon: Calculator, requiredFeature: "quote_generator" },
    { key: "roteiros", title: "Roteiros", url: "/ferramentas-ia/criar-roteiro", icon: Route, requiredFeature: "itinerary" },
    { key: "bloco_notas", title: "Bloco de Notas", url: "/bloco-notas", icon: StickyNote },
    { key: "biblioteca_imagens", title: "Biblioteca de imagens", url: "/biblioteca-imagens", icon: Images },
  ],
};

const clientesSection: MenuSection = {
  title: "GESTÃO DE CLIENTES",
  key: "section_clientes",
  icon: Users,
  hoverColor: "hover:bg-cyan-600 hover:text-white",
  headerBg: "bg-cyan-600 text-white",
  headerHoverBg: "hover:bg-cyan-700",
  bgColor: "bg-cyan-50",
  textColor: "text-cyan-700",
  borderColor: "border-cyan-600",
  items: [
    { key: "dashboard_clientes", title: "Dashboard", url: "/gestao-clientes/dashboard", icon: LayoutDashboard, requiredFeature: "crm_basic" },
    { key: "gestao_clientes", title: "Clientes", url: "/gestao-clientes/clientes", icon: Users, requiredFeature: "crm_basic" },
    { key: "oportunidades", title: "Oportunidades", url: "/gestao-clientes/funil", icon: ShoppingCart, requiredFeature: "crm_basic" },
    { key: "operacoes", title: "Operações", url: "/gestao-clientes/operacoes", icon: CalendarDays, requiredFeature: "crm_basic" },
    { key: "meta_vendas", title: "Meta de Vendas", url: "/gestao-clientes/metas", icon: Calculator, requiredFeature: "financial" },
  ],
};

// Central de Reservas: entra depois da Gestão de Clientes e antes do
// Financeiro, com a mesma lista compartilhada do painel da agência.
const reservasSection: MenuSection = {
  title: "CENTRAL DE SOLICITAÇÕES",
  key: "section_reservas",
  icon: ClipboardList,
  hoverColor: "hover:bg-indigo-600 hover:text-white",
  headerBg: "bg-indigo-600 text-white",
  headerHoverBg: "hover:bg-indigo-700",
  bgColor: "bg-indigo-50",
  textColor: "text-indigo-700",
  borderColor: "border-indigo-600",
  items: [
    {
      key: "central_reservas",
      title: "Central de Solicitações",
      url: "/reservas",
      icon: ClipboardList,
      requiredFeature: "crm_basic",
    },
  ],
};

const financeiroSection: MenuSection = {
  title: "GESTÃO FINANCEIRA",
  key: "section_financeiro",
  icon: DollarSign,
  hoverColor: "hover:bg-emerald-600 hover:text-white",
  headerBg: "bg-emerald-600 text-white",
  headerHoverBg: "hover:bg-emerald-700",
  bgColor: "bg-emerald-50",
  textColor: "text-emerald-700",
  borderColor: "border-emerald-600",
  items: [
    { key: "dashboard_fin", title: "Visão Geral", url: "/financeiro?tab=dashboard", icon: LayoutDashboard, requiredFeature: "financial" },
    { key: "vendas_fin", title: "Vendas", url: "/financeiro?tab=vendas", icon: ShoppingBag, requiredFeature: "financial" },
    { key: "entradas", title: "Entradas", url: "/financeiro?tab=entradas", icon: ArrowUpCircle, requiredFeature: "financial" },
    { key: "despesas", title: "Despesas", url: "/financeiro?tab=despesas", icon: ArrowDownCircle, requiredFeature: "financial" },
    { key: "comissoes", title: "Comissões", url: "/financeiro?tab=comissoes", icon: Receipt, requiredFeature: "financial" },
  ],
};

const marketingSection: MenuSection = {
  title: "Ferramentas de Marketing",
  key: "section_marketing",
  icon: Megaphone,
  hoverColor: "hover:bg-pink-600 hover:text-white",
  headerBg: "bg-pink-600 text-white",
  headerHoverBg: "hover:bg-pink-700",
  bgColor: "bg-pink-50",
  textColor: "text-pink-700",
  borderColor: "border-pink-600",
  items: [
    { key: "cartao_visitas", title: "Cartão Virtual & Links (Bio)", url: "/meu-cartao", icon: CreditCard },
    { key: "vitrine_ofertas", title: "Vitrine de Ofertas", url: "/minha-vitrine", icon: Store },
    { key: "personalizador_laminas", title: "Personalizador de Lâminas", url: "/personalizador-laminas", icon: Paintbrush },
    { key: "captacao_leads", title: "Captação de Leads", url: "/meus-leads", icon: UserPlus },
    { key: "conteudo", title: "Legendas, Stories e WhatsApp", url: "/ferramentas-ia/criar-conteudo", icon: FileText, requiredFeature: "content_creator" },
  ],
};



const dashboardItem: MenuItem = { key: "inicio", title: "Início", url: "/dashboard", icon: Home };
const minhaAgendaItem: MenuItem = { key: "agenda", title: "Minha Agenda", url: "/agenda", icon: CalendarDays };
const meuPerfilItem: MenuItem = { key: "meu_perfil", title: "Minhas Configurações", url: "/perfil", icon: User };
const minhaContaMenuItem: MenuItem = { title: "Minha Conta", url: "/minha-conta", icon: User };
const suporteMenuItem: MenuItem = { title: "Suporte", url: "/suporte", icon: Headset };
const adminMenuItem: MenuItem = { title: "Administração", url: "/admin", icon: Shield };

export function MobileSidebar() {
  const [expanded, setExpanded] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState<Feature | null>(null);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean | undefined>>({});
  const [userInteracted, setUserInteracted] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const transition = useFinancialTransition();
  const { isAdmin } = useUserRole();
  const { hasFeature, plan, isPromotor } = useSubscription();
  const { trackSectionVisit } = useGamificationLite();

  const isEducaPass = !isPromotor && plan === "educa_pass";
  const isCartaoDigital = !isPromotor && plan === "cartao_digital";
  const isStartPlan = !isPromotor && plan === "start";

  // Same order as desktop
  const allSections: MenuSection[] = useMemo(
    () => [conhecimentoSection, guiasSection, recursosVendasSection, criarSection, clientesSection, reservasSection,
      { ...financeiroSection, items: financeiroSection.items.filter(i => i.key !== 'comissoes' || transition.legacy) }, marketingSection],
    [transition.legacy]
  );

  const standaloneItems: MenuItem[] = useMemo(
    () => [],
    []
  );

  const { orderMap } = useFullMenuOrder();

  type MenuEntry =
    | { type: "section"; section: MenuSection; orderIdx: number }
    | { type: "item"; item: MenuItem; orderIdx: number };

  const orderedEntries: MenuEntry[] = useMemo(() => {
    const mainOrder = orderMap["main"] || {};
    const entries: MenuEntry[] = [];

    for (const section of allSections) {
      if (isSectionHiddenForUser(section.key, isAdmin, plan)) continue;
      const filteredItems = section.items.filter(
        (it) => !isItemHiddenForUser(it.key, isAdmin, plan)
      );
      if (filteredItems.length === 0) continue;
      const sortedItems = filteredItems.sort((a, b) => {
        const sectionKey = section.key?.replace("section_", "") || "";
        const sectionOrder = orderMap[sectionKey] || {};
        return (sectionOrder[a.key || ""] ?? 999) - (sectionOrder[b.key || ""] ?? 999);
      });
      entries.push({
        type: "section",
        section: { ...section, items: sortedItems },
        orderIdx: mainOrder[section.key || ""] ?? 999,
      });
    }

    for (const item of standaloneItems) {
      entries.push({
        type: "item",
        item,
        orderIdx: mainOrder[item.key || ""] ?? 999,
      });
    }

    return entries.sort((a, b) => a.orderIdx - b.orderIdx);
  }, [allSections, standaloneItems, orderMap, isAdmin, plan]);

  const cartaoDigitalAllowedUrls = ["/meu-cartao", "/perfil", "/dashboard", "/mentorias"];

  const toggleSection = (title: string) => {
    setUserInteracted(true);
    setOpenSections((prev) => {
      const isCurrentlyOpen = prev[title];
      const allClosed: Record<string, boolean | undefined> = {};
      if (!isCurrentlyOpen) {
        allClosed[title] = true;
      }
      return allClosed;
    });
  };

  const isItemActive = (itemUrl: string) => {
    const [pathname, search] = itemUrl.split("?");
    if (search) {
      return location.pathname === pathname && location.search === `?${search}`;
    }
    return location.pathname === itemUrl || location.pathname.startsWith(itemUrl);
  };

  const isSectionActive = (section: MenuSection) =>
    section.items.some((i) => isItemActive(i.url));

  const handleMenuClick = useCallback(
    (item: MenuItem, e: React.MouseEvent) => {
      if (isEducaPass && item.url !== "/educa-academy") {
        e.preventDefault();
        setShowComingSoon(true);
        return;
      }
      if (isCartaoDigital && !cartaoDigitalAllowedUrls.includes(item.url)) {
        e.preventDefault();
        setShowComingSoon(true);
        return;
      }
      if (item.requiredFeature && !hasFeature(item.requiredFeature)) {
        e.preventDefault();
        setUpgradeFeature(item.requiredFeature);
        return;
      }
      trackSectionVisit(item.url);
      setExpanded(false);
      navigate(item.url);
    },
    [hasFeature, trackSectionVisit, isEducaPass, isCartaoDigital, navigate]
  );

  const renderMenuItem = (item: MenuItem, sectionBgColor?: string, sectionTextColor?: string, sectionBorderColor?: string) => {
    const isActive =
      isItemActive(item.url) ||
      (item.url === "/dashboard" && location.pathname === "/");
    const isLockedByPlan = item.requiredFeature && !hasFeature(item.requiredFeature);
    const isLockedByEducaPass = isEducaPass && item.url !== "/educa-academy";
    const isLockedByCartaoDigital = isCartaoDigital && !cartaoDigitalAllowedUrls.includes(item.url);
    const isLocked = isLockedByPlan || isLockedByEducaPass || isLockedByCartaoDigital;

    const iconElement = (
      <div className="relative flex-shrink-0">
        <item.icon
          className={cn(
            "h-5 w-5 transition-colors",
            isActive && !isLocked && !sectionBgColor ? "text-foreground" : "",
            isLocked ? "text-muted-foreground" : ""
          )}
        />
        {isLocked && (
          <Lock className="h-2.5 w-2.5 absolute -top-1 -right-1 text-warning" />
        )}
      </div>
    );

    if (!expanded) {
      return (
        <Tooltip key={item.url}>
          <TooltipTrigger asChild>
            <button
              onClick={(e) => handleMenuClick(item, e)}
              className={cn(
                "w-10 h-10 flex items-center justify-center rounded-lg transition-all duration-200",
                isActive && !isLocked
                  ? "bg-muted text-foreground shadow-sm"
                  : isLocked
                    ? "opacity-50"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
              )}
            >
              {iconElement}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            <p className="text-sm font-medium">{item.title}</p>
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <button
        key={item.url}
        onClick={(e) => handleMenuClick(item, e)}
        className={cn(
          "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 text-left",
          isActive && !isLocked && sectionBgColor
            ? cn(sectionBgColor, sectionTextColor, "border-l-[3px]", sectionBorderColor, "font-semibold")
            : isActive && !isLocked
              ? "bg-muted text-foreground font-semibold shadow-sm"
              : isLocked
                ? "opacity-60"
                : sectionBgColor
                  ? cn(sectionBgColor, sectionTextColor, "hover:scale-[1.02] hover:font-semibold")
                  : "text-sidebar-foreground hover:bg-sidebar-accent",
        )}
      >
        {iconElement}
        <span className={cn("truncate flex-1", isLocked && "text-muted-foreground")}>
          {item.title}
        </span>
        {item.isHighlighted && !isActive && !isLocked && (
          <span className="h-2 w-2 rounded-full bg-primary flex-shrink-0 animate-pulse" />
        )}
      </button>
    );
  };

  const renderSection = (section: MenuSection) => {
    const isActive = isSectionActive(section);
    const hasExplicitState = section.title in openSections;
    const isOpen = hasExplicitState ? !!openSections[section.title] : (!userInteracted && isActive);
    const Icon = section.icon;

    if (!expanded) {
      return (
        <nav key={section.title} className="flex flex-col items-center gap-1 px-2">
          {section.items.map((item) => renderMenuItem(item))}
        </nav>
      );
    }

    return (
      <div key={section.title} className="px-3">
        <button
          onClick={() => toggleSection(section.title)}
          className={cn(
            "w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
            isOpen
              ? cn(section.headerBg, section.headerHoverBg)
              : cn("text-sidebar-foreground", section.hoverColor)
          )}
        >
          <Icon className="h-4 w-4" />
          <span className="text-[11px] font-bold uppercase tracking-wider flex-1 text-left whitespace-nowrap">
            {section.title}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200",
              isOpen ? "rotate-180 text-white/70" : "text-muted-foreground/50"
            )}
          />
        </button>
        {isOpen && (
          <nav className="flex flex-col gap-0.5 mt-0.5 animate-fade-in">
            {section.items.map((item) => renderMenuItem(item, section.bgColor, section.textColor, section.borderColor))}
          </nav>
        )}
      </div>
    );
  };

  const handleSignOut = () => {
    setExpanded(false);
    signOut();
  };

  return (
    <TooltipProvider delayDuration={100}>
      {expanded && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
          onClick={() => setExpanded(false)}
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-screen border-r border-sidebar-border bg-sidebar flex flex-col lg:hidden transition-all duration-300 ease-out",
          expanded ? "w-[280px] shadow-2xl" : "w-14"
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "flex items-center border-b border-sidebar-border flex-shrink-0 transition-all duration-300",
            expanded ? "h-16 px-4 justify-between" : "h-14 justify-center"
          )}
        >
          {expanded ? (
            <>
              <Link to={isStartPlan ? "/dashboard-start" : "/dashboard"} data-workspace-title="Inicial" onClick={() => setExpanded(false)} className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary">
                  <Cloud className="h-5 w-5 text-primary-foreground" />
                </div>
                <h1 className="font-display text-lg font-semibold text-sidebar-foreground animate-fade-in">
                  Agentes de Sonhos
                </h1>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-sidebar-foreground"
                onClick={() => setExpanded(false)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 text-muted-foreground hover:text-sidebar-foreground"
              onClick={() => setExpanded(true)}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          )}
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto py-3 space-y-1">
          {/* Início */}
          <nav
            className={cn(
              "flex flex-col",
              expanded ? "gap-0.5 px-3" : "items-center gap-1 px-2"
            )}
          >
            {renderMenuItem(meusProjetosItem)}
            {renderMenuItem(minhaAgendaItem)}
            {renderMenuItem(meuPerfilItem)}
          </nav>

          <div className={cn("py-2", expanded ? "px-3" : "px-2")}>
            <Separator className="bg-sidebar-border" />
          </div>

          {/* Dynamic menu entries ordered by DB */}
          {orderedEntries.map((entry) => {
            if (entry.type === "section") {
              return <Fragment key={entry.section.key || entry.section.title}>{renderSection(entry.section)}</Fragment>;
            }
            return (
              <nav key={entry.item.key || entry.item.url} className={cn("flex flex-col", expanded ? "gap-0.5 px-3" : "items-center gap-1 px-2")}>
                {renderMenuItem(entry.item)}
              </nav>
            );
          })}
        </div>

        {/* Bottom Section - Conta */}
        <div
          className={cn(
            "flex-shrink-0 border-t border-sidebar-border space-y-1",
            expanded ? "p-3" : "p-2 flex flex-col items-center"
          )}
        >
          {expanded && (
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70 px-3 pb-1">
              Conta
            </p>
          )}

          {isAdmin && renderMenuItem(adminMenuItem)}
          {renderMenuItem(suporteMenuItem)}
          {renderMenuItem(minhaContaMenuItem)}

          {/* Logout */}
          {expanded ? (
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={handleSignOut}
            >
              <LogOut className="h-5 w-5 flex-shrink-0" />
              <span>Sair</span>
            </Button>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>Sair</p>
              </TooltipContent>
            </Tooltip>
          )}

          {expanded ? (
            <div className="text-center pt-2 space-y-0.5">
              <Link to="/atualizacoes" className="text-[10px] text-muted-foreground/50 hover:text-primary transition-colors">
                v1.0 Beta
              </Link>
              <p className="text-[10px] text-muted-foreground/60">Desenvolvido por</p>
              <p className="text-[11px] font-medium text-muted-foreground/80">Nobre Digital</p>
            </div>
          ) : (
            <Link to="/atualizacoes" className="block text-center pt-2">
              <p className="text-[8px] text-muted-foreground/50 hover:text-primary transition-colors">v1.0</p>
            </Link>
          )}
        </div>
      </aside>

      <UpgradeDialog
        open={upgradeFeature !== null}
        onOpenChange={(open) => !open && setUpgradeFeature(null)}
        requiredFeature={upgradeFeature || undefined}
      />
      <ComingSoonDialog
        open={showComingSoon}
        onOpenChange={setShowComingSoon}
      />
    </TooltipProvider>
  );
}
