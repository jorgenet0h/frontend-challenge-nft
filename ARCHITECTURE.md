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
