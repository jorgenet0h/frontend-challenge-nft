## Why

A rota `/` ainda é um placeholder. O colecionador precisa encontrar NFTs por busca, coleção, categoria, faixa de preço e disponibilidade, ordenar e paginar, e poder recarregar a página, voltar com o botão do navegador ou compartilhar o link sem perder o recorte que estava vendo. Hoje só o contrato da API (`nftListQuerySchema`) e o mock existem; falta o comportamento do lado do usuário, com a URL como fonte da verdade.

## What Changes

- Busca por texto, filtros combináveis (coleção, categoria, faixa de preço em ETH, apenas disponíveis), abas (Todos / Novos lançamentos / Em alta), ordenação e paginação, todos refletidos nos parâmetros de busca da URL.
- Qualquer mudança de filtro, busca, aba ou ordenação reinicia a página para 1.
- Parâmetros inválidos ou fora do domínio na URL são normalizados (descartados ou trazidos ao padrão) em vez de quebrar a tela.
- A listagem cancela a requisição anterior e descarta respostas obsoletas, comparando o eco `query` da resposta com os parâmetros atuais.
- Estados visíveis de carregamento (skeleton), vazio, erro (com nova tentativa manual), sucesso e atualização em segundo plano.
- Fora de escopo: detalhe do NFT, favoritos, carrinho, tempo real na UI (fatia 7), hero, blog e promos. Nenhum código do contexto Compra é alterado.

## Capabilities

### New Capabilities
- `catalogo-listagem`: listagem do catálogo de NFTs com busca, filtros combináveis, ordenação e paginação na URL, e seus estados de carregamento, vazio, erro e atualização.

### Modified Capabilities

(nenhuma)

## Impact

- Contexto único: Catálogo. Código novo em `src/catalogo/` (tela, hooks, schema de busca da URL) e a rota `/` em `src/router.tsx` passa a usar essa tela.
- Reutiliza, sem alterar: contrato `nftListQuerySchema`/`nftListResponseSchema`, `listNfts`/`getNftFacets` (`src/api/endpoints.ts`), `queryKeys.nfts`, componentes de `src/components/ui/`.
- Sem mudanças em contratos, mocks ou no contexto Compra.
