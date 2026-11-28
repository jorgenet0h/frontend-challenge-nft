# Progresso

## Feito
- Preparação do ambiente (Node 24, npm 11, gh autenticado); enunciado em `docs/ENUNCIADO.md`; frames do Figma (1x2) copiados para `docs/figma/`.
- Scaffold Vite + React + TS + stack instalada.
- Fatia 0 (Fundação): contratos zod (`src/domain/schemas.ts`), aritmética de ETH em wei (`src/lib/eth.ts`), cliente Axios + ApiError + session-store + endpoints (`src/api/`), mocks MSW com engine, 14 cenários, `window.__mock`, Socket.IO simulado (`src/mocks/`), `EventGate` e `connectRealtime` (`src/realtime/`), testes Vitest (61), `main.tsx` com `await startMocks()` antes do import dinâmico do App. Spec em `docs/specs/fundacao.md`. Verificado também em Chromium real (REST via service worker, nft.updated, dropSocket + reconexão).

- Fatia 1 (Design system): tokens (`scripts/extract-tokens.mjs`, `docs/fidelidade/tokens.json`, `@theme`), recortes dos NFTs (`scripts/extract-assets.mjs`), componentes em `src/components/ui/`, layout em `src/components/layout/`, rotas por código em `src/router.tsx`, `/styleguide`, fidelidade em `docs/fidelidade/design-system.md`, spec em `docs/specs/design-system.md`.

- Fatia 2 (Auth): modais Login/Cadastro por URL (`?auth=&redirect=`), guarda de rotas privadas, sessão (restauração, limpeza de cache privado e ponto de extensão do realtime), carrinho de visitante + merge, contador no Header, logout, expiração. Spec em `docs/specs/auth.md`, fidelidade em `docs/fidelidade/auth.md`.

- Fase 0 do RPI do catálogo: `GLOSSARIO.md` (contextos Catálogo e Compra, mapa de `src/`, termos), OpenSpec 2.2.0 inicializado (`openspec/`) com a change `catalogo-busca-filtros-paginacao-url` (validada) e decisões 34-36 em `docs/DECISOES-PARA-REVISAO.md`.

- Fatia 3 (Catálogo, RPI fase 3): listagem em `src/catalogo/` com busca, filtros, abas, ordenação e paginação na URL; descarte de resposta obsoleta (`signal`, chave normalizada, eco `query`); estados de carga/vazio/erro; `page` fora do intervalo com `replace`; filtros em Sheet no mobile; busca do cabeçalho integrada. Testes por cenário BDD e por linha da rastreabilidade; fidelidade em `docs/fidelidade/catalogo.md`; decisões 45-51.

- Fatia 4 (Detalhe do NFT e favoritos): rota `/nft/$id` em `src/catalogo/detalhe/` (skeleton, galeria, edições, quantidade com limite, comprar/adicionar, 404, erro com retry, itens fora de escopo indisponíveis) e favoritos otimistas com rollback em `src/catalogo/favoritos/` (também nos cards). Spec em `docs/specs/detalhe-nft.md`, fidelidade em `docs/fidelidade/detalhe.md`, decisões 52-55.

- Fatia 5 (Carrinho): rota `/cart` em `src/compra/carrinho/` (lista, quantidade com limite, remoção, cupom, resumo vindo de `/quote`, avisos de mudança, estados), cupom de visitante em `guestCart`, merge com cupom no login, contador do Header real. Spec em `docs/specs/carrinho.md`, fidelidade em `docs/fidelidade/carrinho.md`, decisões 56-60. Reutilizáveis no checkout: `useCartQuote`, `useCart`, `queryKeys.quote`, `pushCartNotice`.

- Fatia 6 (Pagamento e confirmação): `/checkout` em `src/compra/checkout/` (formulário zod, carteiras, rede, conexão simulada, revisão, envio com Idempotency-Key por tentativa, revalidação com "Confirmar novo valor") e `/order/$id` em `src/compra/pedido/` (pendente/recusado/recibo, polling, recuperação). Reutilizáveis: `useOrder`, `applyOrderUpdated`, `checkoutStorage`, `useSubmitOrder`. Spec em `docs/specs/checkout.md`, fidelidade em `docs/fidelidade/pagamento.md`, decisões 61-67.

- Fatia 7 (Tempo real na UI): `RealtimeProvider` (`src/realtime/`) conecta com token+userId, aplica `nft.updated` (listas, detalhe, cotação, avisos) e `order.updated` (pedido pendente em tempo real, polling como reserva), reconcilia via REST na reconexão e libera tudo em logout/troca/unmount; `EventGate.observe` alimentado pelo cache. Spec em `docs/specs/tempo-real.md`, ARCHITECTURE.md (reconciliação e transporte do mock), decisões 68-73.

- Fatia 8 (Perfil e Carteiras): `/profile` e `/wallets` em `src/conta/` (dados, avatar com validação, senha, carteiras principal/secundária, menu lateral com itens fora de escopo avisando "Indisponível nesta demonstração"). Spec em `docs/specs/perfil-carteiras.md`, fidelidade em `docs/fidelidade/perfil-carteiras.md`, decisões 74-80, ARCHITECTURE.md (seção Conta).

- Fatia 9 (Início completa + Responsividade e acessibilidade): `src/inicio/` (hero com "Destaques" da API, promoções e blog estáticos com avisos "Indisponível nesta demonstração"), spec `docs/specs/home-completa.md`, fidelidade `docs/fidelidade/home.md`; a11y transversal (axe 24 -> 0, contraste de tokens, títulos por rota, foco em troca de rota e modais, zoom 400% sem overflow) em `docs/fidelidade/a11y.md`, scripts `a11y-audit`, `a11y-keyboard`, `contrast`, testes `src/a11y.test.tsx`. Decisões 81-89.

- Fatia 10 (E2E Playwright): config, fixtures, specs 01-12 (desktop e mobile) e regressão visual (Início, Detalhe, Carrinho, Pagamento) com baselines versionadas. Spec em `docs/specs/e2e.md`, decisões 90-94 (2 bugs do app corrigidos).

- Fatia 11 (Lighthouse): `lighthouse/run.mjs` + config, relatórios em `lighthouse/reports/` (3 medições, medianas; todas as metas atingidas), otimizações guiadas (robots.txt, fetchpriority, esqueleto sem CLS), README e ARCHITECTURE. Spec em `docs/specs/lighthouse.md`, decisões 95-98.

- Fatia 12 (Documentação, deploy preparado, REVIEW e relatório): `README.md`, `ARCHITECTURE.md` completo, `vercel.json` e `docs/DEPLOY.md` (deploy NÃO executado), verificação em checkout limpo (typecheck, lint, test, build, E2E 184 passed; 1 teste E2E flaky corrigido), `REVIEW.md` (com seções para Jorge preencher) e `docs/RELATORIO-FINAL.md`. Decisões 99-104.

## Em andamento
- Nada.

## Próximo (depende do usuário)
- Revisar `REVIEW.md` e `docs/DECISOES-PARA-REVISAO.md` e preencher as seções "A preencher por Jorge".
- Autorizar o deploy na Vercel (`docs/DEPLOY.md`) e validar a URL pública.
- Aprovar o plano de Git: `gh repo create frontend-challenge-nft --private --source=. --remote=origin`, push de `main` e `solucao`, PR `solucao` -> `main` com `REVIEW.md` como descrição, `git remote add upstream https://github.com/oliviasmim/frontend-challenge`.
