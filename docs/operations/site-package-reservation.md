# Pedidos de pacotes do site na Central de Reservas

## Fluxo
- Somente para agências com a vitrine e o piloto habilitados em `agency_offer_settings.booking_requests_from_site`. A migração deixa a opção desligada para todas as agências; não retroage e não precisa de novos e-mails.
- Para pacote ativo com preço de referência e base conhecida, o pedido cria a oportunidade como antes. O valor solicitado é o preço-base por pessoa × viajantes; se foi divulgado um total de grupo com quantidade de referência conhecida, primeiro divide por essa quantidade. É uma estimativa: preço infantil, taxas e estoque dependem da agência.
- Quando a agência pode usar a Central, o mesmo pedido cria um processo pendente ligado àquela oportunidade, com um item Pacote, descrição e inclusões. O vínculo com o pedido é único. Usa o fluxo já existente da Central, sem fabricar um orçamento, sem criar venda e sem cobrar.
- A agência inicia a reconfirmação e preenche o valor reconfirmado. O cartão mostra o valor atualizado. O valor original não é reescrito. O valor vendido substitui a referência no cartão só quando a venda é formalmente confirmada no processo. Permissões, aceite do cliente e conversão financeira continuam do fluxo existente.
- Se não houver preço, base de cálculo ou acesso à Central, não se cria um processo inacessível nem se apresenta um total inventado.

- No funil, clicar no cartão de um pedido vinculado abre a aba Solicitação de reserva no próprio pop-up. Os controles vêm do mesmo componente da Central; a aba Oportunidade preserva os detalhes do CRM. Ações, permissões e confirmação da venda continuam compartilhadas.

## Teste e ativação
- Rodar `SITE_PACKAGE_SQL=./drizzle/migrations/0089_site_package_reservation.sql node scripts/test-site-package-reservation.mjs` com `@electric-sql/pglite` instalado ou `PGLITE_MODULE` apontando para o módulo. O teste usa Postgres local e dados fictícios.
- Implantar primeiro a migração oficial em ambiente de testes, depois a interface. Validar o fluxo inteiro com uma oferta fictícia e o perfil da agência, sem disparar e-mail, WhatsApp, cobrança ou reserva com fornecedor. Não alterar solicitações anteriores.
- Após aceite, habilitar inicialmente a Karibu pela configuração da agência e validar pedido, processo, cartão e aceite manual. Não ativar as demais agências sem decisão de rollout. Desligar a configuração interrompe novos processos sem apagar os já gerados.

## Piloto do atendimento simplificado (0090)

A configuração da vitrine e o vínculo do 0089 continuam intactos. O 0090 adiciona uma
lista privada de agências habilitadas, **vazia por padrão**. Após testar e implantar a
migração oficial e a interface, habilitar só o titular da Karibu, conferindo o
domínio e o ambiente. Não ativar em agências no fluxo unificado V2 nem alterar dados
anteriores. O solicitador geral continua gerando somente oportunidades de orçamento.

- Pacote anunciado: Central e pop-up do CRM usam o mesmo atendimento. O pacote
  é um serviço; as inclusões ficam dentro dele. Reconfirmação e disponibilidade,
  aceite e confirmação real pelo fornecedor são ações distintas. Revisar preço
  antes da reserva devolve a ação para “Aguardando cliente”.
- O titular confirma o recebimento real (sinal ou valor integral). A transação
  fecha a oportunidade e abre uma operação, materializando o pacote uma vez;
  a venda normal do CRM continua seguindo o fechamento já existente. Não cria
  recebimento contábil, não cobra, não envia mensagens nem paga o fornecedor.
- O cálculo do saldo é o total reconfirmado menos o total recebido. Operações
  controla o saldo pelo acumulado; a mesma operação recebe a quitação. Pagamento do
  cliente e pagamento a fornecedores ficam separados. Emissão e entrega ficam
  apenas em Operações. Se já houver operação/venda anterior vinculada à
  oportunidade, não duplicar nem migrar sem revisão.
- Teste: `TEST_SITE_PACKAGE_OPS=1 SITE_PACKAGE_SQL=drizzle/migrations/0089_site_package_booking_requests.sql node scripts/test-site-package-reservation.mjs` com `@electric-sql/pglite` ou `PGLITE_MODULE` disponível. Clonar o fluxo em ambiente de teste com oferta e cliente fictícios antes de ativar.
