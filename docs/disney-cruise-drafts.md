# Disney Cruise Line — nove rascunhos editoriais

Fonte: pacote enviado pelo proprietário, `dcl.editorial-handoff.v1`, data-base 04/12/2026. O JSON original permanece íntegro em `src/lib/cruiseShips/data/disney-cruise-line.editorial.json`; os candidatos não são importados pelo adaptador nem carregados como mídia.

## Revisão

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
- 0 fotos e 0 vídeos carregados. 70 candidatas de fotos e 9 referências de vídeo seguem internas, sem hotlink, download ou embed. Liberação escrita por ativo/canal/domínio/agência, crédito literal e revisão visual continuam pendentes; embeds não verificados.
- Fontes e dados foram preservados do pacote, não reconferidos como calendário ou oferta em tempo real. Folhetos em espelho externo continuam sinalizados para reconferência.

## Validação

- 71 testes aprovados: 11 novos (validação, inventário, isolamento, mídia bloqueada, contagens, dia a dia, Believe, nome por apresentação e simulação) e 60 regressões Luna/Harmony/navios brasileiros.
- Playwright: nove páginas em 1321×935 e 390×844, gastronomia/entretenimento, filtros, escolha de rota, e-mail sem telefone, uma criança de 8 anos, consentimento e conclusão simulada. Zero erros de execução, zero chamadas de auth/dados/funções, zero mídia candidata e nenhum overflow horizontal do documento.
- Capturas locais em `/tmp/browser/disney-drafts/`; aparência de abertura, exemplos e confirmação conferida. Log automático: build OK.
