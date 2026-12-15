# Serviços da oportunidade no Financeiro

A migração 0091 atende apenas **novas vendas geradas automaticamente** pelo fechamento normal da oportunidade. Ela aguarda os gatilhos existentes criarem a operação e, quando houver uma fonte identificável, copia os serviços no final da mesma transação. Não refaz vendas antigas nem intervém na conversão do fluxo unificado V2.

- Usa os serviços da operação da oportunidade. Na ausência deles, verifica orçamento diretamente vinculado; com mais de uma versão e sem vínculo que identifique a escolhida, não adivinha. Se não houver orçamento, usa a Carteira Digital identificada. Confere agência e cliente no servidor.
- Um pacote com preço próprio continua sendo um produto. Opções alternativas não selecionadas não são vendidas automaticamente; itens cancelados não são copiados. Nenhum novo fornecedor é cadastrado, e a transferência não envia mensagens.
- Serviços com valor positivo em reais são gravados como produtos. Itens sem preço ou em outra moeda aparecem na venda como **aguardando valor em reais**, com nome, tipo e fornecedor reaproveitados quando houver. A agência pode revisar e informar o valor, sem que o banco aceite um preço de venda zero ou invente câmbio.
- Se a soma não reconciliar com o total anterior positivo, conserva o valor do CRM no fechamento e sinaliza revisão. As regras já existentes voltam a calcular o total quando a agência salva o ajuste. Não configura comissão, não fabrica recebimento, não cria nota e não cobra. As entradas de comissão seguem as regras existentes ao preencher a comissão.
- Vendas prévias e conversões V2 ficam intocadas. Reabrir uma oportunidade e fechar de novo não cria segundo registro. Cada produto identificado por origem pode aparecer apenas uma vez nessa venda.

Validação local:
`PGLITE_MODULE=/caminho/para/@electric-sql/pglite/dist/index.js node scripts/test-closed-opportunity-finance.mjs`.
O teste roda PostgreSQL local, usa dados fictícios e exercita a transição de oportunidade que dispara a venda.
