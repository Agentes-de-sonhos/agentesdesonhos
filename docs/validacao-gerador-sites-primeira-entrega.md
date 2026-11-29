# Gerador de sites — primeira entrega

## Disponível
- `/admin/gerar-sites`, protegido pelo `AdminRoute` existente; atalho “Gerar sites” no painel administrativo.
- Oito etapas, identidade e canais, menu, três banners, seis destaques, seções reordenáveis e fundos, cores por seção, FAQ, consultores, um a cinco roteiros com dias/inclusões/galeria, rodapé e revisão.
- Rascunhos validados e salvos somente no navegador, separados por ID do administrador; edição não sincroniza cadastro nem conteúdo público.
- Prévia em iframe autenticado, sem workspace/tenant/billing; renderizador e páginas compartilhadas. Um host sintético exato recebe perfil transitório somente na rota e no host de prévia. Backend de dados, funções, envios e links externos bloqueados; autenticação preservada.
- Blog vazio e avaliações sem integração exibem preparação; nenhum depoimento é inventado. Sem informação Cadastur autorizada não há selo; sem certificado não há documento.

## Verificado
- Conta administrativa indicada no briefing possui cargo admin; sessão de Fernando é agente e não recebe novas permissões.
- Sessão administrativa real: preencher as oito etapas, chegar a cinco roteiros (botão adicional desabilitado), salvar e recarregar, reabrir e conferir título alterado na prévia.
- Prévia desktop e 390px; editor 390px sem rolagem horizontal, nenhum erro de execução nos testes de navegação.
- Navegação interna ao visto; chamada de função Google bloqueada antes da rede, zero requisições de dados/funções após abertura e navegação. Nenhuma chamada Google faturável.
- 29 testes: gerador (11), modelo completo (6), SEO Curti (2), SEO agências (10). Compilação automática OK.

## Limites explícitos
- Não há importação/edição persistente de agências reais, histórico de versões, senha de compartilhamento, publicação ou conexão de domínio. Exigem aprovação da próxima fase conforme plano.
- Arquivos locais até 1 MB cada, com limite total do armazenamento do navegador; falha de armazenamento não informa sucesso. Acervo nesta entrega usa imagens compartilhadas, não upload no armazenamento real.
- Favicon usa o logo quando não há ícone dedicado; não transforma automaticamente a imagem em outro formato.
- Horários/fuso são editoriais; lógica comercial fora do horário e recebimento no CRM não estão ativos na prévia.
- Roteiros locais reutilizam a timeline compartilhada e exibem valores sob consulta; a integração completa com o catálogo oficial e cotações aguarda fase persistente.
- Detalhes de navios e rotas fora das páginas conectadas exibem preparação; nenhuma disponibilidade ou preço é criado.
- Sitemap dinâmico por domínio continua dependente da hospedagem; robots e sitemaps existentes não foram alterados.
- Fotos CDN de produtos podem não ser entregues no sandbox. Imagens locais dos banners renderizaram; todo o catálogo audiovisual não foi conferido individualmente.
- Nada publicado e nenhum registro de agência, domínio, permissão ou integração alterado.