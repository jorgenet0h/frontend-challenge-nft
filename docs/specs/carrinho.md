# Compra: carrinho com cupom e cotação (spec enxuta)

**Bounded context:** Compra (`src/compra/carrinho/`)
**Escala:** M (nova rota `/cart`, quatro mutações, cotação como única fonte do resumo)

## Objetivo

O colecionador abre `/cart`, vê os itens, altera quantidades dentro do limite, remove itens, aplica ou remove um cupom e confere subtotal, desconto, taxa de rede e total. Esses valores vêm **sempre** da cotação (`POST /quote`); a UI nunca os calcula. O carrinho persiste após refresh (visitante: `localStorage`; autenticado: servidor) e é mesclado ao login. "Finalizar compra" leva ao checkout (visitante passa antes pelo login).

## Fora de escopo

Seleção de rede (o frame não tem; a cotação usa `ethereum`, taxa 0.016), carrossel "Colecionadores também viram" com paginação (vira uma fileira de cards), pagamento (fatia 6), `nft.updated` no cache (fatia 7; o ponto de extensão é `pushCartNotice`).

## Critérios (EARS)

1. Quando `/cart` abre com itens, o sistema deve buscar a cotação (`getQuote`) e mostrar subtotal, desconto, taxa de rede e total exatamente como vieram, com skeleton do mesmo tamanho enquanto carrega.
2. Quando o usuário altera a quantidade, o sistema deve limitar a `min(maxPerOrder, disponível)`, bloquear novos cliques durante a mutação e atualizar carrinho e cotação.
3. Quando o usuário aplica um cupom inválido ou expirado, o sistema deve mostrar o erro da API associado ao campo (`aria-invalid` + `aria-describedby`) e manter o carrinho; cupom válido aparece no resumo e pode ser removido.
4. Quando preço ou disponibilidade de um item mudam entre cotações, o sistema deve anunciar um aviso `role="status"`, atualizar o resumo, rotular a linha indisponível com texto "Indisponível" e impedir "Finalizar compra".
5. O sistema deve manter o carrinho após refresh (visitante e autenticado) e refletir no carrinho autenticado os itens (e o cupom) do visitante após o login.

## Cenários BDD

```gherkin
Cenário: Resumo vem da cotação
  Dado um visitante com 2x Emerald Ape (1/10) no carrinho
  Quando abro /cart
  Então vejo subtotal "2.38 ETH", taxa de rede "0.016 ETH" e total "2.396 ETH"

Cenário: Quantidade respeita o limite
  Dado um item com limite 10 por pedido e 10 no carrinho
  Então o botão "Aumentar quantidade" está desabilitado

Cenário: Cupom inválido, expirado e válido
  Quando aplico "NOPE" vejo "Cupom inválido" no campo
  E aplico "SUMMER20" vejo "Cupom expirado"
  E aplico "WELCOME10" o desconto aparece no resumo e o total diminui

Cenário: Preço mudou
  Dado o carrinho aberto
  Quando o preço do NFT muda no catálogo e a cotação é atualizada
  Então um aviso role="status" informa a mudança e o resumo mostra o novo total

Cenário: Item indisponível
  Quando a edição de um item esgota
  Então a linha mostra "Indisponível" e "Finalizar compra" fica desabilitado

Cenário: Persistência e merge
  Dado um visitante com itens e cupom
  Quando faço login
  Então o carrinho do servidor mostra os itens e o cupom do visitante
```

## Gate

`npm run typecheck && npm run lint && npm test && npm run build` verdes; testes por cenário acima mais estados vazio/erro/loading; fidelidade em `docs/fidelidade/carrinho.md` (1440 e 414 vs Figma).
