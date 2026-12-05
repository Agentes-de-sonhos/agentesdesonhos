# Elas Viajam 2027

## Entrega
- Cinco páginas pelo mesmo `CircuitTourView` do Leste Europeu Premium; registro separado da lista global, acesso somente perfis O Mundo em Cores e Bagagem na Mão. Sem mudanças de home/menu/sitemap, banco ou publicação.
- Prévia: `/preview/roteiros/elas-viajam/tailandia-2027`; navegação local entre os cinco programas, sem tenant/auth providers e com hostname sintético, pedido desativado inclusive após preenchimento.
- Nas duas agências: `/circuitos/tailandia-2027`, `/circuitos/mendoza-vendimia-2027`, `/circuitos/egito-nilo-2027`, `/circuitos/tunisia-2027`, `/circuitos/singapura-bali-2027`.
- Textos literais do JSON recebido, 12/6/15/11 dias respectivamente; Singapura/Bali sem dias inventados, com programação por quatro regiões. Nenhuma noite por cidade inferida.
- Seis WebP enviados foram extraídos sem modificação adicional, guardados no CDN e creditados com links de fonte/licença e transformação registrada pelo material. Quatro programas com uma imagem; Singapura/Bali com duas. Não foram buscadas fotos adicionais.
- Mapas usam todos os pontos e segmentos do GeoJSON recebido, sobre Natural Earth; coordenadas aproximadas, ligações explicitamente esquemáticas. Marcadores próximos deslocam somente o rótulo numérico com linha-guia, mantendo a coordenada geográfica.
- Preços e condições vencidas não importados; valores sob consulta.

## Verificação
- 29 testes: cinco programas/datas, 44 descrições literais, segregação de quatro hosts aprovados e quatro rejeitados, exclusão da lista global, preços sob consulta, seis fotos com atribuição, segmentos preservados e nenhuma pernoite inferida; regressões Leste Europeu e Itália em Trem.
- Navegador: cinco páginas em 1280px e 390px; capas e todas as imagens carregadas, crédito visível, ampliação dos mapas e formulário preenchido com botão bloqueado. Sem erros de execução, overflow ou chamadas a funções/dados na prévia.
- Compilação automática confirmada `build OK`; nenhuma publicação ou implantação de função.
- CRM real não exercitado para não criar pedidos; reutiliza o solicitador existente e isolamento do domínio da agência.

## Antes de publicar
- Confirmar autorização comercial dos textos com a operadora; especialmente a lâmina Singapura/Bali marcada para profissionais do turismo.
- Singapura/Bali: dia a dia e nomes dos hotéis ausentes; não importados parcelamento/preço da condição vencida em 30/11/2026.
- Tailândia/Tunísia: divergências de duração e horários permanecem no material original. Egito: hotel de Aswan e valor de gorjeta pedem confirmação. Anotações internas somente em `docs/elas-viajam-2027-revisao.json`, fora da renderização pública.