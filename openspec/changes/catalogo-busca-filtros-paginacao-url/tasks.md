## 1. Parâmetros da URL

- [ ] 1.1 Estender `validateSearch` de `/` com os parâmetros do catálogo, normalizando valores inválidos (usar `nftListQuerySchema`)
- [ ] 1.2 Cobrir a normalização com testes (cenários de parâmetros inválidos)

## 2. Dados

- [ ] 2.1 Hook de listagem com `queryKeys.nfts.list`, `signal` e `keepPreviousData`
- [ ] 2.2 Descartar resposta cujo eco `query` difere dos parâmetros atuais; teste com resposta fora de ordem
- [ ] 2.3 Hook de facetas (`getNftFacets`)

## 3. Interface

- [ ] 3.1 Barra lateral de filtros (coleção, categoria, preço, disponibilidade) e abas
- [ ] 3.2 Busca com debounce, ordenação e paginação
- [ ] 3.3 Reinício da página ao mudar busca/filtro/aba/ordenação; correção de página fora do total
- [ ] 3.4 Estados: skeleton, vazio (limpar filtros), erro (tentar novamente), atualização em segundo plano, com anúncio acessível
- [ ] 3.5 Trocar o placeholder da rota `/` pela tela do catálogo

## 4. Verificação

- [ ] 4.1 Um teste por cenário do `spec.md`
- [ ] 4.2 `npm run typecheck && npm run lint && npm test`
