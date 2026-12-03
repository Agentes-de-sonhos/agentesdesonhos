# Piloto do buscador voo + hotel

- Rota local: `/passagens-aereas`, habilitada somente em desenvolvimento e localhost. Nenhuma agência recebe menu, recurso ativo ou solicitação.
- A prévia aprovada é encapsulada num iframe com scripts/formulário sem acesso ao DOM, cookies ou armazenamento do app pai. O formulário simula a cotação, sem transmitir dados; a única chamada externa do buscador é a consulta pública de câmbio do Banco Central.
- O repositório e os assets públicos não contêm tarifas, estoque, dados operacionais ou a planilha. No piloto local os dados são lidos do JSON selecionado manualmente, validados e guardados só em memória até recarregar. A prévia privada separada serve para conferir a planilha completa.
- Entrada do catálogo local: array de `{id, o, d, out, back, air, currency, market, total}`; aeroportos em IATA; datas ISO; BRL e USD; valor final do aéreo com taxas na moeda original. Use `currency: null, total: null` para itens internacionais sem valor. Não use zeros nem preços inventados.
- A conversão demonstrativa usa PTAX venda + 3,5%, com data exibida e proteção contra câmbio antigo. Não representa o câmbio da RCA. O preço do aéreo não inclui hotel e traslados; ambos são obrigatórios nesse pacote.
- Antes de ativar publicamente: confirmar tarifas, estoque, câmbio, bagagem, parcelamento e regras com a RCA; servir só projeção aprovada e atual por agência via backend; respeitar estado inicial e escopo autorizado; conectar o formulário ao fluxo existente de CRM por hostname e testar com dados fictícios sem notificações reais. Não expor a planilha em migrations ou em assets estáticos. Confirmar o uso de cada fotografia no contexto final e preservar a atribuição por foto.

## Primeira agência: IMM Turismo

- Primeira fase interna: `/gestao/site/piloto-voo-hotel` somente em `immturismo.com.br` e `www.immturismo.com.br`, depois da verificação do usuário pelo painel e para a conta titular da agência. Sem menu público; nenhuma rota oficial de visitantes é ativada.
- Identidade da IMM e São Paulo como origem inicial quando disponível; a configuração de origem só afeta a aba de teste. O iframe é apenas uma simulação e não recebe do painel dados da conta, sessão ou catálogo. O seletor local é para JSON de teste, em memória.
- Liberação comercial, em uma etapa separada: validar disponibilidade, preço e regras atuais com a RCA; criar catálogo privado e saída pública minimizada, com acesso e escopo explícito da IMM; vincular ao fluxo de solicitações da agência e testar sem notificações reais antes de ativar o menu. Não alterar o coletor de cotações da home.

### Vitrine na home (prévia IMM)
- Na visualização da home da IMM no Lovable, o bloco aparece sem trocar de página. Link direto para revisão: `/ads-briefing-preview/imm-passagens-v1#passagens-aereas`. A vitrine aparece imediatamente antes de Parques e Ingressos. Nenhum host oficial usa os dados demonstrativos.
- Janela móvel no fuso de São Paulo: a partir de hoje, até o fim do segundo mês seguinte. Até seis saídas por categoria, duas por mês quando possível e repescagem dos demais dias se faltar.
- Seletor de categoria e carrossel de toque/setas, com busca por destino e mês que abre a lista já filtrada nesta prévia. Datas e preços de exemplo; nenhuma chamada à RCA ou ao CRM.
- Antes da ativação real, substituir os exemplos por projeção comercial autorizada, filtrada por agência/origens, recalcular valores internacionais com o câmbio escolhido e apontar para o buscador oficial em vez da página de simulação.
