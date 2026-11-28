# Glossário (linguagem ubíqua)

Marketplace de NFTs (Kurio). O domínio é dividido em **dois bounded contexts**. Conta e sessão (login, cadastro, perfil) são um suporte transversal, descrito no fim, e não um terceiro contexto de negócio.

## Bounded contexts

### 1. Catálogo
O colecionador **descobre** NFTs: lista, busca, filtra, ordena, pagina e olha o detalhe de um NFT e de suas edições. Não conhece dinheiro do pedido, só o **preço de tabela** e a disponibilidade.

### 2. Compra
O colecionador **paga** pelo que escolheu: carrinho, cupom, cotação, carteira e rede, pedido e recibo. Consulta o Catálogo (preço, edição, disponibilidade, limite por pedido) mas nunca o altera diretamente.

Relação: **Compra consulta Catálogo** (por `nftId` + `editionId`). Catálogo não conhece Compra. Quando o Catálogo muda um NFT (evento em tempo real), a Compra reage revalidando a cotação.

## Onde cada contexto vive hoje em `src/`

Hoje o código **não** está dividido em pastas por contexto: o contrato, a API e os mocks são compartilhados e as telas ainda são placeholders. Mapa do que existe e a quem pertence (sem mover nada):

| Contexto | Arquivos/pastas existentes | Pasta-alvo para código novo |
|---|---|---|
| Catálogo | `src/domain/schemas.ts` (seção "NFTs": `editionSchema`, `nftSchema`, `nftListQuerySchema`, `nftListResponseSchema`, `nftFacetsSchema`, e "Favoritos"); `src/api/endpoints.ts` (`listNfts`, `getNftFacets`, `getNft`, `getFavorites`, `addFavorite`, `removeFavorite`); `src/lib/query-keys.ts` (`queryKeys.nfts`, `queryKeys.favorites`); `src/mocks/engine.ts` (`listNfts`, `nftFacets`, `getNft`, `mutateNft`, favoritos) e `src/mocks/fixtures.ts` (`buildNfts`, `NFT_COUNT`); `src/components/ui/pagination.tsx`; rotas `/` e `/nft/$id` em `src/router.tsx` | `src/catalogo/` |
| Compra | `src/domain/schemas.ts` (seções "Carrinho", "Cotação", "Pedidos/Recibo", `walletSchema`, `networkSchema`); `src/api/endpoints.ts` (carrinho, cupom, `getQuote`, `createOrder`, `getOrder`, `listOrders`, carteiras); `src/lib/query-keys.ts` (`cart`, `quote`, `orders`, `wallets`); `src/lib/guest-cart.ts`, `src/hooks/use-cart.ts`, `src/lib/eth.ts` (aritmética em wei); `src/mocks/engine.ts` (carrinho, cupom, `computeQuote`, `createOrder`, `settleOrder`, carteiras) e `src/mocks/fixtures.ts` (`NETWORK_FEES`, `COUPONS`); `src/auth/auth-actions.ts` (apenas `mergeGuestCart`); rotas `/cart`, `/checkout` | `src/compra/` |
| Suporte (conta/sessão e infraestrutura) | `src/conta/` (perfil, avatar, senha e carteiras do colecionador: `perfil/`, `carteiras/`, menu `conta-layout.tsx`), `src/auth/`, `src/components/auth/`, `src/api/client.ts`, `session-store.ts`, `errors.ts`, `src/realtime/` (transporte e `EventGate`), `src/mocks/` (infra: `db`, `runtime`, `socket`, `scenarios`), `src/components/ui/` e `layout/`, `src/lib/safe-redirect.ts`, `query-client.ts` | permanece onde está |

Regra para o código novo: a feature de listagem do catálogo nasce em `src/catalogo/` e só importa de `domain`, `api`, `lib` e `components/ui`; nada de `src/catalogo/` importa de `src/compra/` e vice-versa, exceto a Compra consultando tipos/consultas do Catálogo.

## Termos do domínio

| Termo | Definição | Contexto dono |
|---|---|---|
| NFT | Item digital único listado à venda, com nome, número, coleção, categoria, imagem, atributos, preço em ETH e versão. | Catálogo |
| Edição | Variante de um NFT com tiragem própria (ex.: 1/1, 1/10, 1/50), com quantidade total (`supply`) e quantidade disponível. | Catálogo |
| Coleção | Grupo de NFTs de uma mesma série ou autor (ex.: "Kurio Apes"); serve de filtro. | Catálogo |
| Categoria | Classificação temática do NFT (ex.: "Arte", "Colecionáveis"); serve de filtro. | Catálogo |
| Preço de tabela | Preço atual do NFT em ETH, com preço antigo opcional exibido riscado. | Catálogo |
| Disponibilidade | Existência de ao menos uma edição com unidades disponíveis; edição esgotada fica indisponível. | Catálogo |
| Aba | Recorte rápido da listagem: Todos, Novos lançamentos ou Em alta. | Catálogo |
| Faceta | Opções de filtro derivadas do catálogo (coleções, categorias, menor e maior preço). | Catálogo |
| Favorito | NFT que o colecionador marcou para acompanhar; é persistido por usuário. | Catálogo |
| Versão do NFT | Contador que sobe a cada alteração de preço ou disponibilidade; permite descartar evento antigo. | Catálogo |
| Evento em tempo real | Mensagem enviada ao app quando algo muda sem ação do usuário: `nft.updated` (NFT mudou) e `order.updated` (pedido mudou de estado). | Catálogo (`nft.updated`) e Compra (`order.updated`) |
| Carrinho | Lista de itens (NFT + edição + quantidade) que o colecionador pretende comprar; visitante usa carrinho local, que é mesclado ao entrar. | Compra |
| Limite por pedido | Quantidade máxima de unidades de um NFT permitida em um pedido (`maxPerOrder`). | Compra |
| Cupom | Código de desconto (percentual ou valor fixo em ETH) com data de validade; pode ser inválido ou expirado. | Compra |
| Cotação | Cálculo do valor a pagar naquele instante: subtotal, desconto, taxa de rede e total, mais problemas por item (esgotado, estoque insuficiente, limite excedido). Pode mudar com o tempo. | Compra |
| Taxa de rede | Custo da transação na rede escolhida, somado ao total (ex.: Ethereum 0.016 ETH). | Compra |
| Rede | Blockchain em que o pagamento é feito: Ethereum, Polygon ou Base. | Compra |
| Carteira | Endereço do colecionador usado para pagar, principal ou secundária, em uma rede. | Compra |
| Pedido | Compra submetida a partir de uma cotação; passa por pendente, confirmado ou recusado. | Compra |
| Recibo | Retrato (snapshot) imutável do pedido confirmado: itens, valores, rede e hash da transação. | Compra |
| Idempotência | Garantia de que repetir o envio do mesmo pedido (clique duplo, nova tentativa) não cria dois pedidos; usa uma chave gerada por tentativa. | Compra |
| Revalidação | Nova conferência da cotação e da disponibilidade antes de confirmar; se mudaram, o colecionador precisa reconfirmar. | Compra |
| Colecionador | Pessoa que navega e compra NFTs; é o usuário do sistema. | Ambos (suporte: conta) |

## Termos de suporte (conta e sessão)

| Termo | Definição |
|---|---|
| Sessão | Autenticação ativa do colecionador, com token e validade; pode expirar com a página aberta. |
| Perfil | Dados do colecionador (nome de exibição, nome de usuário, e-mail, nome ENS, avatar); editado em `/profile` (`src/conta/perfil/`). |
| Carteira principal e secundária | No máximo uma de cada por usuário; cadastradas em `/wallets` (`src/conta/carteiras/`) e usadas pelo checkout (mesma chave `queryKeys.wallets(userId)`). |
| Cenário (mock) | Configuração do servidor simulado que reproduz falhas e latências para testes e demonstração. |
