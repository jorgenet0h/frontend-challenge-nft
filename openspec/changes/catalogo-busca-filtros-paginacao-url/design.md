## Context

Contrato `GET /nfts` (`q`, `collection`, `category`, `minPrice`, `maxPrice`, `availability`, `tab`, `sort`, `page`, `pageSize`) e mock existem; a resposta ecoa `query` já normalizado. A rota `/` valida hoje só `q`. Decisões completas: `docs/adr/0001-estado-do-catalogo-na-url.md`.

## Goals / Non-Goals

**Goals:**
- URL como única fonte do estado; tela derivada dela.
- Nenhuma resposta obsoleta renderizada; estados vazio, erro e atualização explícitos.

**Non-Goals:**
- Rede, contagens, slider, hero, tempo real e E2E (ver ADR, lacunas 2, 4, 15 e 18).

## Decisions

- **URL via `validateSearch`** derivado de `nftListQuerySchema`; padrões omitidos; mudanças por `push`; o cabeçalho preserva filtros e zera `page`.
- **Obsolescência**: `signal` + chave de cache dos parâmetros normalizados (com `pageSize` 12 explícito) + comparação do eco `query` + `placeholderData: keepPreviousData`.
- **Inválidos**: descarte por campo; `page` < 1 vira 1; `minPrice > maxPrice` troca; `page > totalPages` faz `replace` para a última.
- **Filtros do Figma**: sem Rede, sem contagens; preço por dois campos + "Aplicar"; grupos "Coleções" e "Categorias" vindos das facetas.
- **Estados**: skeleton (sem dados), grade anterior + `role="status"` (com dados), vazio em duas variantes, erro com refetch manual; falha de facetas não bloqueia.
- **Imports**: `src/catalogo/` só importa de `domain`, `api`, `lib`, `components/ui`.

## Risks / Trade-offs

- Divergência do Figma nos filtros sem API (documentada em `ARCHITECTURE.md`).
- O histórico cresce a cada filtro (exigência do enunciado).
- Preço e disponibilidade só atualizam por staleness até a fatia de tempo real.
