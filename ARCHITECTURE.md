# Arquitetura

Kurio: marketplace de NFTs em SPA (React 19, TypeScript, Vite, TanStack Router e Query, Axios, Tailwind 4, Radix). Não há backend: toda a API e o Socket.IO são simulados na camada de rede por MSW 2 (`src/mocks/`), ligados por `VITE_MOCKS=on` (inclusive no build de demonstração). Este documento reúne contratos, política de sessão, estado do carrinho, cache, reconciliação REST × Socket.IO, limitações do mock, decisões de UX e desvios do Figma. As decisões numeradas e as alternativas descartadas ficam em `docs/DECISOES-PARA-REVISAO.md`; como executar, no `README.md`.

## Camadas e pastas

| Camada | Pasta | Responsabilidade |
|---|---|---|
| Contratos | `src/domain/schemas.ts` | Única fonte de verdade (zod): REST, erros e eventos. Cliente, handlers MSW e testes importam daqui. |
| Transporte | `src/api/` | Cliente Axios único (`client.ts`), `ApiError` e normalização (`errors.ts`), endpoints tipados e validados (`endpoints.ts`), sessão (`session-store.ts`). Sem respostas fictícias. |
| Estado de servidor | `src/lib/query-client.ts`, `query-keys.ts` | TanStack Query; chaves privadas sempre com `userId`. |
| Tempo real | `src/realtime/` | `connectRealtime`, `EventGate`, aplicação de eventos no cache, `RealtimeProvider`. |
| Mocks | `src/mocks/` | Engine, banco com persistência, handlers, 14 cenários, controle `window.__mock`, socket simulado. |
| Contextos | `src/catalogo/`, `src/compra/` | Bounded contexts (ver `GLOSSARIO.md`); `src/inicio/` compõe a Home; `src/conta/` e `src/auth/` são suporte. |
| UI | `src/components/ui/`, `layout/`, `auth/` | Design system (tokens extraídos do Figma, componentes Radix + CVA). |

Rotas por código em `src/router.tsx` (TanStack Router): `/`, `/nft/$id`, `/cart`, `/checkout` (privada), `/order/$id`, `/profile` (privada), `/wallets` (privada), `/styleguide`; rota inexistente cai em uma página 404. Login e cadastro são modais controlados por `?auth=login|register&redirect=`.

## Contratos REST

Base `/api` (`VITE_API_URL` a sobrescreve). Toda resposta é validada com zod em `endpoints.ts`; falha de contrato vira erro, não dado silencioso. Chamadas autenticadas levam `Authorization: Bearer <token>`.

| Recurso | Método e caminho | Observações |
|---|---|---|
| Sessão | `POST /auth/register`, `POST /auth/login`, `GET /auth/session`, `POST /auth/logout` | Login e cadastro devolvem `{ token, user }`; cadastro duplicado: 409 `EMAIL_TAKEN`/`USERNAME_TAKEN`. |
| NFTs | `GET /nfts` | Query: `q`, `collection`, `category`, `minPrice`, `maxPrice`, `tab`, `sort`, `page`, `pageSize`. Resposta: itens, `total`, `totalPages` e eco `query`. |
| NFTs | `GET /nfts/facets`, `GET /nfts/:id` | Coleções, categorias e faixa de preço; detalhe com edições, disponibilidade, `maxPerOrder` e `version`. |
| Favoritos | `GET /favorites`, `PUT /favorites/:nftId`, `DELETE /favorites/:nftId` | Idempotentes; devolvem a lista inteira. |
| Carrinho | `GET /cart`, `POST /cart/items`, `PATCH` e `DELETE /cart/items/:nftId/:editionId`, `PUT` e `DELETE /cart/coupon`, `POST /cart/merge` | Do servidor, por usuário. `merge` recebe o carrinho de visitante. |
| Cotação | `POST /quote` | Entrada: itens, cupom, rede. Saída: linhas com preço atual e disponibilidade, desconto, taxa de rede, total, `quoteId` e avisos. Todos os números vêm daqui (a UI não calcula total). |
| Pedidos | `POST /orders` (header `Idempotency-Key` obrigatório), `GET /orders/:id`, `GET /orders` | Status `pending`, `confirmed`, `declined` (os dois últimos são terminais). Mesma chave e mesmo corpo: mesmo pedido; mesma chave com corpo diferente: 409 `IDEMPOTENCY_CONFLICT`. |
| Perfil | `GET` e `PATCH /profile`, `PUT` e `DELETE /profile/avatar`, `PUT /profile/password` | Avatar PNG/JPEG/WebP até 512 KB, validado antes de enviar. |
| Carteiras | `GET` e `POST /wallets`, `PATCH /wallets/:id` | Uma principal e uma secundária; endereço repetido: 409 `WALLET_EXISTS`. |

Erros (`{ error: { code, message, fields?, details? } }`), todos normalizados em `ApiError` (`code`, `status`, `fields`):

| Situação | Status e código |
|---|---|
| Validação | 422 `VALIDATION_ERROR` (com `fields`), `QUANTITY_LIMIT`, `COUPON_INVALID`, `COUPON_EXPIRED`, `WALLET_REQUIRED` |
| Sessão inválida ou expirada | 401 `SESSION_EXPIRED`, `SESSION_INVALID`, `INVALID_CREDENTIALS` |
| Permissão | 403 `FORBIDDEN` |
| Inexistente | 404 `NFT_NOT_FOUND`, `ORDER_NOT_FOUND`, `NOT_FOUND` |
| Conflito | 409 `AVAILABILITY_CONFLICT`, `QUOTE_CHANGED`, `IDEMPOTENCY_CONFLICT`, `EMAIL_TAKEN`, `USERNAME_TAKEN`, `WALLET_EXISTS`, `WALLET_SLOT_TAKEN`; 400 `IDEMPOTENCY_KEY_REQUIRED` |
| Transitório | 503 `TRANSIENT_ERROR`, 500 `SERVER_ERROR`; do cliente: `NETWORK_ERROR` (sem conexão) e `TIMEOUT` (Axios, `VITE_HTTP_TIMEOUT_MS`, padrão 10 s) |

Cupons de demonstração: `WELCOME10` (10%), `SAVE005` (0,05 ETH), `SUMMER20` (expirado). Taxa de rede por rede (Ethereum: 0,016 ETH). Dinheiro é sempre `string` decimal em ETH e a aritmética usa wei em `bigint` (`src/lib/eth.ts`), nunca `number`.

## Eventos Socket.IO

Namespace `/`, caminho `/socket.io`, só WebSocket, `auth: { token }`. Todo evento carrega `eventId` (identidade estável), `resource` (`{ type, id }`), `version` (inteiro crescente) e `occurredAt`.

| Evento | Payload (`data`) | Efeito no cliente |
|---|---|---|
| `nft.updated` | `nftId`, `priceEth`, `oldPriceEth`, `editions[{ editionId, available }]` | Atualiza listas e detalhe no cache, invalida cotações que contêm o NFT, avisa no carrinho e no checkout ou por toast. |
| `order.updated` | `orderId`, `status`, `declineReason` (e `userId` no envelope) | Atualiza o pedido em cache; em estado terminal invalida carrinho, cotações e catálogo. Evento de outro `userId` é descartado. |

## Política de sessão

- Token e usuário em `sessionStore` (memória e `localStorage`, chave `kurio.session`); `status`: `anonymous`, `authenticated`, `expired`. No boot a sessão é restaurada do armazenamento e validada pelo servidor.
- O interceptor de resposta do Axios converte falhas em `ApiError`; `SESSION_EXPIRED` ou `SESSION_INVALID` com token presente chamam `sessionStore.expire(code)`: o usuário vê o aviso, é levado ao login e o destino volta em `redirect` (validado por `safe-redirect`: só caminho interno, nunca `//host` nem URL absoluta).
- Rotas privadas (`/checkout`, `/profile`, `/wallets`) redirecionam por `beforeLoad` para `/?auth=login&redirect=<destino>`.
- Logout, expiração e troca de usuário removem do cache todas as chaves privadas (`PRIVATE_ROOTS`: `cart`, `favorites`, `profile`, `wallets`, `orders`, `quote`), mantêm o catálogo público e desconectam o socket. Dados privados sempre levam o `userId` na chave, então um usuário nunca lê o cache do outro.
- Senhas nunca ficam em claro no banco do mock.

## Estado do carrinho

- **Autenticado:** o carrinho é do servidor (`/cart`, chave `['cart', userId]`); itens, quantidade e cupom mudam por mutations que atualizam o cache com a resposta. O contador do Header lê o mesmo cache.
- **Visitante:** `src/lib/guest-cart.ts` guarda itens e cupom em `localStorage` (`kurio.guestcart`, `kurio.guestcoupon`), sem respostas fictícias. Ao entrar, `POST /cart/merge` junta os itens (respeitando `maxPerOrder` e disponibilidade) e o cupom, e o carrinho local é esvaziado. A cotação do visitante usa o mesmo `POST /quote` (chave com `guest`).
- **Resumo e checkout** vêm sempre de `POST /quote`. Mudança de preço ou disponibilidade durante a navegação gera aviso (`pushCartNotice`) e nova cotação com outro `quoteId`; o envio do pedido nunca usa cotação antiga (ver reconciliação).
- **Pedido:** `Idempotency-Key` por tentativa; o `orderId` pendente é guardado (`kurio.pendingOrder.<userId>`) e recuperado após timeout, queda de conexão ou refresh, sem criar outra compra.

## Cache, retries e sincronização

| Item | Política |
|---|---|
| Padrão global | `staleTime` 30 s, `retry: 1`, `refetchOnWindowFocus: false`. |
| Listagem de NFTs | Chave `['nfts','list', params normalizados]`; `placeholderData: keepPreviousData` (atualização em segundo plano sem piscar); `signal` repassado ao Axios (cancelamento) e descarte de resposta cujo eco `query` difere dos parâmetros atuais (respostas fora de ordem). |
| Facetas | `staleTime` 5 min; falha não bloqueia a listagem. |
| Detalhe, carrinho, perfil, carteiras | Chaves por recurso e usuário; mutations atualizam com `setQueryData` ou invalidam a chave. |
| Mutations | Sem retry automático. Exceção segura: reenvio do pedido com a mesma `Idempotency-Key`. |
| Atualização otimista | Favoritos (inclusive nos cards): aplica no cache, faz rollback do snapshot em erro e invalida ao final. |
| Polling | `useOrder` consulta a cada 1,5 s enquanto `pending`, como reserva ao `order.updated`. |
| Reconexão | Invalida as consultas ativas de `nfts`, `cart`, `quote`, `orders` e `favorites`. |
| Erros | Mensagem do `ApiError` e "Tentar novamente"; esqueletos nas cargas; estados vazio, erro, sucesso e atualização em segundo plano. |

A reconciliação detalhada entre REST e Socket.IO está na seção "Tempo real" abaixo.

## Decisões de UX

- Busca, filtros, ordenação e página na URL (histórico e links compartilháveis); `page` inválida corrigida com `replace`.
- Login e cadastro como modais por URL, com erros de campo vindos da API, foco no primeiro campo inválido e devolução do foco ao fechar.
- Estados explícitos em toda tela de dados (esqueleto, vazio, erro com retry); avisos em `role="status"`; foco movido para `<main>` e título anunciado a cada troca de rota.
- Controles fora de escopo (Atividade, Ofertas, Downloads, Suporte, Watchlist, blog, login social, "Esqueceu a senha?", redes sociais, newsletter) são renderizados, mas mostram "Indisponível nesta demonstração" e não simulam sucesso.
- Compra confirmada só com resposta do pedido (`confirmed` vindo da API ou do evento); a recusa mostra o motivo e permite nova tentativa.
- Acessibilidade: 0 violações do axe nas telas auditadas, contraste AA nos tokens, teclado em diálogos, sem overflow horizontal de 320 a 1440 px (ver `docs/fidelidade/a11y.md`).

## Desvios do Figma consolidados

Detalhes e capturas por tela em `docs/fidelidade/*.md`. Não há comparação pixel a pixel automatizada contra o Figma; a regressão visual do E2E compara com baselines próprias.

| Área | Desvio | Motivo |
|---|---|---|
| Global | Roboto Mono no lugar da fonte do Figma; cores `danger` e `success` escolhidas; logo como texto "KURIO"; ícones de redes próprios | Fonte não legível do PNG; contraste; lucide v1 sem marcas |
| Global | Borda dos campos (`--color-border`) mais clara e placeholders mais fortes | WCAG 1.4.11 e 1.4.3 |
| Imagens | 8 primeiros NFTs recortados dos PNGs (resolução limitada); demais em SVG placeholder determinístico | Só 4 artes existem no Figma |
| Mobile | Header com logo, carrinho e menu em vez de barra de app com navegação inferior; sem seta de voltar; resumo de carrinho e checkout no fluxo (não fixo no rodapé) | Figma mobile é tela de app |
| Catálogo | Sem filtro "Rede" e sem contagens; "Coleções" e "Categorias" em rádios; preço em dois campos com "Aplicar" no lugar do slider; filtros em Sheet no mobile | `Nft` sem rede no contrato; acessibilidade |
| Detalhe | Sem nota e contagem de avaliações, Rede, Contrato e Direitos; chip "ABERTA" é estado; acréscimos (carrinho, limite por pedido) | Sem dado na API; sem números inventados |
| Carrinho | "Finalizar compra"; coluna "Quantidade"; desconto "(-) 0.00 ETH"; totais reais da cotação | Escopo; o Figma usa preços inconsistentes com o catálogo |
| Pagamento | Formulário reduzido, carteiras reais, provedores em rádio, conexão simulada; "Edição: 1/10" no lugar de "ID do token" | Contrato |
| Confirmação | Ícone lucide no lugar da arte "THANK YOU"; mostra subtotal e desconto | Simplicidade |
| Perfil e Carteiras | Dois formulários (dados e senha); sem "Apelido da carteira" no perfil; tipo de carteira é a seção; `.eth` fixo; código de indicação opcional | Endpoints distintos |
| Início | Hero com selo de nome e preço (vem da API); três pontos viram seletor; blog e promoções estáticos com ação indisponível | O enunciado exige dados da API |
| Geral | Estado logado mostra avatar no lugar de "Entrar"; contador do carrinho real | Estado vivo |

## Armadilhas técnicas conhecidas

- **MSW 2 e Socket.IO:** o MSW remove o prefixo `/socket.io/` antes de casar o handler, por isso o mock usa `ws.link('*')`; conexões sem `EIO` (HMR do Vite) seguem ao servidor real.
- **Ping do Engine.IO:** `@mswjs/socket.io-binding` não envia pings; o mock envia o pacote `'2'` a cada 20 s.
- **Auth do handshake:** chega como pacote bruto `40{"token":"..."}` e é lido à mão.
- **Import dinâmico:** o build de navegador do `socket.io-client` captura o `WebSocket` global ao ser avaliado; por isso `main.tsx` faz `await startMocks()` e só então `import('./App')`, e `connectRealtime` usa `import('socket.io-client')`.
- **Alias no Vitest:** `socket.io-client` é aliasado ao build de navegador (o de Node usa `nodebuffer`, que o WebSocket interceptado não entrega).
- **`erasableSyntaxOnly` (TypeScript 7):** sem `enum`, `namespace` nem parameter properties; classes declaram os campos explicitamente (ver `ApiError`).
- **Scripts portáveis:** `cross-env` nos scripts; nada de `rm -rf`, caminhos absolutos ou sintaxe específica de shell; Node >= 22.
- **Baselines visuais:** geradas em Windows/Chromium, sem sufixo de plataforma; em outro SO podem diferir (`npm run test:e2e:update`).
- **Service worker:** `public/mockServiceWorker.js` é servido na raiz; no deploy o `vercel.json` o serve com `Service-Worker-Allowed: /` e `no-cache` (ver `docs/DEPLOY.md`).
- **Preview antigo no E2E:** `reuseExistingServer` fora do CI reaproveita a porta 4173; com um preview antigo rodando o `dist` pode estar desatualizado.
- **Persistência do mock:** o banco vive em `localStorage` (`kurio.mockdb.v1`); para um estado conhecido use `?reset=1` ou `__mock.reset()`.

## Limitações assumidas

Sem backend real (token não verificável fora do mock, sem criptografia de transporte), sem multiusuário simultâneo real (o "outro usuário" é simulado por `emitRaw` com `userId`), sem rooms do Socket.IO, sem recuperação de estado do Engine.IO, imagens com resolução limitada, leitor de tela não avaliado e carteira "conectada" apenas simulada.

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

## Tempo real: reconciliação REST × Socket.IO (fatia 7)

Código em `src/realtime/` (`connectRealtime`, `EventGate`, `apply-events.ts`, `realtime-provider.tsx`); spec em `docs/specs/tempo-real.md`.

- **Quem conecta:** `RealtimeProvider` (dentro do `QueryClientProvider` e do `ToastProvider`) abre UMA conexão por identidade (`userId|token`) e a registra em `registerRealtimeConnection`. Logout, troca de usuário, expiração e unmount (inclusive o duplo efeito do StrictMode, que cancela a conexão antes do `import()` dinâmico terminar) chamam `disconnect()`. Visitante não conecta: o REST basta e a lib exige token e `userId`.
- **REST é a fonte da verdade; o socket só acelera.** O evento carrega `eventId`, `resource` e `version`. O `EventGate` descarta duplicado (`eventId`) e antigo (`version` menor ou igual à vista). Um observador do `QueryCache` registra no gate a versão de toda resposta REST que chega (`listNfts`, `getNft`, `getOrder`) via `gate.observe`, sem a UI participar; ao conectar, o que já estava em cache também é observado. Versões só crescem.
- **`nft.updated`:** o cache de listas `['nfts','list',...]` e do detalhe recebe preço, preço antigo, disponibilidade por edição e versão (só se a versão do evento for maior que a do cache); depois essas consultas e as cotações que contêm o NFT são invalidadas, e o REST (`/quote` inclusive) refaz os números. A UI nunca recalcula total. Se o NFT está numa cotação em uso, `pushCartNotice` mostra "O preço ou a disponibilidade de X mudou" (carrinho e checkout exibem o painel de avisos `role="status"`); se só o detalhe está aberto, um toast acessível avisa. No checkout, a nova cotação tem outro `quoteId`: a revisão vira "Confirmar novo valor" e o envio nunca usa cotação desatualizada. Exceção deliberada: após um timeout do próprio envio, o retry reenvia a cotação revisada (mesma `Idempotency-Key`), pois o estoque consumido pelo pedido recém-criado também gera `nft.updated`.
- **`order.updated`:** a lib ignora evento de outro `userId`; `applyOrderUpdated` atualiza status/versão do pedido em cache (o recibo vem do snapshot e é reconciliado por REST) e, em estado terminal, invalida carrinho, cotações e catálogo. O polling de 1,5 s de `useOrder` continua como reserva.
- **Reconexão:** em `onReconnect`, as consultas ATIVAS de `nfts`, `cart`, `quote`, `orders` e `favorites` são invalidadas (REST). O gate não é zerado: eventos perdidos são recuperados pelo REST, e versões só crescem. Enquanto o socket está caído, um `role="status"` mostra "Reconectando…". Pedido pendente: o `orderId` guardado (`kurio.pendingOrder.<userId>`) e a reconciliação recuperam o estado sem nova compra.

### Transporte do mock (MSW + `@mswjs/socket.io-binding`) e limitações

`src/mocks/socket.ts` usa `ws.link('*')` do MSW e `toSocketIo` do `@mswjs/socket.io-binding`; o `socket.io-client` real abre um WebSocket (`transports: ['websocket']`) que o MSW intercepta, tanto no navegador (service worker não participa; o MSW substitui o `WebSocket` global) quanto no Vitest (Node). Os eventos nascem na porta única de mutação do engine (`mutateNft`, `settleOrder`), então REST e socket nunca divergem. Limitações:

- Só o namespace `/`, sem rooms: `order.updated` é filtrado por `userId` no mock (o cliente filtra de novo).
- O binding não envia pings do Engine.IO v4; o mock envia o pacote `'2'` a cada 20 s para o cliente não declarar timeout.
- O `auth` do CONNECT chega como pacote bruto `40{"token":"..."}`; o mock o lê à mão para saber o dono da conexão.
- O MSW remove o prefixo `/socket.io/` antes de casar o handler (por isso `ws.link('*')`) e conexões sem `EIO` (HMR do Vite) seguem ao servidor real.
- O build de navegador do `socket.io-client` captura o `WebSocket` global ao ser avaliado: ele é carregado por `import()` dinâmico, depois de `await startMocks()`. No Vitest, `socket.io-client` é aliasado para o build de navegador (o de Node usa `nodebuffer`, que o WebSocket interceptado não entrega).
- `dropSocket` fecha a conexão com código 1012; o cliente reconecta sozinho (sem `reconnect` do servidor, sem recuperação de estado/ack).

## Conta: Perfil e Carteiras (fatia 8)

Código em `src/conta/` (suporte transversal, não é um terceiro contexto); spec em `docs/specs/perfil-carteiras.md`.

- **Perfil** (`/profile`): consulta `queryKeys.profile(userId)`; edição de nome de exibição, usuário, e-mail e ENS (`nome.eth`, sufixo fixo na tela), avatar (PNG/JPEG/WebP até 512 KB validado antes de enviar) e senha (atual, nova, confirmação). Erros de campo da API (`ApiError.fields`) voltam no campo com foco no primeiro. Sucesso atualiza `sessionStore.updateUser` (Header) e o cache do perfil.
- **Carteiras** (`/wallets`): uma principal e uma secundária (seções); a mutação invalida `queryKeys.wallets(userId)`, usada também pelo checkout. "Igual à carteira principal" só preenche o formulário.
- **Desvios do Figma**: ver `docs/fidelidade/perfil-carteiras.md` (dois formulários no perfil; sem "Apelido da carteira" no perfil; carteira sem campos repetidos de perfil; código de indicação opcional; Atividade, Lista de interesse, Ofertas, Arquivos baixados e Suporte mostram "Indisponível nesta demonstração").

## Testes E2E e regressão visual (fatia 10)
- Playwright (Chromium) em `e2e/`, projetos `desktop` (1440x900) e `mobile` (414x896, touch), contra `npm run build && npm run preview` (porta 4173, mocks ligados). Um arquivo por item da seção 9 do enunciado (`01-catalogo` ... `12-skeleton-falha`) e `13-visual`; mapeamento em `docs/specs/e2e.md`.
- Isolamento: `boot()` em `e2e/fixtures.ts` limpa `localStorage`, chama `__mock.reset(cenário)`, recarrega a página (o `EventGate` não zera na reconexão) e zera a latência. Tempo real só via `socket.io-client` do app.
- Baselines em `e2e/__snapshots__/` (versionadas, sem sufixo de plataforma): geradas em Windows/Chromium e podem diferir em outro SO; regenerar com `npm run test:e2e:update`. Relatório HTML em `playwright-report/` e traces em `test-results/` (ignorados no Git; trace `retain-on-failure`).

## Performance e Lighthouse (fatia 11)
- `npm run lighthouse` (`lighthouse/run.mjs` + `lighthouse/lighthouse.config.mjs`): build com mocks, preview na 4174,
  Início e Detalhe (`/nft/nft-001`), mobile e desktop, 3 medições (Chrome novo por medição), mediana por categoria
  e métrica; relatórios HTML/JSON, `summary.json` e `SUMMARY.md` em `lighthouse/reports/` (versionados). Como
  reproduzir, antes/depois e justificativas em `lighthouse/README.md`.
- Resultado final: todas as metas atingidas (Performance 92-100, A11y 100, BP 100, SEO 100). Maior fraqueza: LCP do
  Detalhe mobile (3,0 s), porque a imagem depende da resposta da API (mock com latência real) e do JS do MSW.
- Otimizações do app: `robots.txt`, `fetchpriority="high"` na imagem do Detalhe, esqueleto do Detalhe com `min-h-dvh`
  (evita CLS do rodapé). Code-splitting de rotas e `modulepreload` foram testados e descartados (pioraram a nota).
