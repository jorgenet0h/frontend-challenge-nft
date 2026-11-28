## ADDED Requirements

### Requirement: Estado do catálogo na URL
O sistema SHALL representar busca, filtros, aba, ordenação e página nos parâmetros de busca da URL da rota `/`, de modo que recarregar a página, voltar/avançar no histórico e abrir o link em outra aba reproduzam exatamente a mesma listagem.

#### Scenario: Recarregar preserva o recorte
- **WHEN** o colecionador abre `/?q=ape&collection=Kurio%20Apes&sort=price-asc&page=2` e recarrega a página
- **THEN** o campo de busca mostra "ape", o filtro de coleção "Kurio Apes" está marcado, a ordenação é "Menor preço" e a página 2 é exibida

#### Scenario: Botão voltar desfaz o último filtro
- **WHEN** o colecionador aplica o filtro de categoria "Arte" e depois usa o botão voltar do navegador
- **THEN** a URL e a listagem retornam ao estado anterior, sem o filtro de categoria

### Requirement: Filtros combináveis e reinício da página
O sistema SHALL permitir combinar busca por texto, coleção, categoria, faixa de preço (mínimo e máximo em ETH), disponibilidade (todos ou apenas disponíveis) e aba (todos, novos lançamentos, em alta), e SHALL reiniciar a página para 1 sempre que busca, filtro, aba ou ordenação mudar. Mudar apenas a página SHALL manter os demais parâmetros.

#### Scenario: Filtros combinados
- **WHEN** o colecionador filtra por coleção "Kurio Apes" e preço máximo "1.50"
- **THEN** a listagem mostra somente NFTs da coleção "Kurio Apes" com preço menor ou igual a 1.50 ETH, e o total refletido na paginação corresponde a esse conjunto

#### Scenario: Mudar filtro reinicia a página
- **WHEN** o colecionador está na página 3 e altera a ordenação para "Menor preço"
- **THEN** a URL passa a ter `page=1` (ou omite `page`) e a primeira página da nova ordenação é exibida

### Requirement: Ordenação e paginação
O sistema SHALL oferecer as ordenações "Listados recentemente" (padrão), "Menor preço", "Maior preço" e "Nome", e SHALL paginar o resultado com navegação por números de página, exibindo apenas páginas existentes.

#### Scenario: Ordenar por menor preço
- **WHEN** o colecionador escolhe "Menor preço"
- **THEN** os cards aparecem em ordem crescente de preço em ETH e a URL contém `sort=price-asc`

#### Scenario: Navegar para outra página
- **WHEN** o colecionador clica na página 2 da paginação
- **THEN** a URL contém `page=2` e a segunda página do mesmo recorte é exibida

### Requirement: Parâmetros inválidos na URL
O sistema SHALL tratar parâmetros de busca inválidos sem quebrar a tela: valores desconhecidos de ordenação, aba ou disponibilidade voltam ao padrão, `page` não numérica ou menor que 1 vira 1, e preços que não sejam um valor em ETH válido são descartados. Uma página acima do total de páginas SHALL ser ajustada para a última página existente.

#### Scenario: Parâmetros inválidos
- **WHEN** o colecionador abre `/?sort=aleatorio&page=-4&minPrice=abc`
- **THEN** a listagem é exibida com a ordenação padrão, na página 1 e sem filtro de preço mínimo

#### Scenario: Página além do total
- **WHEN** o colecionador abre `/?page=99` e o recorte tem 4 páginas
- **THEN** a página 4 é exibida e a URL é corrigida para `page=4`

### Requirement: Respostas obsoletas descartadas
O sistema SHALL cancelar a requisição anterior ao mudar o recorte e SHALL exibir apenas a resposta cujo eco `query` corresponde aos parâmetros atuais da URL, ignorando respostas que cheguem fora de ordem.

#### Scenario: Resposta lenta chega depois
- **WHEN** o colecionador busca "ape" e, antes da resposta chegar, busca "nomad", e a resposta de "ape" chega por último
- **THEN** a listagem mostra somente os resultados de "nomad"

### Requirement: Estados da listagem
O sistema SHALL exibir skeleton durante o primeiro carregamento, uma mensagem de lista vazia (com ação para limpar filtros) quando nenhum NFT corresponde ao recorte, uma mensagem de erro com botão de nova tentativa manual quando a requisição falha, e um indicador discreto de atualização em segundo plano ao mudar o recorte mantendo os cards anteriores visíveis até a nova resposta. Mensagens de estado SHALL ser anunciadas de forma acessível.

#### Scenario: Nenhum resultado
- **WHEN** o colecionador busca "zzzz"
- **THEN** a tela mostra "Nenhum NFT encontrado" e a ação "Limpar filtros", que remove todos os parâmetros da URL

#### Scenario: Falha e nova tentativa
- **WHEN** a requisição da listagem falha por erro de rede e o colecionador clica em "Tentar novamente"
- **THEN** a requisição é refeita com os mesmos parâmetros e, havendo sucesso, a listagem é exibida
