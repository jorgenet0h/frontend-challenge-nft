# Catálogo: detalhe do NFT e favoritos (spec enxuta)

**Bounded context:** Catálogo (`src/catalogo/detalhe/`, `src/catalogo/favoritos/`)
**Escala:** M (nova rota, mutação otimista com rollback, integra com o carrinho da Compra só por `useAddToCart`)

## Objetivo

O colecionador abre `/nft/:id` (por clique ou acesso direto), vê galeria, informações e edições, escolhe edição e quantidade dentro dos limites e compra (adiciona ao carrinho e segue para `/cart`). Pode favoritar o NFT com resposta imediata na tela; se o servidor falhar, a tela volta ao estado anterior e avisa.

## Fora de escopo

Avaliações, compartilhar, zoom, "Atividade/Ofertas/Watchlist" e abas editoriais: aparecem como no Figma, mas acionam o aviso "Indisponível nesta demonstração" (`useUnavailable`) e nunca simulam sucesso. Cotação/pagamento (fatia 5/6), tempo real no detalhe (fatia 7).

## Critérios (EARS)

1. Quando a rota `/nft/:id` é aberta, o sistema deve buscar o NFT com `signal` e mostrar um skeleton com as mesmas dimensões do conteúdo até a resposta.
2. Quando a API responde 404, o sistema deve mostrar "NFT não encontrado" com link de volta ao catálogo; em outra falha, deve mostrar o erro com "Tentar novamente".
3. O sistema deve desabilitar, com texto "esgotada", cada edição sem unidades e limitar a quantidade a `min(maxPerOrder, disponível da edição) - já no carrinho`.
4. Quando o usuário aciona "Comprar", o sistema deve adicionar o item (carrinho local para visitante) e navegar para `/cart`; "Adicionar ao carrinho" adiciona sem navegar.
5. Quando o usuário autenticado aciona o coração, o sistema deve atualizar `aria-pressed` e a lista `queryKeys.favorites(userId)` antes da resposta e reverter (com aviso) se a requisição falhar.
6. Quando um visitante aciona o coração, o sistema deve abrir o login com `redirect` para a página atual, sem chamar a API.

## Cenários BDD

```gherkin
Cenário: Acesso direto e skeleton
  Dado o cenário "slow" do mock
  Quando abro /nft/nft-001 diretamente
  Então vejo o skeleton do detalhe enquanto carrega
  E depois "Emerald Ape #042", "1.19 ETH", coleção "Kurio Apes" e as edições 1/1, 1/10, 1/50

Cenário: NFT inexistente
  Quando abro /nft/nao-existe
  Então vejo "NFT não encontrado" e o link "Voltar ao catálogo"

Cenário: Edição esgotada e limite
  Dado um NFT com a edição 1/10 esgotada
  Então a edição 1/10 está desabilitada e rotulada "esgotada"
  E, na edição 1/1, o botão "+" fica desabilitado em 1 unidade

Cenário: Favorito otimista com rollback
  Dado um usuário autenticado e a próxima chamada de favoritar falhando
  Quando clico em "Favoritar"
  Então o botão fica pressionado imediatamente
  E, após a falha, volta a não pressionado e um aviso é anunciado

Cenário: Visitante favorita
  Quando um visitante clica em "Favoritar"
  Então a URL passa a ter ?auth=login&redirect=/nft/nft-001
```

## Gate

`npm run typecheck && npm run lint && npm test && npm run build` verdes; testes de acesso direto, 404, edição esgotada, limite, favorito otimista + rollback, visitante e skeleton em `slow`; fidelidade em `docs/fidelidade/detalhe.md`; sem overflow horizontal em 390, 768 e 1440.
