# Carmel — logos e avaliações

Consulta e conferência: 02/12/2026.

## Logos oficiais

Fonte: https://carmelhoteis.com.br — páginas de cada resort.

- Taíba: `/logos/carmel-taiba-logo-branca-3.png`
- Cumbuco: `/logos/carmel-cumbuco-logo-branca-3.png`
- Charme: `/assets/carmel-logo-white-CKlzwjB9.png`

Marcas oficiais adaptadas para versão escura sobre transparência, sem alterar desenho ou proporções; armazenadas via CDN e resolvidas pelo mesmo mecanismo dos cards da home e do mapa.

## Avaliações

Dados consultados diretamente no Google Places, com chave exclusivamente no ambiente servidor e confirmação por Place ID:

| Resort | Place ID | Nota | Total |
| --- | --- | --- | --- |
| Taíba | ChIJ9feoAD_dwAcRbJSMwVbZd7c | 4,6 | 791 |
| Cumbuco | ChIJNxhYL43LwAcRpMygOWfr7XE | 4,7 | 3.567 |
| Charme | ChIJKeJLTv9gxwcRIS31GOoEkSA | 4,8 | 1.337 |

Snapshot incorporado ao catálogo existente, não atualização em tempo real. Cada página apresenta até cinco avaliações textuais retornadas pelo Google, autor com link ao perfil, link da propriedade no Maps e data explícita da consulta. Nenhuma foto de autor/hóspede foi importada. Galerias oficiais existentes e demais resorts permaneceram intactos. Nenhuma função foi alterada ou implantada.

## Validação

- 10 testes do catálogo aprovados; identidades, autoria, totais e galerias verificadas.
- Três páginas verificadas no navegador em desktop e 393px, com navegação entre avaliações, sem overflow ou erros de página.
- CDN não é entregue diretamente pelo localhost: logos conferidos no mapa com leitura das mesmas URLs no domínio publicado, HTTP 200 e dimensões positivas para os três. Apenas a origem do transporte de imagens foi substituída no teste; nenhum conteúdo fictício.
- Build automático OK. Alterações não publicadas.