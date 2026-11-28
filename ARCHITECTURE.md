# Arquitetura

(Documento completo na fatia de documentação; abaixo, o que já está decidido.)

## Desvios do Figma e suposições de tipografia/assets

- **Tipografia:** o Figma usa uma fonte monoespaçada (largura de caractere ≈ 0,6 em; nav em 16 px = 9,6 px por caractere). A família livre mais próxima é **Roboto Mono**, instalada via `@fontsource-variable/roboto-mono` (sem CDN). Suposição, pois o nome da fonte não foi lido do arquivo Figma.
- **Cores:** amostradas dos PNGs (`scripts/extract-tokens.mjs` -> `docs/fidelidade/tokens.json`). `danger` (#ff8a73) e `success` (#8fd19e) não são amostráveis no Figma e foram escolhidos por contraste.
- **Imagens dos NFTs:** o Figma só contém 4 artes (macaco de óculos, gorila de chapéu, macaco de jaqueta bege, macaco dourado com fones), repetidas entre cards. Foram recortadas dos PNGs 2x (`scripts/extract-assets.mjs`) para `public/nfts/<slug>-<numero>.png`; o macaco de óculos tem 900 px (hero), os demais ~500 px: resolução limitada ao export. NFTs com a mesma arte no Figma compartilham o mesmo conteúdo (arquivos duplicados). Do 9º NFT em diante: SVG de placeholder determinístico gerado em `src/mocks/fixtures.ts`.
- **Logo:** o Figma mostra apenas o texto "KURIO"; é renderizado como texto. Favicon próprio (SVG simples).
- **Mobile:** o Figma mobile é uma tela de app (barra de busca + botão de filtros no topo, navegação inferior com botão central). Adotamos header com logo, carrinho e menu (Sheet) mais a barra "Explorar coleções"; a navegação inferior e o botão de filtros ficam para as fatias do catálogo/a11y.
- **Ícones de marcas** (redes sociais): lucide v1 não os inclui; traços SVG próprios.
- **Controles fora de escopo** (Criadores, Aprenda, redes sociais, newsletter, links de ajuda): mostram o aviso "Indisponível nesta demonstração".

## Catálogo (fatia 3): estado na URL, cache e desvios do Figma

Decisões completas em `docs/adr/0001-estado-do-catalogo-na-url.md`; código em `src/catalogo/`.

- **Estado na URL:** `validateSearch` de `/` usa `parseCatalogoSearch` (descarta campo a campo, omite padrões, troca `minPrice > maxPrice`). A query string é serializada em texto puro (`parseSearch`/`stringifySearch` do roteador), para que `maxPrice=1.50` e `collection=Kurio+Apes` cheguem sem virar número/JSON. Cada mudança é `push`; só a correção de `page > totalPages` usa `replace`.
- **Política de cache/retry:** chave `['nfts','list', params normalizados]` (padrões aplicados, `pageSize` 12 explícito); `staleTime` 30 s e `retry: 1` (globais, sem retry próprio); `placeholderData: keepPreviousData`; `signal` repassado ao Axios; a resposta só é renderizada se o eco `query` for igual aos parâmetros atuais. Facetas: `staleTime` 5 min; a falha não bloqueia a listagem. Erro: mensagem do `ApiError` + "Tentar novamente" (refetch manual).
- **Desvios do Figma:** (1) filtro "Rede" omitido (o `Nft` não tem rede); (2) "Coleções" do Figma virou dois grupos, "Coleções" e "Categorias", sem contagens (a faceta não as devolve), em seleção única com botões de rádio; (3) slider de preço substituído por dois campos (mín./máx. ETH) e "Aplicar"; (4) hero, "NFT em destaque", promoções e blog "Diário da Cunhagem" ficam fora da fatia (a rota `/` mostra só o catálogo); (5) no mobile os filtros e a ordenação ficam num Sheet aberto pelo botão "Filtros" da barra de abas (no Figma o botão fica ao lado da busca); (6) o preço antigo aparece sem tachado, como no Figma, com texto oculto "Preço anterior" para leitores de tela.
