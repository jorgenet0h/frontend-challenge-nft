# Progresso

## Feito
- Preparação do ambiente (Node 24, npm 11, gh autenticado); enunciado em `docs/ENUNCIADO.md`; frames do Figma (1x2) copiados para `docs/figma/`.
- Scaffold Vite + React + TS + stack instalada.
- Fatia 0 (Fundação): contratos zod (`src/domain/schemas.ts`), aritmética de ETH em wei (`src/lib/eth.ts`), cliente Axios + ApiError + session-store + endpoints (`src/api/`), mocks MSW com engine, 14 cenários, `window.__mock`, Socket.IO simulado (`src/mocks/`), `EventGate` e `connectRealtime` (`src/realtime/`), testes Vitest (61), `main.tsx` com `await startMocks()` antes do import dinâmico do App. Spec em `docs/specs/fundacao.md`. Verificado também em Chromium real (REST via service worker, nft.updated, dropSocket + reconexão).

- Fatia 1 (Design system): tokens (`scripts/extract-tokens.mjs`, `docs/fidelidade/tokens.json`, `@theme`), recortes dos NFTs (`scripts/extract-assets.mjs`), componentes em `src/components/ui/`, layout em `src/components/layout/`, rotas por código em `src/router.tsx`, `/styleguide`, fidelidade em `docs/fidelidade/design-system.md`, spec em `docs/specs/design-system.md`.

## Em andamento
- Nada.

## Próximo
- Fatia 2: Auth (modais Login/Cadastro; o Header já aceita `user`/`onSignIn`; `cartCount` entra na fatia 5).
- Depois: Auth, Catálogo (RPI), Detalhe, Carrinho, Pagamento, Tempo real na UI, Perfil/Carteiras, A11y, E2E, Lighthouse, Docs.
