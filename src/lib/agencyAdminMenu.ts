/**
 * Fonte ÚNICA do menu do painel administrativo White Label.
 *
 * O menu lateral real (`AgencyAdminSidebar`) e o laboratório (`Site Lab`)
 * consomem exatamente estas listas, na mesma ordem, com os mesmos rótulos,
 * ícones e permissões. Assim, qualquer melhoria futura no núcleo compartilhado
 * aparece automaticamente nos dois lugares — a única variação permitida é
 * identidade (nome, logotipo e paleta).
 */
import {
  CalendarDays,
  FileText,
  FolderOpen,
  Globe,
  Headphones,
  KanbanSquare,
  Map,
  Ticket,
  UserCog,
  UserRound,
  UsersRound,
  MessagesSquare,
  Newspaper,
  Wallet,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

export interface MenuItemDef {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Caminhos (além de `to`) que marcam o item como ativo. */
  match?: (pathname: string, search: string) => boolean;
  /** Permissão exigida; ausente = sempre visível. */
  permission?: string;
}

function tabMatcher(tab: string) {
  return (pathname: string, search: string) =>
    (pathname === "/gestao/meus-projetos" || pathname === "/meus-projetos") &&
    new URLSearchParams(search).get("tab") === tab;
}

/** Raiz do grupo "Meus projetos" (usada pelo item recolhido). */
export const PROJECTS_ROOT = "/gestao/meus-projetos";

/** Item fixo do grupo "Meu trabalho". */
export const AGENDA_ITEM: MenuItemDef = {
  label: "Agenda",
  to: "/gestao/agenda",
  icon: CalendarDays,
  match: (p) => p === "/gestao/agenda" || p === "/agenda",
};

export const COMMUNITY_ITEM: MenuItemDef = {
  label: "Comunidade",
  to: "/gestao/comunidade",
  icon: MessagesSquare,
  match: (p) => p === "/gestao/comunidade" || p.startsWith("/comunidade"),
};

export const PROJECTS_ITEMS: MenuItemDef[] = [
  {
    label: "Orçamentos",
    to: "/gestao/meus-projetos?tab=orcamentos",
    icon: FileText,
    match: (p, s) =>
      (p === "/gestao/meus-projetos" || p === "/meus-projetos") &&
      (new URLSearchParams(s).get("tab") ?? "orcamentos") === "orcamentos",
  },
  { label: "Roteiros", to: "/gestao/meus-projetos?tab=roteiros", icon: Map, match: tabMatcher("roteiros") },
  {
    label: "Carteiras digitais",
    to: "/gestao/meus-projetos?tab=carteiras",
    icon: WalletCards,
    match: tabMatcher("carteiras"),
  },
];

export const CREATE_ITEMS: MenuItemDef[] = [
  { label: "Orçamento", to: "/gestao/criar/orcamento", icon: FileText },
  { label: "Roteiro", to: "/gestao/criar/roteiro", icon: Map },
  { label: "Carteira Digital", to: "/gestao/criar/carteira", icon: WalletCards },
  {
    label: "Cliente",
    to: "/gestao/crm/clientes?new=1",
    icon: UsersRound,
    permission: "clients.create",
  },
  {
    label: "Oportunidade",
    to: "/gestao/crm/funil?new=1",
    icon: KanbanSquare,
    permission: "opportunities.create",
  },
  {
    label: "Operação",
    to: "/gestao/crm/operacoes?new=1",
    icon: FolderOpen,
    permission: "operations.create",
  },
];

export const MANAGEMENT_ITEMS: MenuItemDef[] = [
  {
    label: "Clientes",
    to: "/gestao/crm/clientes",
    icon: UsersRound,
    match: (p) => p.includes("/clientes"),
    permission: "clients.view",
  },
  {
    label: "Oportunidades",
    to: "/gestao/crm/funil",
    icon: KanbanSquare,
    match: (p) => p.includes("/funil"),
    permission: "opportunities.view",
  },
  {
    label: "Operações",
    to: "/gestao/crm/operacoes",
    icon: FolderOpen,
    match: (p) => p.includes("/operacoes"),
    permission: "operations.view",
  },
  {
    label: "Central de Solicitações",
    to: "/gestao/reservas",
    icon: Ticket,
    match: (p) => p.startsWith("/gestao/reservas"),
  },
  {
    label: "Financeiro",
    to: "/gestao/financeiro",
    icon: Wallet,
    match: (p) => p === "/gestao/financeiro" || p === "/financeiro",
    permission: "financial.access",
  },
];

/** Grupo "Site": só para o dono do site (curadoria é owner-only). */
export const SITE_ITEMS: MenuItemDef[] = [
  {
    label: "Resorts no Brasil",
    to: "/gestao/site/resorts",
    icon: Globe,
    match: (p) => p === "/gestao/site/resorts" || p === "/site/resorts",
  },
];

/** Item "Blog": exige o recurso `site_blog` da agência + permissão do módulo. */
export const SITE_BLOG_ITEM: MenuItemDef = {
  label: "Blog",
  to: "/gestao/site/blog",
  icon: Newspaper,
  match: (p) => p.startsWith("/gestao/site/blog") || p.startsWith("/site/blog"),
  permission: "site.blog.manage",
};

export const USER_ITEMS: MenuItemDef[] = [
  { label: "Minhas Configurações", to: "/gestao/perfil", icon: UserRound },
  { label: "Minha conta", to: "/gestao/minha-conta", icon: UserCog },
  { label: "Suporte", to: "/gestao/suporte", icon: Headphones },
];

/** Aplica as permissões do contexto atual preservando a ordem declarada. */
export function filterMenuByPermission(
  items: MenuItemDef[],
  can: (permission: string) => boolean,
): MenuItemDef[] {
  return items.filter((item) => !item.permission || can(item.permission));
}
