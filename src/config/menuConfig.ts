// Shared menu structure configuration for admin panel and sidebar ordering

export interface MenuItemConfig {
  key: string;
  label: string;
  isSection?: boolean;
  sectionKey?: string; // for sections, maps to menu_order.section
}

export const MAIN_MENU_ITEMS: MenuItemConfig[] = [
  { key: "inicio", label: "Início" },
  // Ordem das seções após a divisória do menu principal
  { key: "section_criar", label: "Criar", isSection: true, sectionKey: "criar" },
  { key: "section_conhecimento", label: "Conhecimento", isSection: true, sectionKey: "conhecimento" },
  { key: "section_clientes", label: "Clientes", isSection: true, sectionKey: "clientes" },
  { key: "section_reservas", label: "Central de Solicitações" },
  { key: "section_financeiro", label: "Financeiro", isSection: true, sectionKey: "financeiro" },
  { key: "section_marketing", label: "Ferramentas de Marketing", isSection: true, sectionKey: "marketing" },
  { key: "section_guias", label: "Guias e Referências", isSection: true, sectionKey: "guias" },
  { key: "section_recursos_vendas", label: "Recursos de Vendas", isSection: true, sectionKey: "recursos_vendas" },
];

export const SECTION_ITEMS: Record<string, MenuItemConfig[]> = {
  conhecimento: [
    { key: "educa_academy", label: "EducaTravel Academy" },
    { key: "cursos_mentorias", label: "Cursos e Mentorias" },
    { key: "noticias", label: "Notícias do Trade" },
  ],
  guias: [
    { key: "mapa_turismo", label: "Mapa do Turismo" },
    { key: "beneficios", label: "Benefícios e Descontos" },
    { key: "requisitos_viagem", label: "Central de Requisitos" },
    { key: "hotel_raio_x", label: "Raio-X do Hotel" },
    { key: "travel_advisor", label: "Travel Advisor" },
  ],
  recursos_vendas: [
    { key: "bloqueios_aereos", label: "Bloqueios Aéreos" },
    { key: "materiais", label: "Materiais de Divulgação" },
  ],
  criar: [
    { key: "carteira_digital", label: "Carteira Digital" },
    { key: "orcamento", label: "Orçamento" },
    { key: "roteiros", label: "Roteiros" },
    { key: "bloco_notas", label: "Bloco de Notas" },
    { key: "biblioteca_imagens", label: "Biblioteca de imagens" },
  ],
  clientes: [
    { key: "dashboard_fin", label: "Dashboard" },
    { key: "gestao_clientes", label: "Gestão de Clientes" },
    { key: "oportunidades", label: "Oportunidades" },
    { key: "operacoes", label: "Operações" },
    { key: "meta_vendas", label: "Meta de Vendas" },
  ],
  financeiro: [
    { key: "vendas_fin", label: "Vendas" },
    { key: "entradas", label: "Entradas" },
    { key: "despesas", label: "Despesas" },
    { key: "faturas", label: "Faturas" },
    { key: "comissoes", label: "Comissões" },
    { key: "vendedores", label: "Vendedores" },
    { key: "dashboard_fin", label: "Dashboard" },
  ],
  marketing: [
    { key: "paginas_vendas", label: "Páginas de vendas personalizadas" },
    { key: "captacao_leads", label: "Formulário conversacional" },
    { key: "cartao_visitas", label: "Cartão de visitas" },
    { key: "outras_marketing", label: "Outras" },
    { key: "vitrine_ofertas", label: "Vitrine de ofertas" },
    { key: "conteudo", label: "Legendas, Stories e WhatsApp" },
    { key: "personalizador_laminas", label: "Personalizador de lâminas" },
  ],
};
