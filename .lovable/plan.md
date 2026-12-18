# Área do Cliente com cadastro próprio e Cesta de Viagem nos sites das agências

## Objetivo
1. O cliente final cria a própria conta, entra e recupera a senha sozinho no site da agência.
2. Com a conta aberta, ele navega pelo site, junta vários produtos (hotéis, passagem, ingressos, seguro, cruzeiro etc.) em uma única "Minha Viagem" e envia tudo de uma vez. A agência recebe um único atendimento no funil.

## Como está hoje (conferido no código e nos dados)
- A Área do Cliente (`/area-do-cliente`) já existe nos sites das agências, com viagens, documentos, carteira e troca de senha. Cada conta vale só no domínio da própria agência.
- A conta só nasce quando o agente cria o acesso no cadastro do cliente e entrega a senha. Não existe cadastro feito pelo cliente. Hoje há 6 contas criadas.
- "Esqueci minha senha" apenas registra o pedido e orienta o cliente a falar com a agência pelo WhatsApp. Nenhum e-mail é enviado.
- Cada página do site envia um pedido separado, sempre de um único serviço, e pede nome, telefone e e-mail todas as vezes. Há 70 pedidos registrados.
- Só a página de Portugal da 100 Limites tem um carrinho que junta itens em um único pedido, guardado apenas no navegador do visitante.
- O cadastro de agentes já usa confirmação por código enviado ao e-mail; esse mesmo mecanismo de envio será reaproveitado.

## Avanço 1 — Cadastro e acesso do cliente no site

### O que o cliente verá
- Na Área do Cliente, três caminhos: **Entrar**, **Criar minha conta** e **Esqueci minha senha**.
- **Criar minha conta:** nome, e-mail, WhatsApp e aceite de privacidade → código de 6 dígitos enviado ao e-mail → criação da senha → já entra.
- **Esqueci minha senha / Primeiro acesso:** informa o e-mail → recebe o código → cria nova senha. Serve também para quem a agência já cadastrou e nunca recebeu senha.
- Botão **Entrar** no menu do site; depois de entrar, mostra o primeiro nome do cliente e o atalho para a Área do Cliente.
- Cliente novo, ainda sem viagens, vê uma tela de boas-vindas com atalhos para pedir orçamento e, depois, a lista "Minhas solicitações".

### O que a agência verá
- O cliente que se cadastrou aparece em Gestão de Clientes com a etiqueta **"Cadastro pelo site"** e gera o aviso habitual de novo contato.
- Se o e-mail já pertence a um cliente da agência, a conta é ligada a esse cadastro (sem duplicar) e o cliente passa a ver as viagens que já tinha.
- A agência continua podendo criar acesso, gerar nova senha e bloquear contas, como hoje.
- Uma chave **"Permitir que clientes criem conta no site"** nas configurações do site. Desligada, o site continua exatamente como está.

### Regras
- Os e-mails saem com o nome da agência como remetente, texto neutro, sem citar o Agentes de Sonhos.
- Código vale 15 minutos, com limite de tentativas e de reenvios. As respostas nunca revelam se um e-mail já tem conta.
- A conta continua valendo só no domínio daquela agência; nada muda no isolamento entre agências.
- O cliente não edita dados cadastrais sensíveis; continua pedindo a atualização à agência.

## Avanço 2 — Cesta "Minha Viagem"

### O que o cliente verá
- Nas páginas de produto (hospedagem e resorts, passagem aérea, ingressos Disney/Universal/Orlando, seguro, cruzeiros, carro, transfer, circuitos e ofertas), o botão de pedido ganha a opção **"Adicionar à minha viagem"**, com os mesmos campos que cada página já pede (datas, pessoas, opções).
- Um botão fixo **"Minha Viagem (3)"** acompanha a navegação. Ao abrir: lista dos itens, remover, editar e campo de observações.
- Pode incluir dois hotéis para comparar, por exemplo; cada um entra como item separado.
- **"Solicitar cotação completa"** envia tudo de uma vez. Quem está com a conta aberta não digita nome, telefone nem e-mail. Quem não está é convidado a entrar ou criar conta; se preferir, envia como visitante preenchendo os dados uma única vez.
- A cesta de quem está com a conta aberta fica guardada na conta (continua no celular o que começou no computador). A de visitante fica no navegador e é passada para a conta quando ele entra.
- Em "Minhas solicitações", o cliente acompanha: Enviada → Em análise → Orçamento disponível, com o link do orçamento quando a agência enviar.

### O que a agência verá
- **Um único atendimento** no funil, com todos os itens organizados por tipo (hospedagem, aéreo, ingressos…), ligado ao cadastro do cliente.
- Um único aviso por e-mail/WhatsApp, com o resumo dos itens.
- Botão **"Gerar orçamento"** a partir do atendimento, levando os itens já como serviços do orçamento, para o agente só completar valores. Ao enviar o orçamento, a solicitação do cliente muda para "Orçamento disponível".

### Regras
- O pedido avulso de cada página continua existindo; a cesta é uma opção a mais.
- Nenhum preço é inventado: a cesta é um pedido de cotação, não uma compra.
- Limite de 20 itens por solicitação.
- Sites de apresentação e prévias continuam sem enviar nada de verdade.

## Ordem de entrega
1. Conferir, antes de construir, como os pedidos do site viram cliente e atendimento hoje e se já existe conversão de pedido em orçamento (há um campo para isso nos pedidos, mas a tela ainda não foi confirmada).
2. Recuperação de senha e primeiro acesso por código no e-mail.
3. Criar minha conta + chave da agência + botão Entrar no menu + etiqueta "Cadastro pelo site".
4. Tela de boas-vindas e "Minhas solicitações" na Área do Cliente.
5. Cesta "Minha Viagem": botão fixo, itens, envio único e atendimento único no funil.
6. Ligar a cesta às páginas de produto, uma família por vez (hospedagem → aéreo → ingressos → seguro → cruzeiros → demais).
7. "Gerar orçamento" a partir do atendimento e retorno do status ao cliente.
8. Substituir o carrinho de Portugal da 100 Limites pela cesta comum, mantendo o visual aprovado.

Cada etapa é conferida na prévia, no computador e no celular, em um site piloto, e só é publicada com a sua autorização. Sugestão de piloto: Viaje na Magia ou Bagagem na Mão.

## Decisões que preciso de você
- **Quem pode se cadastrar:** qualquer visitante (recomendado, com a chave por agência) ou só quem a agência já tem cadastrado.
- **Site piloto** para a primeira liberação.
- **Visitante sem conta** pode enviar a cesta (recomendado) ou a conta passa a ser obrigatória.

## Detalhes técnicos
- Auth do cliente segue no modelo próprio existente (`client_area_accounts`, sessões opacas em `client_area_sessions`, Edge Function `client-area-auth`, agência resolvida pelo hostname via `client_area_domain_context`); não usa o login dos agentes.
- Novas ações em `client-area-auth`: `signup_start`, `signup_verify`, `recovery_start`, `recovery_verify` (substitui o `recovery` atual, que só audita), `requests`, `cart_get`, `cart_save`, `cart_submit`. Reaproveitar os guards de origem, limites por conta/origem e auditoria de `_shared/clientAreaGuards.ts`.
- Nova tabela `client_area_email_codes` (agência, e-mail normalizado, finalidade, hash do código, expiração, tentativas), só service role, sem leitura anônima. E-mail pelo mesmo remetente usado em `signup-email-verification`.
- `client_area_accounts`: `password_set_by` ganha o valor `client`; nova coluna de origem (`agency` | `self_signup`). Cadastro próprio cria ou vincula `clients` pelo e-mail dentro da agência, em função SECURITY DEFINER; se houver mais de um cliente com o mesmo e-mail, não vincula automaticamente e avisa a agência.
- Chave por agência em configuração do site (owner-only, leitura pública só por RPC SECURITY DEFINER com hostname), padrão desligado; elegibilidade white label atual continua sendo pré-requisito.
- Cesta: tabela `client_area_carts` (uma aberta por conta, itens em jsonb validados no servidor: `service_key` dentro de `ALLOWED_SERVICE_KEYS`, rótulo, detalhes escalares, URL de origem). Visitante: localStorage por hostname, mesclado no login.
- Envio: `submit-agency-site-request` aceita `items[]` (ou a ação `cart_submit` chama o mesmo RPC) e grava UMA linha em `agency_site_requests` com `service_key` "pacotes", `details.items` estruturado e `client_id` da sessão; mantém `success:true` obrigatório, idempotência, honeypot e bloqueio de hosts sintéticos. Validação duplicada em `src/lib/agencySiteRequests.ts` e `validation.ts` atualizada em conjunto.
- Front: `ClientSessionProvider` e `TripCartProvider` montados em `AgencySiteLayout`; componente compartilhado "Adicionar à minha viagem" plugado nos diálogos que hoje usam `useAgencySiteRequest`; opt-in por perfil para não alterar tenants fora do piloto.
- CRM: cartão do atendimento renderiza `details.items`; conversão usa `converted_quote_id` e o mapeador compartilhado `crmQuoteImport.ts`; status do cliente derivado de `agency_site_requests.status` + orçamento publicado.
- Testes: regras de código (expiração, tentativas, não revelar e-mail), vínculo sem duplicar cliente, isolamento entre domínios, limite de itens, envio único/idempotente, bloqueio em prévias.

## Ideias opcionais
- Entrar com Google na Área do Cliente.
- Lembrete por e-mail de cesta não enviada.
- Perfil de preferências de viagem preenchido pelo cliente.
