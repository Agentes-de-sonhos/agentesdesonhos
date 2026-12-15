# Revisões de pacotes no piloto Karibu

Uma etapa principal por vez: reconfirmar valor e disponibilidade, registrar aceite, confirmar fornecedor, registrar sinal real. A alternativa "Marcar indisponível" pede motivo. O primeiro total vem do pedido, sem recálculo ou confirmação automática.

Revisar condições pode alterar, adicionar ou remover inclusões de um único pacote. O snapshot original do pedido público continua intacto; o primeiro conjunto de inclusões é preservado e os eventos guardam os conjuntos anterior e revisado. Uma revisão de preço ou de itens volta para aceite; salvar sem mudança não revoga o aceite. A confirmação de fornecedor exige aceite no banco. A operação usa as inclusões revisadas e o total confirmado, mantendo as regras de recebimento existentes. Depois de reservado, a revisão é bloqueada; acompanhe mudanças em Operações.

A revisão e o aceite exigem a versão que a interface carregou, validada sob bloqueio. A API anterior não pode fechar itens revisados. A revisão só vale onde o piloto de pacotes já está habilitado. Preparar migração oficial separadamente antes da publicação; não aplicar SQL fora do fluxo oficial.

Testes: TEST_SITE_PACKAGE_OPS=1 TEST_SITE_PACKAGE_REVISIONS=1 SITE_PACKAGE_SQL=./drizzle/migrations/0089_site_package_booking_requests.sql PGLITE_MODULE=<módulo instalado> node scripts/test-site-package-reservation.mjs.
