# RESEARCH — Catálogo (página inicial): busca, filtros, ordenação e paginação na URL

> Fase 1 do RPI. Só fatos sobre o código, o enunciado, o layout e o domínio, lidos na branch `solucao` (commit `73934f6`). Sem solução, plano nem recomendação. Cada fato traz `arquivo:linha`. Fatos numerados (F1...) para a fase de Plan poder citá-los.

## Quem sente a dor

- O **colecionador** (glossário: "Pessoa que navega e compra NFTs; é o usuário do sistema", `GLOSSARIO.md`, tabela de termos). No contexto **Catálogo** ele "descobre": lista, busca, filtra, ordena, pagina e olha o detalhe (`GLOSSARIO.md`, seção "1. Catálogo").
- Não há pesquisa com usuários real no repositório. Nenhuma fala de colecionador existe; o que segue em "O que essa pessoa diria" é reconstrução a partir do enunciado, e está marcado como tal.

## Em que momento ela aparece

- Na tela **Início**, cujas funcionalidades obrigatórias são "Destaques, catálogo, busca, filtros, ordenação e navegação para o NFT" (`docs/ENUNCIADO.md:36`).
- F1. Hoje a rota `/` renderiza apenas `<Placeholder title="Início" note="Catálogo, hero e blog entram na fatia 3." />` (`src/router.tsx:55-62`). Não existe nenhuma tela de catálogo.
- F2. A única entrada de busca que já chega à rota é o formulário do cabeçalho, que navega para `/` com `search: { q }` (`src/components/layout/header.tsx:60-64`); há duas variantes do campo (mobile `src/components/layout/header.tsx:232`, desktop `:244-254`, ambas `role="search"`). O valor digitado fica em estado local `query` (`header.tsx:55`), não é lido da URL.
- F3. Os links "Coleções" do rodapé apontam para `/` "até o catálogo ter filtros na URL" (`docs/DECISOES-PARA-REVISAO.md:28`, decisão 24).

## O que essa pessoa diria, com as próprias palavras

Reconstrução (NÃO é citação), derivada de `docs/ENUNCIADO.md:52-54`:

> "Se eu filtrar por coleção e preço, ir para a página 2, abrir um NFT e voltar, quero ver a mesma lista. Se eu recarregar, também. Se a lista demorar ou falhar, quero saber o que aconteceu e poder tentar de novo. Se eu digitar rápido, não quero ver o resultado da busca anterior."

## O que isso custa hoje

Sem números de usuários. O custo mensurável hoje é o estado do produto:

- F4. Não há listagem renderizada: nenhum componente chama `listNfts`/`getNftFacets` (busca em `src/`: só `src/api/endpoints.ts`, `src/mocks/*`, `src/lib/query-keys.ts`, testes). O único uso de `useQuery` no código é `src/hooks/use-cart.ts:12`.
- F5. Critérios de avaliação ligados: "Integração e estado" 15 pts, "Fidelidade visual e responsividade" 20 pts (`docs/ENUNCIADO.md:235-237`); o teste E2E 1 do enunciado cobre "Busca, filtros combinados, ordenação, paginação e restauração pelo histórico" (`docs/ENUNCIADO.md:197`) e o 12 cobre skeletons, falha e nova tentativa (`:208`).

## O que já foi tentado (se algo foi)

- F6. Existe uma change de especificação de rascunho em `openspec/changes/catalogo-busca-filtros-paginacao-url/`, descrita em `docs/DECISOES-PARA-REVISAO.md:39` como "rascunho de entrada" que a spec enxuta da Fase 2 "pode reduzir/ajustar". Esta pesquisa não a usa como fonte de fatos.
- F7. Não há código de catálogo anterior; o `docs/PROGRESSO.md:12` registra só a Fase 0 (glossário, OpenSpec, decisões 34-36).

## Ligação com a semana 5

- Contexto: **Catálogo** (`GLOSSARIO.md`, "Bounded contexts"). Termos do contexto: NFT, Edição, Coleção, Categoria, Preço de tabela, Disponibilidade, Aba, Faceta, Favorito, Versão do NFT, Evento em tempo real (`nft.updated`).
- F8. Regra de pasta do glossário: "a feature de listagem do catálogo nasce em `src/catalogo/` e só importa de `domain`, `api`, `lib` e `components/ui`"; nada de `src/catalogo/` importa de `src/compra/`. Nenhuma das duas pastas existe hoje (`src/` contém: `api auth components domain hooks lib mocks realtime routes test`).
- F9. Definições de domínio relevantes (`GLOSSARIO.md`): **Aba** = "Recorte rápido da listagem: Todos, Novos lançamentos ou Em alta"; **Faceta** = "Opções de filtro derivadas do catálogo (coleções, categorias, menor e maior preço)"; **Disponibilidade** = "ao menos uma edição com unidades disponíveis"; **Versão do NFT** = contador que sobe a cada alteração de preço ou disponibilidade.

---

## Requisitos do enunciado que incidem sobre o tema

- F10. "Busca, filtros, ordenação e paginação devem compor o estado da URL e sobreviver a refresh e navegação pelo histórico." (`docs/ENUNCIADO.md:52`)
- F11. "Filtros devem ser combináveis; mudança de filtro deve reiniciar a paginação." (`docs/ENUNCIADO.md:53`)
- F12. "As consultas devem refletir os parâmetros enviados à API, com tratamento de resultados vazios, falhas e respostas fora de ordem." (`docs/ENUNCIADO.md:54`)
- F13. Stack: TanStack Router nas rotas e "parâmetros de busca"; TanStack Query nas consultas; "As chamadas REST devem passar pelo Axios." (`docs/ENUNCIADO.md:90`). Itens obrigatórios: "estados de carregamento, vazio, erro, sucesso e atualização em segundo plano", "cancelamento ou descarte de respostas obsoletas", "isolamento dos dados ... pelos parâmetros da consulta" (`docs/ENUNCIADO.md:95,97,98`).
- F14. "A política de cache, retries e sincronização deve ser documentada." (`docs/ENUNCIADO.md:102`); "Registre ... decisões de UX e eventuais desvios do Figma em `ARCHITECTURE.md`" (`docs/ENUNCIADO.md:258`).
- F15. UI: "skeletons com shimmer effect" no catálogo, preservando dimensões para evitar deslocamento de layout e respeitando movimento reduzido (`docs/ENUNCIADO.md:179`); larguras a avaliar: 390, 768 e 1440 px (`:177`); navegação por teclado e foco visível, "feedback acessível para mutations e alterações em tempo real" (`:182-188`).
- F16. Mocks: "Disponibilize fixtures com variedade suficiente para exercitar filtros e paginação" e cenários determinísticos de "sucesso e resultado vazio", "latência variável e respostas fora de ordem", "falhas de conexão e respostas HTTP 4xx/5xx" (`docs/ENUNCIADO.md:133-137`). Componentes, hooks e cliente Axios "não devem conter respostas fictícias" (`:125`).
- F17. Tempo real: `nft.updated` deve "Atualizar preço e disponibilidade no catálogo, detalhe e carrinho" (`docs/ENUNCIADO.md:157`).
- F18. Teste E2E: "Execute os fluxos principais em Chromium, nos viewports desktop e mobile. Inclua regressão visual de início..." (`docs/ENUNCIADO.md:210`). Lighthouse audita início e detalhe com metas Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90 (`:218-225`).
- F19. O enunciado manda NFTs/favoritos/carrinho a fatias; favoritos "devem persistir para o usuário autenticado" (`docs/ENUNCIADO.md:56`) — fora do escopo desta pesquisa, mas `getFavorites/addFavorite/removeFavorite` existem na API (`src/api/endpoints.ts:59-64`).

## Contrato da API de listagem

- F20. Endpoint: `GET /api/nfts` (`src/mocks/handlers.ts:162`); `GET /api/nfts/facets` (`:161`, registrado antes de `/nfts/:id` em `:167`); `GET /api/nfts/:id` (`:167`). Todos públicos (`pub`, sem auth).
- F21. Parâmetros aceitos (`nftListQuerySchema`, `src/domain/schemas.ts:185-196`):
  - `q`: string, `.trim().optional()` (`:186`)
  - `collection`: string opcional (`:187`)
  - `category`: string opcional (`:188`)
  - `minPrice`, `maxPrice`: `ethString` opcional (`:189-190`); `ethString` = `/^\d+(\.\d{1,18})?$/` (`:5`)
  - `availability`: enum `all | available`, default `all` (`:191`)
  - `tab`: enum `all | new | trending`, default `all` (`:192`, `nftTabSchema` `:183`)
  - `sort`: enum `recent | price-asc | price-desc | name`, default `recent` (`:193`, `nftSortSchema` `:182`)
  - `page`: `z.coerce.number().int().min(1)`, default 1 (`:194`)
  - `pageSize`: `z.coerce.number().int().min(1).max(48)`, default 12 (`:195`)
- F22. Tipos derivados: `NftListQuery = z.output<...>` (todos os defaults preenchidos, `:197`) e `NftListParams = z.input<...>` (opcionais, `:198`).
- F23. Formato da resposta (`nftListResponseSchema`, `src/domain/schemas.ts:200-208`): `items: Nft[]`, `total`, `page`, `pageSize`, `totalPages` e `query` (eco dos parâmetros). O comentário do próprio schema diz: "Eco dos parâmetros recebidos: a UI descarta respostas obsoletas comparando com os atuais." (`:206`). A paginação é por **número de página** (page/pageSize/total/totalPages), não por cursor.
- F24. O eco `query` contém o objeto já parseado, ou seja, com defaults aplicados (`src/mocks/engine.ts:233` devolve `query: q`; o handler faz `validation(nftListQuerySchema, raw)`, `src/mocks/handlers.ts:163-165`). O teste confirma: `listNfts({ page: 2, sort: 'price-asc', q: 'nomad' })` devolve `query` com `pageSize: 12` mesmo sem ter sido enviado (`src/api/contracts.test.ts:69-70`).
- F25. Formato do item `Nft` (`src/domain/schemas.ts:162-180`): `id`, `name`, `number`, `collection`, `category`, `image`, `description`, `priceEth`, `oldPriceEth` (nulo), `attributes[]`, `editions[]` (`id,label,supply,available`, `:154-159`), `maxPerOrder`, `version`, `listedAt`, `trending`, `isNew`.
- F26. Facetas (`nftFacetsSchema`, `src/domain/schemas.ts:211-216`): `collections[]`, `categories[]`, `minPriceEth`, `maxPriceEth`. Calculadas sobre **todos** os NFTs do banco, ordenadas alfabeticamente, sem contagem por valor e sem considerar filtros ativos (`src/mocks/engine.ts:247-257`). Preço mínimo/máximo vira `0` quando o banco está vazio (`:249-250` região: `prices.length ? ... : 0n`).
- F27. Cliente: `listNfts(params, o?)` chama `http.get('/nfts', { ...o, params: cleanParams(params) })` e valida com `nftListResponseSchema.parse` (`src/api/endpoints.ts:51-52`); `cleanParams` remove chaves `undefined` e `''` (`:48-50`). `getNftFacets` em `:53-54`. Ambas aceitam `RequestOptions { signal?: AbortSignal }` (`:33-35`).
- F28. O cliente Axios é único (`src/api/client.ts:8-12`): `baseURL = VITE_API_URL || '/api'`, `timeout = VITE_HTTP_TIMEOUT_MS || 10_000` ms; injeta `Authorization: Bearer` quando há token (`:14-18`). O interceptor de resposta normaliza erros em `ApiError` (`:20-30`).
- F29. Normalização de erro (`src/api/errors.ts:34-50`): cancelamento (`axios.isCancel`) passa intacto (`:35`); resposta com corpo `{error:{code,message,...}}` vira `ApiError(code, ...)` com `status` (`:38-42`); corpo inesperado vira `SERVER_ERROR` (`:43`); `ECONNABORTED`/`ETIMEDOUT` viram `TIMEOUT` (`:45-47`); sem resposta vira `NETWORK_ERROR` (`:48`). `ApiError` tem `code`, `status`, `fields`, `details` (`:4-23`).
- F30. Erros de listagem observáveis: parâmetro inválido responde **422 `VALIDATION_ERROR`** com `fields` por campo (`src/mocks/handlers.ts:41-50`); o teste usa `page: 0` e espera `code === 'VALIDATION_ERROR'` e `fields` com `page` (`src/api/contracts.test.ts:91-94`). O handler passa os parâmetros crus da URL (`Object.fromEntries(searchParams)`, `handlers.ts:163`), então `sort=xyz` ou `pageSize=49` também cairiam em 422; não há teste para esses casos.
- F31. Página além do total NÃO gera erro: `start = (page-1)*pageSize` e `items.slice(...)` devolvem lista vazia com `page` ecoada e `totalPages` real (`src/mocks/engine.ts:231-238`). Sem teste cobrindo isso.
- F32. `totalPages = Math.max(1, ceil(total/pageSize))`; com catálogo vazio `total=0`, `totalPages=1`, `items=[]` (`src/mocks/engine.ts:229-230`; teste `src/mocks/orders.test.ts:154-161`).

## Regras de filtragem e ordenação no servidor simulado (`src/mocks/engine.ts:209-241`)

- F33. Busca `q`: normaliza removendo acentos e caixa (`normalize`, `:207`) e testa `includes` sobre a concatenação `name + number + collection + attributes` (`:211-214`). Não busca em `category` nem `description`. O número entra como inteiro sem zeros à esquerda (`n.number`), então "42" casa, mas "042" não.
- F34. `collection` e `category`: igualdade exata, **um único valor** cada (`:216-217`); não há multi-seleção no contrato.
- F35. `minPrice`/`maxPrice`: comparação em bigint via `parseEth`, inclusiva nos dois extremos (`:218-219`).
- F36. `availability=available`: mantém NFTs com ao menos uma edição com `available > 0` (`:220`).
- F37. `tab=new` filtra `isNew`; `tab=trending` filtra `trending` (`:221-222`). Os filtros são todos aplicados em conjunto (AND); filtros e aba compõem.
- F38. Ordenações (`:224-232`): `price-asc`/`price-desc` por preço em wei; `name` por `localeCompare` e depois `number`; qualquer outro (`recent`) por `listedAt` decrescente. Empates de preço mantêm ordem de entrada (retorna 0).
- F39. Ordem: filtros primeiro, depois ordenação, depois recorte da página (`:209-238`).

## Fixtures (dados de teste)

- F40. `NFT_COUNT = 48` (`src/mocks/fixtures.ts:115`). Com `pageSize` 12 resultam 4 páginas (`src/api/contracts.test.ts:73-75`), igual ao "1 2 3 4" do Figma.
- F41. Os 8 primeiros NFTs vêm do layout, nome, número, coleção, preço e atributos fixos (`src/api/contracts.test.ts:47-57`: Emerald Ape #042 1.19; Sage Nomad #009 1.69; Neon Vessel #552 1.99 com antigo 2.29; Cosmic Bloom #118 1.29; Violet Nomad #314 1.39; Ivory Baron #088 1.79; Golden Beat #207 0.99; Golden Signal #160 0.39). Há 10 entradas `BASE` no arquivo (`src/mocks/fixtures.ts`, contagem de `name:` nas linhas 60-108).
- F42. Coleções geradas: `Kurio Apes, Nomads, Vessels, Blooms, Barons, Golden Series` (6, `fixtures.ts:110`); categorias: `Arte, Colecionáveis, Música, Fotografia, Esportes` (5, `:111`). A distribuição do 11º NFT em diante é cíclica por índice (`COLLECTIONS[i % 6]`, `CATEGORIES[i % 5]`, `:147,151`).
- F43. Preço dos gerados: `centisToEth(19 + ((i*37) % 260))`, ou seja, entre 0.19 e 2.78 ETH (`fixtures.ts:149` e `:133-135`); `oldPriceEth` presente quando `i % 6 === 0` (`:150`).
- F44. `isNew = i < 16` (16 NFTs), `trending = i % 3 === 0` (16 NFTs) (`fixtures.ts:186-187`). `listedAt` decresce 1 h por índice a partir de `SEED_TIME = 2026-01-01` (`:185`, `:4`), então a ordenação `recent` coincide com a ordem do índice.
- F45. Disponibilidade: os 8 primeiros abertos; a partir do índice 8, `i % 5 === 0` zera a edição 1/1, `i % 7 === 0` zera a 1/10, e os índices 20 e 33 esgotam as três edições (`fixtures.ts:158-170`) — há NFTs totalmente indisponíveis para exercitar `availability=available`.
- F46. Imagens: os 8 primeiros usam PNG em `/nfts/<slug>-<numero>.png`; os demais, SVG de placeholder determinístico em data-URI (`fixtures.ts:171`, `placeholderImage` `:121-132`). Só 4 artes distintas existem no Figma (`ARCHITECTURE.md:9`).
- F47. No cenário `empty` o banco é semeado com `nfts: []` (`src/mocks/db.ts:91`). O banco é persistido e só re-semeia quando a semente muda para/de `empty` (`src/mocks/db.ts:123-124`; `src/mocks/control.ts:30-35`).

## Cenários do servidor simulado que afetam o catálogo

Os 14 nomes estão em `src/mocks/scenarios.ts:2-17`. O que age sobre `GET /nfts`:

- F48. `default`: latência fixa de 120 ms (`scenarios.ts:118-119`).
- F49. `empty`: catálogo vazio (F47); latência de 120 ms (`scenarios.ts:50`).
- F50. `slow`: 2500 ms em toda resposta (`scenarios.ts:109-110`).
- F51. `variable-latency`: 100 a 1800 ms, derivada de `mulberry32(seedFromString(`${nome}:${índice}`))`, reproduzível (`scenarios.ts:111-114`); o índice é o contador global de requisições do runtime (`src/mocks/runtime.ts:80-82`).
- F52. `out-of-order`: **só a listagem do catálogo** alterna 1200 ms (índice par) e 80 ms (índice ímpar); outras rotas ficam em 100 ms (`scenarios.ts:115-117`). "Listagem do catálogo" = `GET` com pathname terminando em `/api/nfts` (`src/mocks/handlers.ts:76`), ou seja, **`/api/nfts/facets` e `/api/nfts/:id` não alternam**. O índice conta todas as requisições (inclusive facetas, sessão), então qual consulta fica lenta depende da ordem em que as requisições saem desde o último `setScenario`/`reset` (`runtime.ts:52-59` zera `requestIndex`).
- F53. `offline`: toda requisição falha na rede (`HttpResponse.error()`), vira `NETWORK_ERROR`, `status` nulo (`handlers.ts:91`; teste `src/mocks/orders.test.ts:163-167`).
- F54. `server-error`: 500 `SERVER_ERROR` em tudo menos autenticação (`handlers.ts:92-93`; teste `orders.test.ts:169-173`).
- F55. `flaky`: requisições de índice 0, 3, 6... respondem 503 `TRANSIENT_ERROR` (`handlers.ts:94-96`; `scenarios.ts:33`). Teste: a 1ª falha e a seguinte passa com `total` 48 (`orders.test.ts:175-181`). Atenção: o índice é global, não por rota (F52).
- F56. Falhas programadas pontuais: `mockControl.failNext(kind, { match, method })` com `kind` = `'network' | 'timeout' | número HTTP` (`src/mocks/runtime.ts:6,69-71`; `control.ts:45`); o teste usa `failNext(500, { match: '/nfts' })` seguida de uma chamada que passa (`orders.test.ts:243-246`). `timeout` faz a requisição esperar indefinidamente (`handlers.ts:85-88`), o que só termina pelo `timeout` do Axios (F28) ou por cancelamento.
- F57. Escala de latência: `latencyScale` multiplica a espera (`handlers.ts:79`); `mockControl.setLatencyScale` (`control.ts:54`). O mock expõe tudo em `window.__mock` (`control.ts:62-66`; `src/mocks/browser.ts`).
- F58. Seleção de cenário no navegador: `?scenario=<nome>` e `?reset=1` na URL, valor lembrado em `localStorage` (`kurio.mockscenario`) e mocks ativos só com `VITE_MOCKS=on` (`src/mocks/browser.ts:1-2,9,18-27`; `control.ts:16`). Fato: `scenario` e `reset` são parâmetros de busca lidos de `location` por `browser.ts` antes de o roteador existir (`src/main.tsx:7-8`); o validador da rota `/` hoje só conhece `q` (F63).
- F59. Cenários de sessão/compra (`session-expired`, `register-conflict`, `price-changed-on-checkout`, `sold-out-on-checkout`, `order-timeout`, `payment-declined`) não alteram `GET /nfts` (`handlers.ts:71-103`); `sessionExpiry` só se aplica a rotas com `auth` (`handlers.ts:98-101`) e as de NFT são públicas (F20).
- F60. A resposta do servidor é montada a partir do estado atual do banco; `mutateNft` é a "ÚNICA porta de mutação de NFT: incrementa versão, persiste e publica `nft.updated`" (`src/mocks/engine.ts`, comentário em `mutateNft`), exposta como `mockControl.changeNft` (`control.ts:49`). Portanto o conteúdo de uma mesma consulta pode mudar entre duas chamadas (atualização em segundo plano).

## Roteador (TanStack Router): como os search params são validados hoje

- F61. Rotas definidas por código, sem geração de arquivos (`src/router.tsx:10`); criação em `createAppRouter(history?)` com `defaultPreload: 'intent'` e `scrollRestoration: true` (`:116-124`).
- F62. A rota raiz valida **globalmente** `auth` (via `parseAuthMode`) e `redirect` (via `sanitizeRedirect`) (`src/router.tsx:27-39`; `AuthSearch` `:27-30`). Valem em qualquer rota (comentário `:26`). Esses dois parâmetros também ficam na URL da página inicial (ex.: `?auth=login&redirect=...`, `requireSession` `:42-48`).
- F63. A rota `/` valida **apenas `q`**: `typeof search.q === 'string' && search.q.trim() ? search.q : undefined` (`src/router.tsx:58-60`). A interface `HomeSearch` só tem `q?: string`, com o comentário "a fatia do catálogo estende (filtros, ordenação, página)" (`:50-53`). Não há `collection`, `category`, `minPrice`, `maxPrice`, `availability`, `tab`, `sort`, `page`.
- F64. O validador é uma função manual (não usa o schema Zod `nftListQuerySchema`). `src/lib/safe-redirect.ts` contém os parsers existentes `parseAuthMode`/`sanitizeRedirect` (com testes em `src/lib/safe-redirect.test.ts`).
- F65. Existem 7 rotas filhas: `/`, `/nft/$id`, `/cart`, `/checkout`, `/profile`, `/wallets`, `/styleguide` (`src/router.tsx:55-114`). `/nft/$id` é placeholder (`:64-71`); `/checkout`, `/profile` e `/wallets` usam `beforeLoad: requireSession` (`:82,89,96`); `/` e `/nft/$id` são públicas. A rota raiz tem `notFoundComponent: NotFound` (`:38`).
- F66. Não há `loader`, `loaderDeps` nem integração entre o roteador e o QueryClient (o `router` é criado sem `context`; `src/router.tsx:116-123`). `App` recebe `router` e `queryClient` injetáveis para testes (`src/App.tsx:9-16`); o único teste de UI que cria o roteador usa `createAppRouter(createMemoryHistory({ initialEntries: [path] }))` (`src/auth/auth-ui.test.tsx:10-15`).
- F67. Tipos do roteador registrados em `declare module` (`src/router.tsx:128-132`), então `search` das navegações é tipado a partir de `AuthSearch & HomeSearch`.
- F68. O cabeçalho navega com `navigate({ to: '/', search: { q: q || undefined } })` (`src/components/layout/header.tsx:63`) — substitui os demais parâmetros de busca (não os preserva).
- F69. Parâmetros de URL lidos fora do roteador: `scenario` e `reset` (F58).

## TanStack Query: configuração e chaves existentes

- F70. `QueryClient` único em `src/lib/query-client.ts:4-8`: `staleTime: 30_000`, `retry: 1`, `refetchOnWindowFocus: false`. Não define `gcTime`, `refetchOnReconnect`, `retryDelay`, `networkMode` nem `placeholderData` (valores padrão da biblioteca).
- F71. `QueryClientProvider` na raiz do app (`src/App.tsx:19-29`), acima de `SessionProvider`, `ToastProvider`, `TooltipProvider` e `RouterProvider`.
- F72. Fábrica de chaves (`src/lib/query-keys.ts:5-12`): `nfts.all = ['nfts']`, `nfts.list(params) = ['nfts','list',params]` (recebe `NftListParams`, entrada com opcionais), `nfts.detail(id)`, `nfts.facets() = ['nfts','facets']`. Dados privados levam `userId` e a raiz em `PRIVATE_ROOTS` (`:19-26`); as chaves de `nfts` são **públicas** (não estão em `PRIVATE_ROOTS`), então logout/troca de usuário não as removem (`src/auth/session-effects.ts:25-35` usa `isPrivateKey`).
- F73. `queryKeys.nfts.list` recebe `params` como objeto bruto; chaves do Query comparam objetos por valor estrutural independentemente da ordem das propriedades, mas `{}` e `{page: 1}` são chaves diferentes (comportamento da biblioteca; as duas chamadas pedem o mesmo recurso porque o servidor aplica defaults, F24).
- F74. As consultas do Query recebem `signal` por `RequestOptions` (F27); nenhum código existente de catálogo passa `signal` (não há consumidores).
- F75. O mecanismo de tempo real já entrega eventos `nft.updated` em `src/realtime/socket.ts:8,18,55` (callback `onNftUpdated`) e há um `EventGate` (`src/realtime/event-gate.ts:10`); nenhum arquivo fora de `src/realtime/` os usa (busca por `onNftUpdated|EventGate` só encontra `src/realtime/*`). Ou seja, nada hoje invalida ou atualiza `['nfts', ...]` quando chega `nft.updated`.
- F76. Único hook de dados existente é `src/hooks/use-cart.ts` (`useQuery` em `:12`, `useQueryClient` em `:35`), servindo como referência de estilo do repositório; não há `useInfiniteQuery`, `keepPreviousData` nem `placeholderData` em nenhum arquivo (busca em `src/`).

## Componentes de UI já existentes (`src/components/ui/`)

Arquivos: `badge button card checkbox dialog dropdown-menu input label pagination radio-group select sheet skeleton tabs toast tooltip unavailable` (+ `ui.test.tsx`). Páginas: só `src/routes/placeholder.tsx` e `src/routes/styleguide.tsx`.

- F77. **Pagination** (`src/components/ui/pagination.tsx:4-52`): props `page` (base 1), `pageCount`, `onPageChange(page)`, `className`. Retorna `null` se `pageCount <= 1` (`:17`). Renderiza `<nav aria-label="Paginação">` com um botão por página (`aria-label="Página N"`, `aria-current="page"` na atual, `:31-34`), mais "Página anterior" só se `page > 1` e "Próxima página" só se `page < pageCount` (`:22-28,42-48`). Mostra **todas** as páginas (`Array.from({length: pageCount})`, `:18`), sem reticências; alinhado à direita (`justify-end`, `:20`). Botões são `<button>`, não links (`:24,31,44`). Clique na página atual não chama `onPageChange` (`:36`). Não há teste de Pagination em `ui.test.tsx`.
- F78. **Skeleton** (`src/components/ui/skeleton.tsx:9-21`): `div` com `aria-hidden="true"`, classe `animate-shimmer`, gradiente com `--color-surface`/`--color-surface-strong`, `motion-reduce:animate-none`; dimensões vêm do `className`. Teste em `src/components/ui/ui.test.tsx:8-10`.
- F79. **Tabs** (`src/components/ui/tabs.tsx:5-35`): wrapper do Radix (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`); `TabsTrigger` tem estilo ativo com borda inferior `primary` e texto `accent` (`:24-25`). Seu uso de referência no styleguide: abas "Todos os NFTs / Novos lançamentos / Em alta" com `defaultValue="todos"` (`src/routes/styleguide.tsx:185-190`) — valores "todos/novos/alta" diferem dos valores do contrato (`all/new/trending`, F21).
- F80. **Select** (`src/components/ui/select.tsx:6-…`): wrapper do Radix (`Select`, `SelectGroup`, `SelectValue`, `SelectTrigger` com ícone `ChevronDown` e altura `h-10`, `SelectContent`, `SelectItem`); uso de referência no styleguide (`styleguide.tsx:129-138`).
- F81. Existem também `Input`, `Checkbox`, `RadioGroup`, `Label`, `Badge`, `Card`, `Sheet` (drawer, usado pelo menu mobile), `Dialog`, `DropdownMenu`, `Toast`, `Tooltip`, `Button` e `unavailable.tsx` (feedback de ações fora de escopo; `useUnavailable` usado em `header.tsx:54`). `Badge` e `Card` são candidatos naturais do card do Figma, mas nenhum card de NFT existe.
- F82. NÃO existe: componente de card de NFT, grade de listagem, estado vazio, estado de erro com "tentar de novo", indicador de atualização em segundo plano, slider de faixa de preço, barra lateral de filtros, painel de filtros mobile, chips de filtros ativos, hero/destaques, `NFT em destaque`. (Busca em `src/components`, `src/routes`.)
- F83. Estado de tema: tokens como `text-accent`, `border-primary`, `bg-surface`, `border-line` já existem (usados em `pagination.tsx`, `tabs.tsx`); o rodapé e o cabeçalho existem em `src/components/layout/`.

## O que o Figma mostra (descrição visual)

Fontes: `docs/figma/desktop-inicio.png` (2880x7336, 2x; 1440 px de largura) e `docs/figma/mobile-inicio.png` (828x1792, 2x; 414 px). Recortes lidos; não existe versão 768 px (tablet) no Figma.

**Desktop**
- F84. Coluna lateral esquerda de filtros, em cartão escuro, com três grupos: (a) **"Coleções"** com 9 itens e contagens: Arte digital (33), Fotografia (12), Música (65), Arte 3D (39), Colecionáveis (23), Generativa (17), Jogos (19), Assinaturas (13), Utilidade (18); (b) **"Faixa de preço"**: slider de dois marcadores, texto "Preço: 0,02 - 12,30 ETH" e botão **"Aplicar"**; (c) **"Rede"** com Ethereum (119), Polygon (78), Solana (86). Abaixo, um cartão **"NFT em destaque / OFERTA LIMITADA"** com a arte do macaco com chapéu.
- F85. Acima da grade: **abas** "Todos os NFTs" (ativa, sublinhada), "Novos lançamentos", "Em alta" à esquerda, e à direita o seletor **"Ordenar por: Listados recentemente"** com chevron. As demais opções de ordenação não aparecem desenhadas (só o valor "Listados recentemente").
- F86. Grade de **3 colunas**; cada card tem a arte em tile escuro, nome com número ("Emerald Ape #042") e preço em ETH em destaque; Neon Vessel #552 mostra o preço antigo ao lado do atual ("1.99 ETH 2.29 ETH", o antigo em cor apagada, sem tachado visível no recorte). O recorte desktop mostra 9 cards em três linhas (1ª linha: Emerald Ape, Sage Nomad, Neon Vessel; 2ª: Cosmic Bloom, Violet Nomad, Ivory Baron; 3ª: Golden Beat, um card sem legenda, Golden Signal #160) — a terceira linha tem um card central sem título/preço.
- F87. **Paginação** abaixo da grade, alinhada à direita: botões "1" (ativo, preenchido), "2", "3", "4" e um chevron ">" (próxima). Sem "anterior" na página 1 e sem reticências.
- F88. Não há campo de busca dentro da seção do catálogo no desktop; a busca fica no cabeçalho. O nome do contrato "Coleções" no Figma lista nomes que parecem **categorias** (Arte digital, Fotografia, Música...), enquanto a API tem `collection` (Kurio Apes, Nomads...) e `category` (Arte, Colecionáveis...) separados (F42).
- F89. O Figma desktop mostra um filtro **"Rede"** (Ethereum, Polygon, Solana); o contrato de listagem **não tem parâmetro de rede** (F21), e `networkSchema` é `ethereum | polygon | base` (`schemas.ts:6`), sem Solana.
- F90. O Figma não desenha filtros de "disponibilidade" nem estados de carregamento, vazio ou erro (enunciado: "Estados não desenhados devem seguir o mesmo padrão visual", `docs/ENUNCIADO.md:11`).

**Mobile**
- F91. Topo: barra de busca com ícone e placeholder **"Explorar coleções"**, e ao lado um **botão quadrado de filtros** (ícone de controles) com o destaque da cor primária. Em seguida, o hero ("Bem-vindo à Kurio / SEJA DONO DA CULTURA DIGITAL / EXPLORAR"). Abaixo, as mesmas três **abas** em linha ("Todos os NFTs" ativa, "Novos lançamentos", "Em alta"). A grade é de **2 colunas** com cards de alturas alternadas (a 2ª coluna começa mais abaixo, estilo masonry/escalonado); o card tem ícone de coração (favorito) no canto e um selo "RARO" em um deles. Navegação inferior com botão central.
- F92. O frame mobile cortado em 1792 px mostra só os 4 primeiros cards; a paginação, o seletor de ordenação e o conteúdo do painel de filtros **não aparecem** no frame mobile. A marca "…2" parcialmente visível sob a navegação inferior (`mobile-inicio.png`, rodapé do recorte) não é legível.
- F93. `ARCHITECTURE.md:11` registra que o botão de filtros mobile e a navegação inferior "ficam para as fatias do catálogo/a11y"; o cabeçalho atual mobile usa logo, carrinho e menu (Sheet) mais a barra "Explorar coleções".

## Testes existentes que tocam o catálogo

- F94. Vitest (`npm run test` = `vitest run`, `package.json:13`). Testes de contrato do catálogo em `src/api/contracts.test.ts:46-95`: 48 NFTs e primeiros 8 do layout; 4 páginas e eco de `query`; combinação `collection`+`maxPrice`; ordenação `price-desc` com `pageSize: 48`; detalhe, facetas e 404 `NFT_NOT_FOUND`; validação com `page: 0`. Testes de cenários (`empty`, `offline`, `server-error`, `flaky`, `failNext`) em `src/mocks/orders.test.ts:153-250`.
- F95. **Não existe teste do cenário `out-of-order`** ou `slow`/`variable-latency` para `/nfts` (busca em `src/**/*.test.*`). Não há teste de `q` com acento, de `tab`, de `availability` nem de página fora do intervalo.
- F96. Playwright está em `devDependencies` (`package.json:41`) e há o script `test:e2e` (`:15`), mas não existe `playwright.config.*`, nem pasta `e2e/` ou `tests/` (verificado na raiz). O teste E2E nº 1 do enunciado (F5) não existe ainda.
- F97. Infra de teste: `src/test/server.ts`, `src/test/setup.ts`, `src/test/helpers.ts`; teste de UI de referência com roteador em memória: `src/auth/auth-ui.test.tsx:10-15`.

## O que NÃO existe ainda (resumo)

- Tela de catálogo, componentes de card/grade/filtros, hooks de consulta ao catálogo, uso de `useQuery` para `nfts` (F4, F82).
- Validação de search params do catálogo na rota `/` além de `q` (F63).
- Integração entre eventos `nft.updated` e o cache de `nfts` (F75).
- Pasta `src/catalogo/` (F8).
- Teste de UI do catálogo; testes E2E e `playwright.config` (F96); testes do cenário `out-of-order` (F95).
- Documentação de política de cache/retries/sincronização exigida pelo enunciado (F14): `ARCHITECTURE.md` hoje tem só notas de assets/Figma/mobile (linhas 9 e 11 citadas) sobre o catálogo.

---

## Lacunas e perguntas em aberto (fatos que faltam)

1. **Frases reais do colecionador.** Não há citação, entrevista ou métrica de uso; a seção "O que essa pessoa diria" é reconstrução do enunciado.
2. **Tipo da página inicial.** O enunciado pede "Destaques, catálogo, busca, filtros..." (`ENUNCIADO.md:36`); o Figma mostra hero, "NFT em destaque", blog/seções "Lançamentos gêneses". Não está decidido neste repositório se o escopo desta feature inclui hero/destaque ou só o catálogo (o placeholder cita "Catálogo, hero e blog entram na fatia 3", `router.tsx:61`).
3. **Faceta "Coleções" do Figma vs. contrato.** O Figma lista 9 nomes com contagens (Arte digital, Fotografia, Música...) que se parecem com `category` na API; a API tem `collection` e `category` separados e a faceta devolve só nomes, **sem contagem** (F26, F84, F88). Não se sabe qual dos dois campos o grupo "Coleções" do Figma representa nem de onde viriam as contagens.
4. **Filtro "Rede" do Figma** não tem parâmetro no contrato nem dado `network` no `Nft` (F89); "Solana" não existe em `networkSchema`.
5. **Faixa de preço.** Figma: 0,02–12,30 ETH; fixtures: preços de 0.19 a ~2.78 (F43); `getNftFacets` devolve `minPriceEth/maxPriceEth` calculados do banco (valores reais não medidos aqui). O Figma tem botão "Aplicar" (F84), mas o enunciado não diz se o intervalo é aplicado ao soltar, ao digitar ou ao clicar.
6. **Opções do seletor "Ordenar por".** O Figma mostra apenas "Listados recentemente"; a API aceita `recent | price-asc | price-desc | name` (F21). Os rótulos em português das outras três não estão em nenhum documento.
7. **Disponibilidade na UI.** `availability=available` existe no contrato e a fixture tem NFTs esgotados (F36, F45), mas o Figma não desenha esse filtro nem como um NFT esgotado aparece no card.
8. **Mobile.** Conteúdo do painel de filtros mobile, posição da ordenação e da paginação no mobile não aparecem no frame (F92); não há frame tablet (768 px, F15).
9. **Comportamento da busca.** `q` é aplicado como texto simples sobre nome+número+coleção+atributos (F33). Não está definido: debounce, se o campo do cabeçalho deve refletir `q` da URL ao carregar (`header.tsx:55` inicia vazio), nem o que acontece com `q` de 1 caractere. Também: o cabeçalho substitui os demais parâmetros da URL ao buscar (F68), o que o enunciado não esclarece se é intencional (reinício da paginação por "mudança de filtro", `ENUNCIADO.md:53`, sugere que sim para `page`, mas não para os outros filtros).
10. **Tamanho de página.** O default da API é 12 (`schemas.ts:195`), o contrato aceita até 48; o Figma desktop mostra 9 cards visíveis por página (F86) e paginação 1–4. Não há decisão registrada sobre `pageSize` na UI (e 48/9 ≠ 4 páginas).
11. **Respostas fora de ordem.** O cenário `out-of-order` só atrasa a listagem alternando 1200/80 ms conforme um índice global de requisições (F52); não se sabe, sem execução, qual requisição real do catálogo cairá em cada índice (facetas, sessão e outras consomem o mesmo contador). O que acontece com `signal` já aceito por `listNfts` não foi exercitado em nenhum teste (F74, F95).
12. **Parâmetros inválidos na URL.** O servidor responde 422 para valores fora do schema (F30), mas o roteador hoje não valida nada além de `q` (F63). Não há fato registrado sobre o que a página deve mostrar quando a URL traz `page=0`, `sort=xyz`, `pageSize=999` ou `minPrice > maxPrice` (este último nem é validado pelo schema: `schemas.ts:189-190`; o servidor devolve lista vazia, F35).
13. **Página fora do intervalo.** O servidor devolve `items: []` com `totalPages` real (F31); o Pagination esconde-se com `pageCount <= 1` (F77); não há regra documentada do que fazer quando `page > totalPages`.
14. **Estado vazio.** O cenário `empty` e filtros sem resultado têm o mesmo formato de resposta (`total: 0`, `totalPages: 1`, F32). Não há texto/arte de "vazio" no Figma nem no repositório (F82, F90), e o enunciado não distingue "catálogo vazio" de "filtros sem resultado".
15. **Atualização em segundo plano.** Hoje o `QueryClient` tem `staleTime` de 30 s e `refetchOnWindowFocus: false` (F70); o enunciado exige "atualização em segundo plano" (F13) mas não define quando ela ocorre nem como é sinalizada; também não se sabe se `nft.updated` deve atualizar itens da lista em cache ou invalidar a consulta (F75, F17).
16. **Chaves de cache de listagem.** `queryKeys.nfts.list(params)` recebe os parâmetros de entrada sem normalização (F72-F73); não está registrado se `{}` e os defaults explícitos devem ser a mesma chave.
17. **`scenario`/`reset` na URL.** São lidos de `location` pelo bootstrap dos mocks (F58) e coexistem com os params da página inicial; o fato de a rota `/` descartá-los (F63) não foi verificado em execução.
18. **Medição de desempenho/regressão visual.** Não há baseline de regressão visual nem relatório Lighthouse no repositório para início (F18, F96).
19. **Acessibilidade das abas e do Pagination.** `Pagination` usa `<button>` e `aria-current` (F77); Tabs é o Radix (papel `tablist`). Não há decisão sobre se abas/paginação devem ser links navegáveis (histórico do navegador) ou controles de estado; o enunciado só exige que sobrevivam a refresh e histórico (F10).
20. **Fatos de ambiente.** Esta pesquisa não executou o app no navegador nem o Vitest; fatos de runtime (valores reais de `minPriceEth/maxPriceEth`, ordem de chegada no `out-of-order`) vêm só da leitura do código.
