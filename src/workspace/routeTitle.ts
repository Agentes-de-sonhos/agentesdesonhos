import { toTabTitleCase } from "@/lib/tabTitle";

/**
 * Canonical internal-route → tab title map. Longest prefix wins, so nested
 * routes (ex.: `/mapa-turismo/operadora/123`) inherit the module title.
 * Titles still pass through the central Title Case normalizer.
 */
const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Inicial",
  "/dashboard-start": "Inicial",
  "/dashboard-fornecedor": "Inicial",
  "/admin": "Administração",
  "/agenda": "Minha Agenda",
  "/agenda-trade": "Agenda do Trade",
  "/proximas-viagens": "Próximas Viagens",
  "/comunidade": "Comunidade",
  "/comunidade/minha-rede": "Minha Rede",
  "/educa-academy": "EducaTravel Academy",
  "/cursos": "Cursos e Mentorias",
  // Título canônico do módulo no menu do produto (não confundir com o widget
  // "Radar do Turismo" do dashboard, que segue com o seu próprio nome).
  "/noticias": "Notícias do Trade",
  "/mapa-turismo": "Mapa do Turismo",
  "/beneficios": "Benefícios e Descontos",
  "/requisitos-viagem": "Central de Requisitos",
  "/hotel-raio-x": "Raio-X do Hotel",
  "/dream-advisor": "Travel Advisor",
  "/bloqueios-aereos": "Bloqueios Aéreos",
  "/materiais": "Materiais de Divulgação",
  "/meus-projetos": "Meus Projetos",
  "/meus-leads": "Formulário Conversacional",
  "/meus-leads/landings": "Páginas de Vendas",
  "/meu-cartao": "Cartão de Visitas",
  "/minha-vitrine": "Vitrine de Ofertas",
  "/personalizador-laminas": "Personalizador de Lâminas",
  "/bloco-notas": "Bloco de Notas",
  "/biblioteca-imagens": "Biblioteca de imagens",
  "/gestao-clientes": "Gestão de Clientes",
  "/gestao-clientes/clientes": "Clientes",
  "/gestao-clientes/funil": "Oportunidades",
  "/gestao-clientes/operacoes": "Operações",
  "/financeiro": "Gestão Financeira",
  "/crm": "CRM",
  "/operacoes": "Operações",
  "/oportunidades": "Oportunidades",
  "/reservas": "Central de Solicitações",
  "/ferramentas-ia": "Ferramentas de IA",
  "/ferramentas-ia/criar-orcamento-ia": "Criar orçamento com IA",
  "/gestao/criar/orcamento-ia": "Criar orçamento com IA",
  "/ferramentas-ia/criar-carteira-ia": "Criar carteira com IA",
  "/ferramentas-ia/cadastrar-cliente-ia": "Cadastrar cliente com IA",
  "/gestao/criar/cliente-ia": "Cadastrar cliente com IA",
  "/ferramentas-ia/criar-roteiro-ia": "Criar roteiro com IA",
  "/gestao/criar/roteiro-ia": "Criar roteiro com IA",
  "/gestao/criar/carteira-ia": "Criar carteira com IA",
  "/ferramentas-ia/trip-wallet": "Carteira Digital",
  "/ferramentas-ia/gerar-orcamento": "Orçamento",
  "/ferramentas-ia/criar-roteiro": "Roteiros",
  "/ferramentas-ia/criar-conteudo": "Legendas, Stories e WhatsApp",
  "/perfil": "Minhas Configurações",
  "/minha-conta": "Minha Conta",
  "/suporte": "Suporte",
  "/gamificacao": "Gamificação",
  "/calculadora": "Calculadora",
  // Painel white label (/gestao) — mesmos títulos curtos do menu da agência.
  "/gestao": "Inicial",
  "/gestao/comunidade": "Comunidade",
  "/gestao/meus-projetos": "Meus Projetos",
  "/gestao/agenda": "Minha Agenda",
  "/gestao/crm/funil": "Oportunidades",
  "/gestao/crm/operacoes": "Operações",
  "/gestao/crm/clientes": "Clientes",
  "/gestao/reservas": "Central de Solicitações",
  "/gestao/site/resorts": "Resorts no Brasil",
  "/gestao/site/piloto-voo-hotel": "Piloto de voo + hotel",
  "/gestao/financeiro": "Gestão Financeira",
  "/gestao/criar/orcamento": "Novo Orçamento",
  "/gestao/criar/carteira": "Carteira Digital",
  "/gestao/criar/roteiro": "Roteiros",
  "/gestao/criar/modelos-roteiros": "Modelos de Roteiros",
  "/gestao/perfil": "Minhas Configurações",
  "/gestao/assinaturas-comerciais": "Assinaturas Comerciais",
  "/gestao/configuracoes/carteira": "Configurações da Carteira",
  "/assinaturas-comerciais": "Assinaturas Comerciais",
  "/configuracoes/carteira": "Configurações da Carteira",
  "/gestao/minha-conta": "Minha Conta",
  "/gestao/suporte": "Suporte",
  "/perguntas-respostas": "Perguntas e Respostas",
};

function humanize(pathname: string): string {
  const last = pathname.split("/").filter(Boolean).pop();
  if (!last) return "Nova Aba";
  return last.replace(/[-_]/g, " ");
}

/** Resolves the internal tab title for a pathname (query/hash excluded). */
export function titleForPath(pathname: string): string {
  const clean = (pathname || "/").split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  let best = "";
  for (const route of Object.keys(ROUTE_TITLES)) {
    if ((clean === route || clean.startsWith(`${route}/`)) && route.length > best.length) {
      best = route;
    }
  }
  const raw = best ? ROUTE_TITLES[best] : humanize(clean);
  return toTabTitleCase(raw);
}
/**
 * `true` quando o caminho corresponde EXATAMENTE a uma rota canônica de módulo
 * do gerenciador de abas. Usado pela fixação de abas para aceitar apenas
 * identificadores de rota estáveis (nunca detalhes/edições com id temporário).
 */
export function hasCanonicalRouteTitle(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  return Object.prototype.hasOwnProperty.call(ROUTE_TITLES, clean);
}
