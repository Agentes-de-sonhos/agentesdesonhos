# Disney Cruise Line — nove rascunhos editoriais

Fonte: pacote enviado pelo proprietário, `dcl.editorial-handoff.v1`, data-base 04/12/2026. O JSON original permanece íntegro em `src/lib/cruiseShips/data/disney-cruise-line.editorial.json`; o adaptador editorial continua sem mídia, e somente o wrapper técnico aplica o manifesto de mídias conferidas, sob autorização declarada por Fernando.

## Revisão

### Ativação Bagagem na Mão — 05/12/2026

Fernando aprovou somente Magic, Wonder, Dream, Fantasy, Wish, Treasure, Destiny e Adventure em Especialidades → Disney Cruise Line. Os dois hosts oficiais da Bagagem reutilizam o template e o remetente de pedidos da agência, com mídias conferidas sob a declaração do proprietário e esta aprovação de publicação. Believe continua apenas em revisão técnica; os catálogos globais e a temporada brasileira não mudam. A senha existente do site permanece intacta.

Publicação solicitada (não equivale a implantação concluída). 77 testes passaram, incluindo isolamento por domínio e envio pelo remetente compartilhado; oito páginas conferidas em desktop/mobile na apresentação isolada, sem excesso horizontal. A conferência no domínio oficial encontrou a senha do site; não foi criado pedido fictício nem confirmada leitura real no CRM. As pendências de fotografia externa Wonder e vídeo Dream abaixo continuam válidas. Seis alertas críticos preexistentes de acesso da comunidade foram informados e Fernando autorizou tentar publicar sem os alterar.

Base da prévia: `https://id-preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9.lovable.app`

| Navio | Caminho |
|---|---|
| Disney Magic | /cruzeiros/disney-cruise-line/disney-magic |
| Disney Wonder | /cruzeiros/disney-cruise-line/disney-wonder |
| Disney Dream | /cruzeiros/disney-cruise-line/disney-dream |
| Disney Fantasy | /cruzeiros/disney-cruise-line/disney-fantasy |
| Disney Wish | /cruzeiros/disney-cruise-line/disney-wish |
| Disney Treasure | /cruzeiros/disney-cruise-line/disney-treasure |
| Disney Destiny | /cruzeiros/disney-cruise-line/disney-destiny |
| Disney Adventure | /cruzeiros/disney-cruise-line/disney-adventure |
| Disney Believe (estreia anunciada) | /cruzeiros/disney-cruise-line/disney-believe |

Também disponível por `/preview/navios/disney-cruise-line/<shipSlug>`. Seletor local permite trocar navio e nome da agência na apresentação, sem ler ou alterar perfil real. A identidade é demonstrativa, não um vínculo de tenant. Todos os domínios de agência retornam página indisponível; nenhuma ativação pública. Hosts técnicos são permitidos e recebem noindex/nofollow; isso não substitui uma proteção de acesso/password do ambiente Lovable.

## Implementação e segurança

- Adaptador explícito com validação Zod, separado das duas listas de navios públicos.
- Template `CruiseShipPage` reaproveitado com slots opcionais restritos a hostname sintético para mídia, temporadas e simulação. Comportamento de navios existentes preservado.
- Entrada antes de providers de agência/autenticação/workspace; query `__agency_host` não ativa tenant nem chamadas reais.
- Cotação local valida nome, WhatsApp **ou** e-mail, passageiros, idades de menores, período e consentimento. Não chama o solicitador nem grava dados. Ativação futura do CRM, identidade real, cores/cabeçalho/rodapé e autorização de mídia de cada agência exigem nova aprovação.
- Não houve publicação, implantação de função, migração, alteração de ofertas, registros, CRM, listas, menus ou sitemaps.

## Contagens e pendências

- 9 navios: 8 em operação conforme o pacote; Believe explicitamente anunciado.
- 37 exemplos datados em 2027, não calendário completo nem disponibilidade.
- 1 sequência diária completa: Wish, 22/04/2027, 3 noites, Port Canaveral → Nassau → Disney Castaway Cay → Port Canaveral. Exibida como dia a dia expansível.
- 36 exemplos sem ordem diária validada: somente cartões; escalas não conectadas por linha e experiências panorâmicas não viram desembarque.
- Nenhum mapa: o pacote não fornece coordenadas comprovadas. Não inventamos geografia; mesmo a sequência completa é exibida como lista, não traçado marítimo.
- Adventure: não generaliza Langkawi para todas as saídas e não converte ausência de informação em viagem sem escalas.
- Autorização declarada por Fernando Nobre no chat em 04/12/2026: “não precisa de arquivo, eu me responsabilizo pela autorização”. Registrada como declaração do proprietário, não como licença Disney independentemente comprovada; limitada a esta etapa de prévias, sem publicação/ativação por agência.
- 43 imagens conferidas e importadas via assets CDN, originais sem conversão/corte do arquivo: Magic 5, Wonder 2, Dream 4, Fantasy 4, Wish 6, Treasure 6, Destiny 6, Adventure 8, Believe 2. Crédito © Disney com fontes oficiais; três renders explicitamente identificados (Sarabi/Treasure e dois conceitos Believe).
- 47 candidatas com URL direta responderam 200. Excluídas a AquaLab do Wonder (pessoas reconhecíveis e caminho Magic), um teatro Fantasy sem identificação específica confirmada e três duplicatas. Adicionada uma foto externa Fantasy localizada na fonte oficial já referenciada. Foto externa Wonder continua pendente: a fonte extra trouxe um card promocional, não usado como fotografia do navio. Não inventamos imagens para completar categorias.
- 8 vídeos oficiais incorporados, com reprodução real confirmada em computador e celular: Magic, Wonder, Fantasy, Wish, Treasure, Destiny, Adventure e Believe. Dream não incorporado: seu vídeo reproduz, mas o título real é um passeio Port Everglades/Lookout Cay sem identificar Dream; aguardando confirmação do navio. URLs e resultado estão no manifesto interno `docs/disney-cruise-media-review.json`.
- Galeria técnica independente, categorias, imagens ampliadas sem corte, setas/teclado, vídeo sob clique e botão X fora da área do player. Referências restantes sem URL ou correspondência segura continuam pendentes; não houve reaproveitamento entre navios.
- Fontes e dados foram preservados do pacote, não reconferidos como calendário ou oferta em tempo real. Folhetos em espelho externo continuam sinalizados para reconferência.

## Validação

- 76 testes aprovados: 16 Disney (editorial e mídia) e 60 regressões Luna/Harmony/navios brasileiros.
- Playwright: nove páginas em 1321×935 e 390×844, gastronomia/entretenimento, filtros, escolha de rota, e-mail sem telefone, uma criança de 8 anos, consentimento e conclusão simulada. Zero erros de execução, zero chamadas de auth/dados/funções e nenhum overflow horizontal do documento. Nova conferência das nove galerias em ambas as telas: imagens carregadas, oito players reproduzindo, foto ampliada, fechamento e cotação simulada.
- Capturas locais em `/tmp/browser/disney-drafts/` e `/tmp/browser/disney-media/`; aparência de abertura, exemplos e confirmação conferida. Log automático: build OK.
