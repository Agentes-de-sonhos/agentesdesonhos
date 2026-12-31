# Piloto SEO — O Mundo em Cores

Escopo: apenas `omundoemcores.com.br` e `www.omundoemcores.com.br`. Não publicado automaticamente; nenhuma alteração no Cloudflare, DNS, e-mails ou dados de clientes.

## Inventário e manutenção

`bun scripts/generate-mundo-seo.ts` extrai os hotéis ativos, resorts, circuitos permitidos e navios dos catálogos existentes para `src/lib/mundoSeoCatalog.json`. Não usa dados fictícios de preços, avaliações ou disponibilidade. `bun scripts/generate-mundo-sitemap.ts` gera somente o sitemap da Mundo; repetir os dois comandos após mudanças de catálogo. Lakeshore Lodge futuro, navios ocultos, Disney Believe, documentos privados e páginas legais ficam fora.

Norwegian Luna mantém sua regra de acesso direto: recebe SEO próprio na Mundo, mas não entra no sitemap nem no catálogo global. Nenhum registro global de navios é alterado.

As quatro ofertas publicadas foram confirmadas em leitura pública de `get_public_offers` em 31/12/2026 e constam do snapshot `mundoSeoPublishedOffers.json`. Suas páginas preservam a consulta pública em tempo de execução: ofertas inexistentes ou encerradas recebem noindex. Atualizar o snapshot e regenerar o sitemap quando ofertas forem publicadas/encerradas. O blog está desabilitado, confirmado pelo endpoint público; não se publica página fictícia nem se adicionam artigos inexistentes ao sitemap. O SEO dos artigos existentes, caso o módulo seja habilitado depois, mantém o gate público e usa canônicas da Mundo.

## Limites e validação após publicação

O site continua uma SPA Vite. As páginas recebem metadados quando o JavaScript executa; isso NÃO significa HTML inicial específico por página nem garantia de indexação. Google pode renderizar JavaScript, mas precisa confirmar o resultado pela Inspeção de URL no Search Console. Robôs sociais que não executam JavaScript continuam dependendo da configuração externa do Cloudflare, que não foi alterada.

`robots.txt` e `sitemap.xml` da plataforma são compartilhados e permanecem intactos. Enviar `https://www.omundoemcores.com.br/sitemap-omundoemcores.xml` diretamente no Search Console da Mundo. Não foram implementados HTTP 301, SSR ou respostas HTTP 404 por rota. A canônica preferida permanece `www`.

Após publicação autorizada: inspecionar home, um hotel de cada grupo, os três resorts antes excluídos, serviços, circuito e navios. Confirmar HTML renderizado, canônica escolhida e rastreamento, acompanhar páginas indexadas/excluídas. Fazer o mesmo controle negativo numa agência não participante. Só depois de resultados reais considerar a expansão.

Reversão: retirar a ativação das páginas do registro Mundo e regenerar o sitemap, sem alterar dados ou catálogos das outras agências.