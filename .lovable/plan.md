# Painel de criação e edição de sites de agências

## Objetivo e limites
Criar `/admin/gerar-sites`, com lista de agências, formulário de oito etapas e edição dos sites existentes. Nesta fase, apresentar apenas o plano e o modelo de dados: nenhuma alteração no aplicativo, nas contas, no banco ou nos sites publicados.

A construção começará por uma prévia isolada. Salvar rascunho, aprovar uma versão e colocar um site no ar serão ações separadas. Nenhum site existente herdará novos padrões automaticamente.

## Aproveitamento do sistema atual
- Manter a única estrutura compartilhada dos sites, com seus perfis, temas, navegação, solicitações e páginas de produtos.
- Usar Curti como referência principal de apresentação e IMM para “Sua viagem realmente importa” e roteiros. Preservar o inventário completo obrigatório já definido a partir de Destinos com a Ju e 100 Limites, incluindo Xcaret, sem reduzir suas seções equivalentes.
- Reaproveitar cadastro de agência, registro de domínios, permissões, blog, acervo e gestão de imagens existentes. Não criar uma segunda agência ou duplicar clientes e artigos.
- A configuração atual já aceita ativação e ordem de seções e banners; será ampliada para edição persistente e versões, sem substituir os perfis aprovados.

## Entrega proposta
### 1. Lista e acesso administrativo
Lista com busca, agência, domínio oficial, situação e ações “Criar”, “Editar” e “Ver prévia”. Acesso pelo login administrativo existente; confirmar a conta indicada no documento, `feserroazul@gmail.com`, antes de construir. O e-mail não será usado como mecanismo de autorização: o servidor validará o cargo administrativo já existente. Nenhuma concessão de acesso automática.

### 2. Formulário completo — oito etapas
1. **Institucional e atendimento:** nome fantasia, razão social, CNPJ, número e certificado Cadastur, localização, horários com fuso, WhatsApp com DDI/DDD, telefone opcional, e-mail, Área do Cliente e redes sociais. Sem certificado, não haverá abertura de documento; o texto de credenciamento só será exibido com informação autorizada.
2. **Identidade:** upload de logo transparente, sem nome textual ao lado; favicon enviado ou derivado do logo; cores primária/secundária e escolha de cor dos cruzeiros. Carregamento com logo pulsante apenas na primeira entrada da home, respeitando redução de movimento.
3. **Navegação:** opções pré-selecionadas do documento, dropdowns, âncoras, Cadastur, Área do Cliente e páginas ativas. Blog vazio mantém mensagem de conteúdo em breve, sem contornar as permissões e habilitação existentes. Avaliações sem vínculo ficam como espaço de preparação, nunca como avaliações inventadas.
4. **Capa:** três banners iniciais, cada um com chapéu, título, chamada e imagem autorizada do acervo. Setas à direita e busca rápida nas cores da agência; preservar opções atuais dos sites importados.
5. **Home:** ativação, ordem, conteúdo e fundo por seção. Incluir consultoria, blog, ofertas IMM, seis destaques, Orlando, visto, cruzeiros, resorts/mapa, equipe, benefícios de viajar com agência, “Sua viagem realmente importa”, FAQ, novidades e redes sociais, além do inventário completo compartilhado. FAQ usa WhatsApp; novidades reaproveita captura segura no CRM e só redireciona ao grupo depois de confirmação de cadastro.
6. **Internas e roteiros:** consultor/foto para Disney e Universal; cadastro de um a cinco roteiros com dias, inclusões, galeria e valores sob consulta, usando Itália em Trem e Leste Europeu como matrizes estruturais. Não copiar dados pessoais ou condições comerciais de outra agência.
7. **Rodapé:** logo e Cadastur lado a lado; localização e horários abaixo; navegação ativa, atendimento, dados legais, privacidade e termos; copyright neutro, com ano atualizado automaticamente.
8. **Revisão e lançamento:** resumo, pendências, prévia protegida, domínio oficial e situação do DNS; títulos, descrição, endereço canônico e compartilhamento. Publicação somente por ação explícita após aprovação.

### 3. Aparência e seções novas
- Presets sofisticado (Cormorant Garamond com Manrope; Cinzel opcional) e moderno (Plus Jakarta Sans; Inter opcional), sem modificar as agências de referência.
- Seletores de fontes e cores de chapéu, título, subtítulo, descrição e botões; estilos limitados à agência, com contraste e visualização no celular.
- Fundos branco, degradê suave, primário e secundário. A sequência excepcional do documento — incluindo novidades e redes sociais brancas consecutivas — será um preset explícito para novos sites, não uma mudança retroativa da regra atual de alternância.
- Seções adicionais serão registradas por identificador na estrutura compartilhada. O painel reconhecerá o registro e controlará ordem/fundo; não detectará automaticamente código arbitrário nem criará uma estrutura independente para cada agência.

## Modelo de dados proposto — detalhes técnicos
### Já existente, verificado em leitura
- `profiles`: identidade da agência, endereço, logo, capa, cores e grupo de WhatsApp; vínculo estável por `user_id`.
- `agency_public_domains`: hostname, proprietário, slug, domínio primário, ativo e habilitação de gestão. Fonte do endereço oficial, inclusive escolha de www.
- `agency_entitlements`: habilitações por agência, preservadas.
- `sitelab_templates`: modelos do laboratório, não armazenamento das configurações reais das agências.

Não foram encontradas tabelas `agency_site_settings` ou `agency_site_versions` na consulta de estrutura realizada.

### Tabelas novas sugeridas, ainda não criadas
| Tabela | Campos principais | Finalidade |
|---|---|---|
| `agency_site_settings` | `id uuid`, `agency_owner_id uuid unique`, `schema_version int`, `base_profile_key text`, `draft_config jsonb`, `published_version_id uuid nullable`, `revision int`, `created_by uuid`, `updated_by uuid`, datas | Rascunho e ponteiro da versão publicada |
| `agency_site_versions` | `id uuid`, `agency_owner_id uuid`, `version_number int`, `config jsonb`, `created_by uuid`, `approved_by uuid nullable`, `approved_at timestamptz nullable`, `published_at timestamptz nullable`, datas | Histórico de versões imutáveis e restauração mediante nova publicação |
| `agency_site_preview_access` | `id uuid`, `agency_owner_id uuid`, `version_id uuid`, `password_hash text`, `expires_at timestamptz`, `revoked_at timestamptz nullable`, `created_by uuid` | Acesso protegido à prévia, sem senha no conteúdo público |

`draft_config` terá blocos validados: `institutional`, `attendance` (horários/fuso), `identity`, `theme`, `navigation`, `hero`, `sections`, `consultants`, `itineraries`, `footer`, `seo` e referências de mídia. Cada seção terá `key`, `enabled`, `order`, `background`, `content` e `style`. Metadados editoriais publicados serão separados de senha, notas internas e informações privadas.

Dados institucionais do site serão uma versão editorial inicialmente preenchida a partir do cadastro; editar o site não alterará silenciosamente o cadastro usado pelo CRM. Sincronizações futuras precisarão ser explícitas.

### Segurança e persistência
- Novas tabelas privadas com GRANTs explícitos, RLS e validação administrativa no servidor; sem leitura anônima de rascunhos ou senhas.
- Publicação por operação validada que verifica agência, versão e domínio. Leitura pública apenas de conteúdo aprovado da agência reconhecida; domínio desconhecido não recebe conteúdo de outra agência.
- Prévia protegida com validação de senha no servidor, expiração e limite de tentativas; `noindex` apenas complementar, nunca como proteção de conteúdo.
- Arquivos via armazenamento existente; certificado privado com acesso autorizado. Preservar a política de mídia e atribuições do acervo.
- Controle de revisão para impedir que duas edições sobrescrevam uma à outra.

## SEO e limite de hospedagem
Preservar `robots.txt` neutro e os sitemaps dedicados atuais, especialmente `/sitemap-curtiviagens.xml`. O painel poderá gerar o XML correto apenas com páginas públicas e o domínio oficial. Entregar `/sitemap.xml` diferente por domínio exige validar primeiro o roteamento da hospedagem em produção; React sozinho não substitui o arquivo estático. Essa entrega não será prometida nem ativada automaticamente. Sitemap e permissão de rastreamento não garantem indexação.

Não alterar o manifesto da plataforma, carteiras, cobranças, permissões de equipes ou integrações Google. Avaliações reais reutilizam apenas integração compatível já aprovada, sem chamadas faturáveis nesta fase.

## Ordem de construção e aprovação
1. Montar painel e formulário em prévia isolada com dados locais e ações externas bloqueadas; conferir cobertura das oito etapas.
2. Após aprovação, criar persistência privada e versões; testar isolamento antes de habilitar edição de agências reais.
3. Importar uma agência escolhida para rascunho preservando exatamente seu site atual. Comparar prévia e versão pública antes de qualquer publicação.
4. Liberar publicação controlada e depois ampliar às demais agências, individualmente.

## Testes de aceitação
- Usuário sem permissão não acessa ou altera configurações; agência A não lê rascunho/mídia privada de B.
- Rascunho nunca altera o site público; publicação lê a versão aprovada e restauração mantém histórico.
- Formulário valida três banners iniciais, seis destaques e limite de um a cinco roteiros; aceita telefone opcional.
- Horário de atendimento respeita fuso e transição de dia; fluxo fora do horário será definido sem prometer disponibilidade imediata.
- Sem certificado não abre documento; sem cadastro confirmado não redireciona ao grupo.
- Menus, âncoras, páginas internas, uploads, salvamento e recarga funcionam no computador e celular.
- Endereço canônico e XML não misturam agências; configurações atuais permanecem iguais até publicação individual.

**A aprovação deste plano inicia a primeira entrega isolada, não autoriza publicação, conexão de domínio ou alteração de sites ativos.**
