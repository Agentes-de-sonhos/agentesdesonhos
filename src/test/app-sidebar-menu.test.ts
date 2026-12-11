import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { hideOtherToolsForAccount } from "@/lib/sidebarVisibility";
import {
  APP_AGENDA_ITEM,
  APP_CREATE_GROUP,
  APP_MANAGEMENT_ITEMS,
  APP_MORE_GROUP,
  APP_OTHER_ITEMS,
  APP_PROJECTS_GROUP,
  APP_SIDEBAR_SECTION_ORDER,
} from "@/lib/appSidebarMenu";

const desktop = readFileSync("src/components/layout/AppSidebar.tsx", "utf8");
const mobile = readFileSync("src/components/layout/MobileDrawerMenu.tsx", "utf8");
const whiteLabel = readFileSync("src/components/whitelabel/admin/AgencyAdminSidebarView.tsx", "utf8");

describe("menu lateral Agentes de Sonhos", () => {
  it('exibe "Criar novo" com exatamente Orçamento, Roteiro e Carteira digital', () => {
    expect(APP_CREATE_GROUP.title).toBe("Criar novo");
    expect(APP_CREATE_GROUP.items.map((item) => item.title)).toEqual([
      "Orçamento",
      "Roteiro",
      "Carteira digital",
    ]);
    expect(APP_CREATE_GROUP.items.some((item) => item.key === "bloco_notas")).toBe(false);
  });

  it("mantém a hierarquia e a ordem fixa solicitadas", () => {
    expect(APP_SIDEBAR_SECTION_ORDER).toEqual(["MEU TRABALHO", "MINHA GESTÃO", "OUTRAS FERRAMENTAS"]);
    expect(APP_CREATE_GROUP.title).toBe("Criar novo");
    expect(APP_PROJECTS_GROUP.items.map((item) => item.title)).toEqual([
      "Orçamentos",
      "Roteiros",
      "Carteiras digitais",
    ]);
    expect(APP_AGENDA_ITEM.title).toBe("Agenda");
    expect(APP_MANAGEMENT_ITEMS.map((item) => item.title)).toEqual([
      "Clientes",
      "Oportunidades",
      "Operações",
      "Central de Solicitações",
      "Financeiro",
    ]);
    expect(APP_OTHER_ITEMS).toEqual([]);
  });

  it('reúne Notícias, Academy, Mapa e as demais ferramentas dentro de "Mais…"', () => {
    expect(APP_MORE_GROUP.title).toBe("Mais…");
    expect(APP_MORE_GROUP.items.map((item) => item.title)).toEqual([
      "Notícias do Trade",
      "EducaTravel Academy",
      "Mapa do Turismo",
      "Raio-X do Hotel",
      "Benefícios e Descontos",
      "Páginas de Vendas",
      "Formulário Conversacional",
      "Cartão Virtual & Links (Bio)",
      "Vitrine de Ofertas",
      "Legendas, Stories e WhatsApp",
      "Personalizador de Lâminas",
      "Central de Requisitos",
    ]);
  });

  it("hides the optional tools only for the specified signed-in account, in both menus", () => {
    const owner = "ccda2a18-9383-4aa8-b9fb-84381482b572";
    expect(hideOtherToolsForAccount(owner, false)).toBe(true);
    expect(hideOtherToolsForAccount(owner, true)).toBe(false);
    expect(hideOtherToolsForAccount("another-account", false)).toBe(false);
    expect(hideOtherToolsForAccount(undefined, false)).toBe(false);
    for (const source of [desktop, mobile]) {
      expect(source).toContain("const hideOthersSection = hideOtherToolsForAccount(user?.id, isTeamMember) ||");
      expect(source).toMatch(/!hideOthersSection && [\s\S]*?OUTRAS FERRAMENTAS[\s\S]*?renderGroup\(moreGroup\)/);
    }
  });

  it("preserva rotas, abas de projetos e metadados de permissão/plano", () => {
    expect(APP_PROJECTS_GROUP.items.map((item) => item.url)).toEqual([
      "/meus-projetos?tab=orcamentos",
      "/meus-projetos?tab=roteiros",
      "/meus-projetos?tab=carteiras",
    ]);
    expect(APP_MANAGEMENT_ITEMS.find((item) => item.title === "Clientes")?.requiredPermission).toBe("clients.view");
    expect(APP_MANAGEMENT_ITEMS.find((item) => item.title === "Financeiro")?.requiredFeature).toBe("financial");
    expect(APP_MORE_GROUP.items.find((item) => item.title === "Central de Requisitos")?.requiredFeature).toBe("travel_requirements");
  });

  it("usa a mesma fonte no desktop e mobile e mantém grupos acessíveis", () => {
    for (const source of [desktop, mobile]) {
      expect(source).toContain("APP_CREATE_GROUP");
      expect(source).toContain("APP_PROJECTS_GROUP");
      expect(source).toContain("APP_MORE_GROUP");
      expect(source).toContain("aria-expanded");
      expect(source).toContain("aria-controls");
      expect(source).toContain("aria-current");
      expect(source).toContain("isPermitted");
      expect(source).toMatch(/isLocked|locked/);
    }
  });

  it("mantém hover automático e protege o dropdown da conta no desktop", () => {
    expect(desktop).toContain("onMouseEnter={handleSidebarMouseEnter}");
    expect(desktop).toContain("onMouseLeave={handleSidebarMouseLeave}");
    expect(desktop).toContain("onFocusCapture={expandNow}");
    expect(desktop).toContain("onBlurCapture");
    expect(desktop).toContain("if (!accountOpen && !flyoutOpenRef.current)");
    expect(desktop).toContain("handleAccountOpenChange");
  });

  it("mostra somente Criar novo, Meus projetos e Agenda na área principal recolhida", () => {
    const collapsedArea = desktop.slice(
      desktop.indexOf('<div className={cn("flex-1 space-y-0.5'),
      desktop.indexOf('<div className="shrink-0 border-t'),
    );

    expect(collapsedArea.indexOf("renderGroup(createGroup)")).toBeLessThan(collapsedArea.indexOf("renderGroup(projectsGroup)"));
    expect(collapsedArea.indexOf("renderGroup(projectsGroup)")).toBeLessThan(collapsedArea.indexOf("renderItem(APP_AGENDA_ITEM)"));
    expect(collapsedArea).toContain("{!collapsed && (");
    expect(collapsedArea).toContain("data-sidebar-expanded-navigation");
    expect(collapsedArea.indexOf("{!collapsed && (")).toBeLessThan(collapsedArea.indexOf("managementItems.map"));
    expect(collapsedArea.indexOf("managementItems.map")).toBeLessThan(collapsedArea.indexOf("otherItems.map"));
    expect(collapsedArea.indexOf("otherItems.map")).toBeLessThan(collapsedArea.indexOf("renderGroup(moreGroup)"));
  });

  it("remove do DOM e da tabulação os itens inferiores enquanto recolhido", () => {
    expect(desktop).toContain("{!collapsed && (");
    expect(desktop).not.toContain('aria-hidden={collapsed}');
    expect(desktop).not.toContain('tabIndex={collapsed ? -1');
  });

  it("mantém rodapé e mobile fora da condição visual do desktop", () => {
    const expandedOnlyEnd = desktop.indexOf("data-sidebar-expanded-navigation");
    const account = desktop.indexOf("<AppSidebarAccount");
    expect(expandedOnlyEnd).toBeGreaterThan(-1);
    expect(account).toBeGreaterThan(expandedOnlyEnd);
    expect(mobile).not.toContain("data-sidebar-expanded-navigation");
    expect(mobile).toContain('management.length > 0 && section("MINHA GESTÃO")');
    expect(mobile).toContain('{section("OUTRAS FERRAMENTAS")}{others.map');
  });

  it("remove perfil, suporte e comunidade do corpo sem remover as rotas da conta", () => {
    expect(desktop).not.toContain("comunidadeItem");
    expect(mobile).not.toContain("comunidadeItem");
    const account = readFileSync("src/components/layout/AppSidebarAccount.tsx", "utf8");
    expect(account).toContain('{ label: "Minhas Configurações", to: "/perfil"');
    expect(account).toContain('{ label: "Minha conta", to: "/minha-conta"');
    expect(account).toContain('{ label: "Suporte", to: "/suporte"');
    expect(account.indexOf("Minhas Configurações")).toBeLessThan(account.indexOf("Minha conta"));
    expect(account.indexOf("Minha conta")).toBeLessThan(account.indexOf("Suporte"));
    expect(account).toContain("DropdownMenuSeparator");
    expect(account).toContain("onSelect={onSignOut}");
  });

  it("preserva o cabeçalho original e navegação em abas internas", () => {
    expect(desktop).toContain("Agentes de Sonhos");
    expect(desktop).toContain("gradient-primary");
    expect(mobile).toContain("useOpenInternalWindow");
    expect(desktop).toContain("data-workspace-title");
  });

  it("não altera a implementação do menu Site Lab/white-label", () => {
    expect(whiteLabel).toContain("data-agency-admin-sidebar");
    expect(whiteLabel).toContain("createMenuOpen");
    expect(whiteLabel).toContain("projectsOpen");
    expect(whiteLabel).toContain("userMenuOpen");
    expect(whiteLabel).not.toContain("APP_MORE_GROUP");
  });
});