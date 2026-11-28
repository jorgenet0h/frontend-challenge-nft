# Spec: Fundação (fatia 0)

## Objetivo
Contratos zod, aritmética de ETH em wei, cliente HTTP/sessão, mocks MSW (REST + Socket.IO) com 14 cenários determinísticos e cliente realtime, tudo coberto por testes em Node.

## Cenários (Gherkin)

```gherkin
Funcionalidade: Contratos e regras de negócio dos mocks
  Cenário: Cotação determinística
    Dado um carrinho com 2 itens e a rede Ethereum
    Quando peço duas cotações idênticas
    Então o quoteId é igual e o total soma a taxa 0.016 sem ponto flutuante
    E o quoteId muda quando o preço de um NFT muda via nft.updated

  Cenário: Pedido idempotente
    Dado um pedido criado com Idempotency-Key K
    Quando reenvio K com o mesmo conteúdo
    Então recebo o mesmo pedido
    E com conteúdo diferente recebo 409 IDEMPOTENCY_CONFLICT

  Cenário: Revalidação
    Dado uma cotação antiga
    Quando o preço mudou, recebo 409 QUOTE_CHANGED com a nova cotação em details
    E quando a edição esgotou, recebo 409 AVAILABILITY_CONFLICT

  Cenário: Isolamento entre usuários
    Dado ana e bruno autenticados
    Então favoritos, carrinho, carteiras e pedidos de um não aparecem para o outro (403 em pedido alheio)

  Cenário: Cenários de rede
    Dado o cenário offline, server-error, flaky, empty, session-expired ou register-conflict
    Então a API se comporta de forma determinística conforme o nome

Funcionalidade: Tempo real
  Cenário: nft.updated via socket.io-client
    Dado um cliente conectado ao mock
    Quando o NFT muda, o evento chega; duplicado e antigo são descartados pelo EventGate
  Cenário: order.updated só ao dono
  Cenário: Reconexão chama onReconnect
```

## Gate
`npm run typecheck && npm run lint && npm test && npm run build`
