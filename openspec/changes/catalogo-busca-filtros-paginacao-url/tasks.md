## 1. URL

- [ ] 1.1 Criar o schema de search params do catálogo em `src/catalogo/` (descarte por campo, padrões omitidos, troca de `minPrice > maxPrice`) e usá-lo no `validateSearch` de `/`
- [ ] 1.2 Testes de normalização (`page=0`, `sort=xyz`, preço invertido, `pageSize` ignorado)

## 2. Dados

- [ ] 2.1 Função que normaliza parâmetros (defaults + `pageSize` 12) e alimenta `queryKeys.nfts.list`
- [ ] 2.2 Hook de listagem com `signal`, `placeholderData: keepPreviousData` e descarte por eco `query`; teste com resposta fora de ordem
- [ ] 2.3 Hook de facetas (a falha não bloqueia a listagem)

## 3. Interface

- [ ] 3.1 Card de NFT e grade (3/2 colunas), selo "Esgotado" e skeletons com as mesmas dimensões
- [ ] 3.2 Abas, ordenação e "Somente disponíveis" ligados à URL (navegação `push`, `page` removida)
- [ ] 3.3 Grupos "Coleções" e "Categorias" a partir das facetas e faixa de preço (dois campos + "Aplicar")
- [ ] 3.4 Painel de filtros em `Sheet` no mobile
- [ ] 3.5 Paginação ligada à URL; `replace` para a última página quando `page > totalPages`
- [ ] 3.6 Estados: indicador de atualização, vazio (duas variantes), erro com "Tentar novamente"
- [ ] 3.7 Cabeçalho lê `q` da URL e busca preservando filtros e zerando `page`

## 4. Verificação e docs

- [ ] 4.1 Testes de UI com roteador em memória para cada cenário da spec
- [ ] 4.2 Registrar em `ARCHITECTURE.md` a política de cache/retry e os desvios do Figma (Rede, contagens, slider)
- [ ] 4.3 Rodar `npx -y @fission-ai/openspec@2.2.0 validate catalogo-busca-filtros-paginacao-url --strict`
