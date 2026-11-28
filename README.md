# Kurio: marketplace de NFTs

SPA de marketplace de NFTs (desafio frontend, marca Kurio) com catálogo, detalhe, carrinho com cupom, checkout com pedido idempotente, perfil, carteiras e tempo real. Toda a API REST e o Socket.IO são simulados na camada de rede com MSW 2 (`@mswjs/socket.io-binding`), então o projeto roda sem backend.
n**Demo publicada (Vercel, mocks ligados):** https://frontend-challenge-nft-ten.vercel.app  
**Repositório:** https://github.com/jorgenet0h/frontend-challenge-nft

Stack: React 19, TypeScript 7, Vite 8, TanStack Router e Query, Axios, Tailwind 4, Radix, zod, react-hook-form, socket.io-client, MSW. Testes: Vitest e Playwright. Auditoria: Lighthouse.

## Setup

Requisitos: Node >= 22 (desenvolvido em Node 24) e npm.

```bash
npm ci
npx playwright install chromium   # só para os testes E2E
npm run dev                       # http://localhost:5173, com mocks
```

Os scripts usam `cross-env` e funcionam em Windows, macOS e Linux. A auditoria Lighthouse usa o Chrome instalado no sistema (ou `CHROME_PATH`).

### Variáveis de ambiente

Copie `.env.example` para `.env.local` se quiser alterar (`.env.local` não é versionado). Os scripts `dev`, `build` e o E2E já definem `VITE_MOCKS=on`.

| Variável | Padrão | Efeito |
|---|---|---|
| `VITE_MOCKS` | `on` nos scripts | `on` liga o MSW (REST e Socket.IO simulados) antes do app carregar, inclusive no build de demonstração. Sem ele o app chama `VITE_API_URL` de verdade (`npm run dev:real`). |
| `VITE_HTTP_TIMEOUT_MS` | `10000` | Timeout do Axios em ms (gera o erro `TIMEOUT`). |
| `VITE_API_URL` | `/api` | Base da API quando não há mocks. |

## Credenciais fictícias e cupons

| Usuário | E-mail | Senha | Dados |
|---|---|---|---|
| Ana | `ana@example.com` | `Senha@123` | 1 carteira cadastrada e 2 favoritos |
| Bruno | `bruno@example.com` | `Senha@456` | sem carteira (o checkout exige cadastrar uma) |

Também é possível criar uma conta pelo cadastro.

| Cupom | Efeito |
|---|---|
| `WELCOME10` | 10% de desconto |
| `SAVE005` | 0,05 ETH de desconto |
| `SUMMER20` | expirado (erro `COUPON_EXPIRED`) |

## Cenários dos mocks (seleção e reset)

São 14 cenários determinísticos (a latência depende só do nome do cenário e do índice da requisição).

- **Selecionar:** `?scenario=<nome>` na URL (ex.: `http://localhost:5173/?scenario=flaky`). O cenário fica salvo em `localStorage` (`kurio.mockscenario`) e persiste entre recargas.
- **Resetar:** `?reset=1` restaura integralmente o banco do cenário (usuários, favoritos, carrinho, pedidos, carteiras); combine: `/?scenario=empty&reset=1`.
- **Console:** `window.__mock` (só com `VITE_MOCKS=on`):

```js
__mock.scenarios                          // lista dos 14 nomes
__mock.getScenario()                      // cenário atual
await __mock.setScenario('slow')          // troca o cenário
await __mock.reset('default')             // restaura um cenário conhecido
__mock.failNext(503, { match: '/orders', method: 'POST' }) // a próxima requisição falha (500, 503, 'network', 'timeout')
__mock.expireSession()                    // a próxima requisição autenticada recebe SESSION_EXPIRED
__mock.changeNft('nft-001', { priceEth: '2.50', editions: { 'ed-1-10': 0 } }) // muda o dado e emite nft.updated
__mock.emitRaw('nft.updated', evento)     // emite evento arbitrário (duplicado, antigo, de outro userId)
__mock.dropSocket()                       // derruba o Socket.IO; o cliente reconecta sozinho
__mock.setAutoSettle(false)               // mantém o pedido pendente
__mock.settleOrder('<orderId>', 'confirmed') // liquida o pedido (ou 'declined')
__mock.setLatencyScale(0)                 // zera as latências
```

## Como reproduzir cada fluxo de falha

Faça login como Ana (ou Bruno) quando o fluxo exigir. Para repetir, use `?scenario=<nome>&reset=1`.

| Cenário | O que fazer | O que observar |
|---|---|---|
| `default` | Navegar, comprar com `WELCOME10`. | Sucesso com latência baixa; pedido pendente vira confirmado e o recibo aparece. |
| `empty` | Abrir `/`. | Estado vazio do catálogo com mensagem e ação de limpar filtros. |
| `slow` | Abrir `/` e `/nft/nft-001`. | Cerca de 2,5 s por resposta: esqueletos de carga. |
| `variable-latency` | Navegar e filtrar. | Latências de 100 ms a 1,8 s, reproduzíveis. |
| `out-of-order` | Digitar na busca, mudar filtros e página rapidamente. | A listagem alterna lenta e rápida; a resposta obsoleta é descartada e a tela mostra o resultado dos filtros atuais. |
| `offline` | Abrir `/`. | Erro de conexão (`NETWORK_ERROR`) com "Tentar novamente"; recupera ao trocar para `default` e tentar de novo. |
| `server-error` | Abrir `/`. | HTTP 500 em tudo, exceto autenticação; mensagem de erro e "Tentar novamente". |
| `flaky` | Navegar. | Uma em cada três requisições falha com 503; o retry do Query e o botão "Tentar novamente" recuperam. |
| `session-expired` | Entrar como Ana e abrir carrinho ou perfil. | A primeira requisição autenticada responde `SESSION_EXPIRED`: aviso, sessão limpa, login com retorno ao destino. |
| `register-conflict` | Criar conta (qualquer e-mail). | 409: "Este e-mail já está cadastrado" no campo e-mail, com foco nele. |
| `price-changed-on-checkout` | Ana: adicionar item, ir ao checkout e confirmar. | O primeiro pedido responde `QUOTE_CHANGED`: o resumo é atualizado e o botão vira "Confirmar novo valor". |
| `sold-out-on-checkout` | Idem. | `AVAILABILITY_CONFLICT`: aviso de edição esgotada e item indisponível na cotação. |
| `order-timeout` | Idem. | A resposta nunca chega (timeout de 10 s), mas o pedido foi criado; "Tentar novamente" (checkout) reenvia com a mesma `Idempotency-Key` e recupera o mesmo pedido, sem duplicar. |
| `payment-declined` | Concluir uma compra. | O pedido termina `declined` com motivo; estado terminal, sem confirmar. |

Tempo real (no cenário `default`, logado como Ana, com um item no carrinho):

```js
__mock.changeNft('nft-001', { priceEth: '3.00' }) // carrinho/checkout avisam e o resumo é refeito pela cotação
__mock.dropSocket()                               // "Reconectando…" e reconciliação por REST
__mock.setAutoSettle(false)                       // pedido fica pendente; recarregue a página e ele é recuperado
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com mocks (`VITE_MOCKS=on`). |
| `npm run dev:real` | Vite sem mocks (exige uma API em `VITE_API_URL`). |
| `npm run build` | `tsc -b` e build de produção com mocks ligados (saída em `dist/`). |
| `npm run preview` | Serve o `dist/` em `http://localhost:4173`. |
| `npm run typecheck` | `tsc -b --noEmit`. |
| `npm run lint` | `oxlint`. |
| `npm test` | Vitest (unitários, contratos, componentes, realtime, a11y). |
| `npm run test:e2e` | Playwright (Chromium, projetos `desktop` 1440x900 e `mobile` 414x896); faz build e preview sozinho. Leva cerca de 3 minutos. |
| `npm run test:e2e:update` | Regenera as baselines de regressão visual. |
| `npm run lighthouse` | Build, preview na porta 4174 e 3 medições por página e perfil; saída em `lighthouse/reports/` (cerca de 2,5 min). |
| `npm run tokens` | Reextrai os tokens de design dos PNGs do Figma (`docs/figma/`). |

## Estrutura

```
src/
  domain/      contratos zod (REST, erros e eventos)
  api/         cliente Axios, ApiError, endpoints tipados, sessão
  mocks/       MSW: engine, banco, handlers, 14 cenários, socket simulado, window.__mock
  realtime/    connectRealtime, EventGate, aplicação de eventos, RealtimeProvider
  catalogo/    contexto Catálogo (listagem, detalhe, favoritos)
  compra/      contexto Compra (carrinho, checkout, pedido e recibo)
  inicio/      Home (hero, promoções, blog) sobre o catálogo
  conta/ auth/ suporte: perfil, carteiras, login e cadastro
  components/  design system (ui), layout e modais de auth
  lib/         eth (wei), cache keys, carrinho de visitante, utilitários
e2e/           Playwright (12 specs por fluxo + visual) e baselines
lighthouse/    script, configuração e relatórios
scripts/       tokens, recortes de assets, auditorias a11y
docs/          specs, ADR, fidelidade ao Figma, decisões, relatórios
openspec/      change do catálogo (OpenSpec)
```

Contextos delimitados: **Catálogo** (`src/catalogo/`) e **Compra** (`src/compra/`); Catálogo não importa de Compra. Detalhes no `GLOSSARIO.md`.

## Mapa dos documentos

| Documento | Conteúdo |
|---|---|
| `docs/ENUNCIADO.md` | Enunciado do desafio (referência). |
| `GLOSSARIO.md` | Linguagem ubíqua e os 2 bounded contexts. |
| `RESEARCH.md` | Research (RPI) da feature de catálogo. |
| `docs/adr/0001-estado-do-catalogo-na-url.md` | ADR do estado do catálogo na URL. |
| `docs/specs/*.md` e `openspec/` | Especificação enxuta (EARS e BDD) da feature do catálogo e specs das demais fatias. |
| `ARCHITECTURE.md` | Contratos, sessão, carrinho, cache, reconciliação REST e Socket.IO, limitações, UX, desvios do Figma. |
| `docs/fidelidade/*.md` | Comparação visual com o Figma por tela e relatório de acessibilidade. |
| `docs/DECISOES-PARA-REVISAO.md` | Decisões numeradas para o autor revisar. |
| `REVIEW.md` | Revisão crítica e descrição do PR (com partes para o autor preencher). |
| `docs/RELATORIO-FINAL.md` | Evidências reais de testes, Lighthouse, pendências. |
| `docs/DEPLOY.md` | Passos de deploy na Vercel (executado; URL no topo deste README). |
| `docs/PROGRESSO.md` | Histórico por fatia. |
| `lighthouse/README.md` | Como reproduzir a auditoria e antes/depois. |

## Baselines visuais (Windows e Chromium)

As imagens de `e2e/__snapshots__/` foram geradas em Windows com o Chromium do Playwright, sem sufixo de plataforma. Em Linux ou macOS, fontes e antialiasing podem diferir além da tolerância (`maxDiffPixelRatio: 0.01`); nesse caso rode `npm run test:e2e:update` e revise as imagens antes de confiar nelas. Os demais testes E2E não dependem de plataforma.

## Deploy

Publicado na Vercel em https://frontend-challenge-nft-ten.vercel.app (`vercel.json` com rewrite SPA; build com mocks ligados). Ver `docs/DEPLOY.md`.
