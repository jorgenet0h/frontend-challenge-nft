# Progresso

## Feito
- Preparação do ambiente (Node 24, npm 11, gh autenticado); enunciado em `docs/ENUNCIADO.md`; frames do Figma (1x2) copiados para `docs/figma/`.
- Scaffold Vite + React + TS + stack instalada.
- Fatia 0 (Fundação): contratos zod (`src/domain/schemas.ts`), aritmética de ETH em wei (`src/lib/eth.ts`), cliente Axios + ApiError + session-store + endpoints (`src/api/`), mocks MSW com engine, 14 cenários, `window.__mock`, Socket.IO simulado (`src/mocks/`), `EventGate` e `connectRealtime` (`src/realtime/`), testes Vitest (61), `main.tsx` com `await startMocks()` antes do import dinâmico do App. Spec em `docs/specs/fundacao.md`. Verificado também em Chromium real (REST via service worker, nft.updated, dropSocket + reconexão).

## Em andamento
- Nada.

## Próximo
- Fatia 1: design system (tokens do Figma, componentes shadcn à mão, Skeleton, layout base; recortes dos 8 primeiros NFTs em `public/nfts/<slug>-<numero>.png`, ex. `emerald-ape-042.png`).
- Depois: Auth, Catálogo (RPI), Detalhe, Carrinho, Pagamento, Tempo real na UI, Perfil/Carteiras, A11y, E2E, Lighthouse, Docs.
