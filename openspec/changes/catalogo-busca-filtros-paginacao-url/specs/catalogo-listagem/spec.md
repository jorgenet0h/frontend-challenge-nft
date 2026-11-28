## ADDED Requirements

### Requirement: Estado do catálogo derivado da URL
O sistema SHALL derivar busca, coleção, categoria, faixa de preço, disponibilidade, aba, ordenação e página exclusivamente dos search params da rota `/`, omitindo valores padrão, e SHALL descartar individualmente parâmetros inválidos, de modo que recarregar, usar o histórico ou compartilhar a URL reproduza a mesma listagem.

#### Scenario: Filtros combinados e restauração pelo histórico
- **WHEN** o colecionador, em `/?page=2`, escolhe a coleção "Kurio Apes", informa o preço máximo "1.50", aciona "Aplicar", usa o botão voltar duas vezes e recarrega
- **THEN** a URL volta a `/?page=2` e a página 2 do catálogo completo é exibida

#### Scenario: Parâmetros inválidos são descartados
- **WHEN** o colecionador abre `/?page=0&sort=xyz&collection=Kurio%20Apes`
- **THEN** a listagem usa página 1 e ordenação padrão, mantém a coleção "Kurio Apes" e não exibe erro

### Requirement: Mudança de filtro reinicia a página
Quando busca, coleção, categoria, aba, ordenação, disponibilidade ou a faixa de preço (por "Aplicar") mudar, o sistema SHALL criar uma entrada no histórico preservando os demais parâmetros e removendo `page`; mudar só a página SHALL preservar todos os outros parâmetros.

#### Scenario: Trocar a aba na página 3
- **WHEN** o colecionador está em `/?collection=Kurio%20Apes&page=3` e escolhe a aba "Em alta"
- **THEN** a URL contém `collection=Kurio+Apes` e `tab=trending` e não contém `page`

### Requirement: Estado de carregamento
Enquanto a consulta dos parâmetros atuais não tiver resposta, o sistema SHALL exibir skeletons com as dimensões da grade quando não houver dados anteriores, ou manter a grade anterior com um indicador `role="status"` quando houver.

#### Scenario: Primeira carga e troca de ordenação
- **WHEN** o colecionador abre `/` e depois muda a ordenação
- **THEN** skeletons aparecem na primeira carga e, na troca, a grade anterior permanece com o indicador "Atualizando" até a nova resposta

### Requirement: Descarte de resposta obsoleta
Se uma resposta tiver eco `query` diferente dos parâmetros atuais, o sistema SHALL não renderizá-la e SHALL manter o carregamento ou a grade anterior até a resposta correta; a consulta SHALL usar `signal` e chave de cache dos parâmetros normalizados.

#### Scenario: Busca lenta ultrapassada por busca rápida
- **WHEN** o colecionador busca "nomad" (resposta em 1200 ms) e, antes dela, busca "ape" (resposta em 80 ms)
- **THEN** a grade mostra somente NFTs que casam com "ape" e a resposta de "nomad" nunca é renderizada

### Requirement: Estados vazio, erro e página fora do intervalo
Se a consulta retornar `total` 0, falhar, ou se `page` exceder `totalPages` com `total` maior que 0, o sistema SHALL, respectivamente, exibir o estado vazio (com "Limpar filtros" quando há filtros ativos), exibir a mensagem do erro com "Tentar novamente" que refaz a consulta, e substituir a URL pela última página.

#### Scenario: Falha e nova tentativa
- **WHEN** a primeira requisição de listagem falha com 503 e o colecionador aciona "Tentar novamente"
- **THEN** a mensagem de erro aparece com o botão e, após a nova tentativa, a grade exibe 12 NFTs e a paginação mostra 4 páginas

#### Scenario: Filtros sem resultado
- **WHEN** o colecionador aplica uma combinação de filtros sem NFTs
- **THEN** o estado vazio "Nenhum NFT encontrado" aparece com o botão "Limpar filtros", que remove os filtros

#### Scenario: Página acima do total
- **WHEN** o colecionador abre `/?page=99`
- **THEN** a URL é substituída pela última página e a grade exibe seus NFTs
