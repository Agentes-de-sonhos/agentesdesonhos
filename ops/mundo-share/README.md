# Piloto: prévia de compartilhamento da O Mundo em Cores
Código preparado **sem rotas ativas e sem alteração do Lovable, DNS ou produção**.
O Worker age apenas no GET da home dos dois hostnames HTTPS exatos, inclusive com
parâmetros UTM; redirecionamentos, falhas, outros caminhos e outras agências
são repassados. O mesmo HTML social vale para visitantes e robôs, sem regra por
User-Agent. O restante do documento continua vindo do projeto compartilhado.
A imagem de teste é a arte existente de 1200 × 630 com o logotipo da agência;
nenhuma foto adicional foi usada sem escolha e autorização.

## Antes de ativar
1. Confirmar o origin, cadastro dos dois domínios e configuração atual da camada
   HTTPS. Confirmar que a conta autorizada gerencia a zona e a rota, e que o
   origin Lovable permanece funcional por trás dela. Não usar Custom Domain de
   um Worker no lugar do site, nem tornar o domínio primário do projeto Lovable.
2. Usar uma camada HTTPS que ofereça reescrita de resposta. Se esses hosts já
   estiverem sob proxy Cloudflare autorizado, usar uma Worker Route no proxy
   existente, seguindo https://developers.cloudflare.com/workers/configuration/routing/routes/.
   Não ativar proxy, trocar DNS, alterar MX, mudar rotas preexistentes ou aplicar
   ao domínio de outra agência como efeito colateral. Se o acesso não estiver
   disponível, parar antes da ativação e escolher a camada com o administrador.
3. Em homologação: testar a resposta sem JavaScript, a presença de um único
   og:title/description/image e as variantes com/sem www, imagem HTTPS 200
   com bytes JPEG 1200 × 630, formulário sem envio, outras páginas e uma
   agência de controle. Preservar o comportamento de redirecionamento existente.
4. Depois da futura aprovação: publicar apenas na camada dedicada à agência,
   conferir novamente os dois hosts e solicitar nova leitura no Sharing Debugger.
   Verificar compartilhamento novo em WhatsApp e direct do Instagram; não
   presumir que o cache de uma conversa antiga será atualizado.
5. Reversão: remover só as rotas do piloto; revalidar o origin direto e a home.
   Não apagar o projeto Lovable nem alterar o domínio primário ou o DNS de e-mail.

Teste local: `node --test ops/mundo-share/worker.test.mjs`. Usa o HTML real de
entrada do projeto e um substituto DOM para HTMLRewriter. Não equivale ao
teste no runtime Cloudflare, no domínio público ou nos aplicativos sociais.
