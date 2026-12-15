# Aviso individual de desativação

Gerenciar Usuários pede confirmação antes de desativar uma conta. O texto é opcional e só a conta desativada o lê, após autenticação válida. A tela de login com senha e o bloqueio de sessão existente usam o mesmo aviso; para contas sem texto permanece a mensagem padrão.

A configuração fica em tabela privada com leitura via RPC sem ID de usuário fornecido pelo chamador. Alteração administrativa exige administrador ativo, impede autodesativação e grava status, mensagem e auditoria atomicamente. O texto não fica no log. A reativação limpa o aviso. Convites e controles de colaboradores existentes não mudam.

Para publicação: aplicar migração oficial 0093, implantar e validar a nova Edge Function admin-manage-account-access mantendo a verificação de usuário e papel, só então publicar o frontend. O endpoint anterior permanece compatível; a tela nova não chama um endpoint antigo que poderia ignorar silenciosamente a mensagem. Não criar ou desativar contas reais durante os testes. O teste do banco roda em PGlite com PGLITE_MODULE apontando para o módulo instalado.
