# Tempo real na UI: nft.updated, order.updated e reconexão (spec enxuta)

**Código:** `src/realtime/` (provider, aplicação dos eventos no cache), com ganchos em `src/compra/` e `src/catalogo/`
**Escala:** M (um provider, duas funções de aplicação no cache, reconciliação e testes com `socket.io-client` real contra o mock)

## Objetivo

Com sessão ativa, o app conecta ao Socket.IO (mock via MSW) com o token e o `userId`. `nft.updated` atualiza preço e disponibilidade no catálogo, no detalhe e no carrinho/cotação (avisando de forma acessível); `order.updated` do dono atualiza o pedido pendente para confirmado ou recusado sem esperar o polling. Eventos duplicados (`eventId`) ou antigos (`version`) são descartados. Ao reconectar, os recursos ativos são reconciliados via REST. Logout, troca de usuário e unmount encerram a conexão e os listeners.

## Fora de escopo

Visitante não conecta (decisão 68): o mock aceita o socket sem token, mas a lib exige token e `userId`, e o catálogo do visitante continua por REST (`staleTime` de 30 s). Telas de perfil e carteiras (fatia 8).

## Critérios (EARS)

1. Quando há sessão (token e `userId`), o provider deve conectar uma única vez com `connectRealtime`, registrá-la em `registerRealtimeConnection` e, em logout, troca de usuário, expiração ou unmount (inclusive StrictMode), desconectar e liberar os listeners, sem deixar conexão no servidor.
2. Quando chega `nft.updated` aceito pelo `EventGate`, o sistema deve aplicar preço, preço antigo, disponibilidade por edição e versão nas listas `['nfts','list',...]` e no detalhe em cache, invalidar essas consultas e as cotações que contêm o NFT; se o NFT está numa cotação ativa, publicar o aviso "O preço ou a disponibilidade de X mudou" (`pushCartNotice`), e se o detalhe está aberto, avisar por toast acessível.
3. O `EventGate` deve receber as versões vistas via REST (`listNfts`, `getNft`, `getOrder`) por um observador do cache de consultas, de modo que evento anterior ao que a tela já mostra seja descartado e nunca regrida o estado.
4. Quando a cotação de um checkout aberto muda por `nft.updated`, o resumo deve ser atualizado e o envio exigir nova confirmação ("Confirmar novo valor"); enquanto a cotação é recalculada, "Confirmar compra" fica bloqueado.
5. Quando chega `order.updated` do usuário atual, o sistema deve aplicar o novo estado ao pedido em cache (a página passa de "Aguardando confirmação" ao recibo ou à recusa, mantendo o polling como reserva); evento de outro `userId` é ignorado.
6. Quando o socket reconecta, o sistema deve invalidar as consultas ativas de nfts, carrinho, cotação, pedidos e favoritos (reconciliação REST) e mostrar "Reconectando…" (`role="status"`) enquanto estiver desconectado; um pedido pendente é recuperado pelo mesmo `orderId`, sem nova compra.

## Cenários BDD

```gherkin
Cenário: Preço muda com o NFT no carrinho
  Dado ana logada com 2x Emerald Ape no carrinho aberto
  Quando o mock muda o preço do NFT via changeNft (evento nft.updated pelo socket)
  Então vejo o aviso "O preço ou a disponibilidade de Emerald Ape #042 mudou"
  E o resumo mostra o novo total vindo de /quote

Cenário: Checkout com cotação desatualizada
  Dado a revisão do pedido aberta no checkout
  Quando o preço de um item muda por nft.updated
  Então o resumo é atualizado e o botão passa a ser "Confirmar novo valor"

Cenário: Pedido pendente confirmado em tempo real
  Dado um pedido pendente aberto em /order/$id (polling lento)
  Quando o mock liquida o pedido (order.updated pelo socket)
  Então vejo o recibo sem esperar o polling

Cenário: Reconexão
  Dado o socket conectado com o carrinho aberto
  Quando o servidor derruba a conexão
  Então vejo "Reconectando…", o cliente reconecta e refaz as consultas ativas por REST
```

## Gate (verificação)

- Testes Vitest com `socket.io-client` real contra o mock: catálogo, detalhe, carrinho e checkout atualizam; duplicado e antigo não regridem; `order.updated` só do dono; reconexão dispara REST; logout/unmount/troca de usuário liberam a conexão (`connectionCount() === 0`) e não vazam eventos.
- `npm run typecheck && npm run lint && npm test && npm run build`.
- Chromium real (Playwright): o socket conecta e `__mock.changeNft` atualiza o carrinho aberto.
