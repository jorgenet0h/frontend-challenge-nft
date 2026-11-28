## Context

O contrato `GET /nfts` (`nftListQuerySchema` com `q`, `collection`, `category`, `minPrice`, `maxPrice`, `availability`, `tab`, `sort`, `page`, `pageSize`) e o mock já existem; a resposta devolve o eco `query`. A rota `/` usa TanStack Router e hoje valida só `q`. TanStack Query já está configurado com chaves em `queryKeys.nfts`.

## Goals / Non-Goals

**Goals:**
- URL como única fonte do estado do catálogo; tela derivada dela.
- Reaproveitar o schema zod existente para normalizar a URL.

**Non-Goals:**
- Tempo real na UI, favoritos, detalhe, hero, blog e promos.
- Mudar contratos, mocks ou código do contexto Compra.

## Decisions

- `validateSearch` da rota `/` reutiliza `nftListQuerySchema` com normalização por campo, mantendo `auth` e `redirect` da rota raiz. Alternativa descartada: estado local em React (perde refresh e voltar).
- Mudança de filtro navega com `page` removido; mudança de página só altera `page`. `replace` para digitação na busca (com debounce), `push` para os demais.
- Consulta: `useQuery` com `queryKey = queryKeys.nfts.list(params)`, `signal` repassado ao Axios, `placeholderData: keepPreviousData` para atualização em segundo plano; a UI só renderiza `data` se o eco `query` for igual aos parâmetros atuais normalizados.
- Página acima de `totalPages` corrige a URL com `replace`.
- Facetas (coleções, categorias, faixa de preço) vêm de `getNftFacets`.

## Risks / Trade-offs

- O eco `query` traz os defaults aplicados pelo servidor; a comparação deve ser feita sobre parâmetros já normalizados pelo mesmo schema.
- Debounce da busca pode atrasar o cancelamento; aceitável (300 ms).
