## Why

A rota `/` ainda é um placeholder. O colecionador precisa buscar, filtrar, ordenar e paginar NFTs e poder recarregar, voltar no histórico ou compartilhar o link sem perder o recorte. O contrato da API e o mock já existem; falta o comportamento da tela, com a URL como fonte da verdade. Decisões em `docs/adr/0001-estado-do-catalogo-na-url.md`; spec enxuta em `docs/specs/catalogo-listagem.md`.

## What Changes

- Busca, filtros combináveis (coleção, categoria, faixa de preço, somente disponíveis), abas, ordenação e página nos search params da rota `/`.
- Mudança de busca, filtro, aba ou ordenação reinicia a página; a faixa de preço só é aplicada em "Aplicar".
- Parâmetros inválidos são descartados individualmente; página acima do total vira a última página.
- Respostas obsoletas são descartadas por `signal`, chave normalizada e comparação do eco `query`; `keepPreviousData` mantém a grade.
- Estados de carregamento (skeleton), atualização, vazio, erro com "Tentar novamente" e sucesso; 12 itens por página.
- Fora de escopo: filtro Rede, contagens, slider, hero/destaques, detalhe, favoritos, carrinho, `nft.updated` no cache, E2E.

## Capabilities

### New Capabilities
- `catalogo-listagem`: listagem do catálogo com busca, filtros, ordenação e paginação na URL, e seus estados.

### Modified Capabilities

(nenhuma)

## Impact

- Contexto Catálogo: código novo em `src/catalogo/`; a rota `/` em `src/router.tsx` passa a usar a tela e o cabeçalho lê `q` da URL.
- Reutiliza sem alterar `nftListQuerySchema`, `listNfts`/`getNftFacets`, `queryKeys.nfts` e `src/components/ui/`. Sem mudanças em contratos, mocks ou no contexto Compra.
