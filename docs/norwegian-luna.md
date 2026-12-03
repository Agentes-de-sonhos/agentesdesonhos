# Norwegian Luna (NCL) — conteúdo internacional opt-in

- Rota pública `/cruzeiros/ncl/norwegian-luna` exclusiva de O Mundo em Cores, no menu Especialidades → Norwegian Cruise Line → Navio Luna. Fora de `CRUISE_SHIPS`, da temporada brasileira e dos outros sites.
- Prévia Lovable: `/preview/navios/ncl/norwegian-luna` (somente hosts técnicos; tenant sintético `.preview.local`, sem envio).
- Dados: `src/lib/cruiseShips/norwegianLuna.ts`. Fontes oficiais consultadas em 02/12/2026.
- Roteiros: 9 itinerários com ordem de dias conferida na ficha oficial (vacation-builder). 0 saídas datadas: o catálogo não expõe datas sem interação. Sem preços/disponibilidade.
- Pendências: datas por saída; 10 dias Miami → Nova York (LUNA10MIAWILORJSJUPOPNYC) não importado porque a ficha exibiu só 8 dias; duração das Bermudas segue cada ficha (4, 5 e 7 noites), sem reconciliar comunicados; classificação incluso/taxa/reserva de Planterie, Sukhothai e Cagney's; medidas e capacidade por cabine.
- Fotos públicas reutilizáveis: 0 aplicadas; as 16 candidatas em `docs/norwegian-luna-media-candidates.json` continuam com autorização pendente. Vídeo público oculto.
- Vídeo somente na prévia técnica: player oficial YouTube (`youtube-nocookie.com/embed/8twugKELuEY`), “First Look at Norwegian Luna | Now Sailing in The Caribbean”, indicado na seção Get a Closer Look da [página NCL](https://www.ncl.com/cruise-ships/norwegian-luna). Carregamento apenas sob clique, autoplay desativado, controles/marca preservados, sem download/re-hospedagem. Link “Assistir no YouTube” sempre disponível: erros internos cross-origin do player não são detectáveis pelo iframe. Não altera a autorização pendente das 16 fotos nem habilita mídia na rota pública.
- Prévia técnica: 1 foto provisória exclusiva do mock, Norwegian Luna saindo de Miami, por Centurion222, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:LunaMiamiApr252006.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). JPEG original de 1.280 × 539 px, sem conversão ou edição; não entra na galeria, nas cabines nem nos dados públicos do navio. Não é foto oficial da NCL.
- Mapa: conceitual (coordenadas públicas dos portos), linhas tracejadas sem representar navegação.
- Validação do vídeo em 02/12/2026: 14 testes Luna/Harmony aprovados; build automático OK. Navegador em 1280px e 390px: zero requisições YouTube antes do clique, player correto 16:9 dentro da coluna, reprodução real avançou mais de 11 segundos (`paused=false`, `readyState=4`), sem erros da página ou envio. Capa/CTA/roteiros preservados. Página mobile sem overflow; desktop tem extensão interna preexistente do `leaflet-proxy` do mapa, não do player. Nada publicado ou implantado.

## Galeria para revisão

A pedido de Fernando, a prévia do Luna usa a galeria compartilhada dos navios da temporada brasileira: 16 imagens oficiais, incluindo quatro vistas internas de cabines/suítes e um banheiro, e o vídeo oficial NCL no mesmo visualizador. O álbum filtra por ambiente. Sem a foto provisória do Wikimedia. Os arquivos foram conferidos visualmente; a seleção original foi ajustada para priorizar as cabines e evitar pessoas visíveis no Moon Climber. A seleção e as URLs estão no módulo exclusivo da prévia. Os dados dos sites das agências permanecem intactos, e essa revisão não atesta autorização para futura distribuição comercial.

## Publicação para O Mundo em Cores

Fernando confirmou em 03/12/2026 autorização para publicar a galeria oficial e a arte de ELTON nesta agência. O mesmo vídeo oficial usa o player incorporado sob clique. A rota reutiliza as solicitações existentes de cruzeiros com o CRM e as notificações da agência resolvidos no servidor. A autorização não foi estendida a outras agências.

- Prévia de link (WhatsApp/redes) em omundoemcores.com.br/cruzeiros/ncl/norwegian-luna: usa a mesma foto Commons (Centurion222, CC BY-SA 4.0), sem edição, por escolha de Fernando em 03/12/2026; o crédito aparece no texto alternativo, não na imagem.
