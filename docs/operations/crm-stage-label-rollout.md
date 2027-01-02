# Nomes das etapas do funil

Decisão de Fernando: novos nomes apenas para contas novas ou com CRM vazio. Funis utilizados e personalizados permanecem intactos. Vendas arquivadas mantém a regra anterior.

## Aplicação

- Contas novas: a rotina existente de criação usa Ajustes (`negotiation`), Negociação (`follow_up`) e Perdido (`lost`). Mantém Fechado e as demais etapas.
- Contas existentes: execução única de `crm-unused-stage-labels.sql`, nunca ao carregar a página. Foram atualizadas 561 etapas de 187 contas.
- Elegibilidade: nenhuma oportunidade, inclusive fechada/perdida; nenhum vínculo de CRM em operações ou orçamentos; nenhuma coluna não padrão. Nomes personalizados não são substituídos, mesmo com `is_default=true`.
- Nenhum identificador, posição, cor, permissão, cartão ou histórico é regravado pela atualização dos nomes.
- As 426 etapas das contas utilizadas ou com colunas personalizadas tiveram o mesmo hash de identificador/nome antes e depois: `d3198b4b25d14f4b82716e58b431c8c5`.
- O + do cabeçalho da primeira coluna foi retirado. Adicionar, microfone e Nova oportunidade junto da busca continuam disponíveis.

## Verificação

20 testes: execução real da rotina e atualização em PostgreSQL isolado (PGlite), incluindo novos cadastros, idempotência, contas com cartões ativos/fechados/perdidos, vínculos sobreviventes e personalizações; regressão de vendas arquivadas.

Navegador: conta de Fernando, computador e celular; ambos os botões abriram o cadastro sem salvar, microfone permaneceu. Funil antigo preservado. Não houve publicação nem criação de conta/oportunidade real.