# Compra: pagamento, pedido idempotente e confirmação (spec enxuta)

**Bounded context:** Compra (`src/compra/checkout/` e `src/compra/pedido/`)
**Escala:** G (rotas `/checkout` e `/order/$id`, idempotência, revalidação, polling de pedido, recibo)

## Objetivo

O colecionador abre `/checkout` (privada), preenche os dados, escolhe uma das suas carteiras e a rede, simula a conexão da carteira (aprovar, recusar, desconectar), revê o pedido e envia. O envio é um `POST /orders` com `Idempotency-Key`. O pedido nasce `pending` e vira `confirmed` ou `declined` **somente** pela simulação (polling de `GET /orders/:id`; a fatia 7 acrescentará `order.updated`). A confirmação (recibo) só aparece para pedido `confirmed` e é renderizada do snapshot do pedido, nunca do carrinho ou do catálogo atuais.

## Fora de escopo

Eventos `order.updated` na UI (fatia 7; `applyOrderUpdated` fica pronto), cadastro de carteiras (fatia 8; bruno vê estado vazio com link para `/wallets`), cupom (continua no carrinho; o checkout só aponta para ele), lista de pedidos.

## Decisões de UX (ver DECISOES-PARA-REVISAO)

- Conexão da carteira é estado local: "Conectar" abre uma solicitação simulada da carteira com "Aprovar" e "Recusar" (a recusa é escolha do usuário, determinística e testável).
- Fluxo: formulário válido + carteira conectada → "Confirmar compra" abre "Revisar pedido" → "Enviar pedido" → `/order/$id`.
- A tela de pedido é uma rota (`/order/$id`): `pending` = "Aguardando confirmação" (`aria-live`), `declined` = recusa com "Tentar novamente", `confirmed` = diálogo de recibo.

## Critérios (EARS)

1. Quando `/checkout` abre, o sistema deve mostrar os dados do colecionador (validados com zod), as carteiras do usuário (`getWallets`), a rede e o resumo vindo da cotação (`useCartQuote`); sem carteira, mostrar estado vazio com link para `/wallets` e bloquear o envio.
2. Quando o usuário confirma a compra, o sistema deve exigir carteira conectada, abrir a revisão (itens, taxas, total, carteira, rede) e só então enviar `createOrder` com uma `Idempotency-Key` gerada por tentativa, reutilizada em retries (timeout) e renovada só quando o conteúdo ou a cotação mudou ou após um pedido terminal; cliques repetidos não podem criar dois pedidos.
3. Quando a API responde `QUOTE_CHANGED` ou `AVAILABILITY_CONFLICT`, o sistema deve atualizar o resumo com a cotação de `details`, exigir o botão "Confirmar novo valor" antes de reenviar (nova chave) e nunca enviar um `quoteId` diferente do exibido; itens indisponíveis bloqueiam o envio e preservam o carrinho.
4. O sistema deve guardar o `orderId` pendente por usuário, recuperar o pedido após refresh/remount, consultar `getOrder` em polling leve enquanto `pending` (parando nos terminais) e mostrar "Aguardando confirmação" (`aria-live`), recusa acessível com "Tentar novamente" (itens preservados) ou, só para `confirmed`, o recibo.
5. O recibo deve vir do snapshot do pedido (itens, taxas, total, hash e link de exploração simulados), permanecer igual após mudanças do catálogo e, ao confirmar, remover do carrinho só o que foi comprado; sessão expirada no checkout preserva formulário e tentativa e, após novo login, não duplica o pedido.

## Cenários BDD

```gherkin
Cenário: Compra completa
  Dado ana com 2x Emerald Ape no carrinho em /checkout
  Quando conecto a carteira, confirmo, reviso e envio
  Então vejo "Aguardando confirmação" e depois o recibo do pedido confirmado

Cenário: Pagamento recusado
  Dado o cenário payment-declined
  Quando envio o pedido
  Então vejo a recusa acessível e "Tentar novamente" leva ao checkout com os itens

Cenário: Clique repetido
  Quando clico duas vezes em "Enviar pedido"
  Então existe um único pedido

Cenário: Timeout recupera o mesmo pedido
  Dado o cenário order-timeout
  Quando o envio expira e eu tento novamente
  Então o mesmo pedido é devolvido (mesma chave) e há um único pedido

Cenário: Preço mudou no envio
  Dado o cenário price-changed-on-checkout
  Quando envio o pedido
  Então o resumo mostra o novo total e o envio exige "Confirmar novo valor"

Cenário: Esgotou no envio
  Dado o cenário sold-out-on-checkout
  Quando envio o pedido
  Então vejo o item indisponível, o envio fica bloqueado e o carrinho é preservado

Cenário: Sem carteira
  Dado bruno sem carteira
  Então vejo o estado vazio com link para /wallets e não posso enviar

Cenário: Recuperação de pedido pendente
  Dado um pedido pendente guardado
  Quando a página é remontada
  Então volto a ver "Aguardando confirmação" do mesmo pedido

Cenário: Recibo imutável
  Dado um pedido confirmado
  Quando o preço do NFT muda no catálogo
  Então o recibo mantém os valores originais

Cenário: Sessão expirada no checkout
  Quando a sessão expira ao enviar
  Então o formulário é preservado e, após novo login, o envio cria um único pedido

Cenário: Conflito de idempotência
  Dado uma chave já usada com outro conteúdo
  Quando envio
  Então vejo a mensagem de conflito e o novo envio usa outra chave
```

## Gate

`npm run typecheck && npm run lint && npm test && npm run build` verdes; um teste por cenário acima; fidelidade em `docs/fidelidade/pagamento.md` (pagamento 1440 e 414, confirmação 1440 vs Figma).
