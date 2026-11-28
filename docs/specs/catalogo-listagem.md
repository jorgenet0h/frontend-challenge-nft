# Catálogo: listagem com busca, filtros, ordenação e paginação na URL (spec enxuta)

**Bounded context (semana 5):** Catálogo
**ADR relacionada:** [`docs/adr/0001-estado-do-catalogo-na-url.md`](../adr/0001-estado-do-catalogo-na-url.md)
**Escala:** M (muda o contrato entre URL, roteador e cache; reversível por fatia)

## Contexto

O colecionador descobre NFTs na tela Início, mas a rota `/` é um placeholder (F1) e nenhuma listagem existe (F4). A dor, reconstruída do enunciado (não é citação): "Se eu filtrar por coleção e preço, ir para a página 2, abrir um NFT e voltar, quero ver a mesma lista. Se eu recarregar, também. Se a lista demorar ou falhar, quero saber o que aconteceu e poder tentar de novo. Se eu digitar rápido, não quero ver o resultado da busca anterior." O contrato `GET /nfts` e o mock já existem; o eco `query` da resposta serve para descartar respostas obsoletas (F23).

## Decisão

Construir a listagem do catálogo em `src/catalogo/`, com todo o estado (busca, coleção, categoria, faixa de preço, disponibilidade, aba, ordenação, página) nos search params da rota `/`, validados por `validateSearch`. A consulta usa `signal`, chave normalizada e `keepPreviousData`, e descarta respostas cujo eco `query` difere dos parâmetros atuais. São 12 itens por página. Detalhes e alternativas na ADR-0001.

## Fora de escopo

- Filtro "Rede", contagens por coleção e slider de preço do Figma (sem suporte no contrato); os desvios vão para `ARCHITECTURE.md`.
- Hero, "NFT em destaque", blog, detalhe do NFT, favoritos, carrinho.
- `nft.updated` atualizando o cache (fatia de tempo real) e tratamento de `scenario`/`reset` na URL.
- Debounce da busca, multi-seleção de coleção/categoria, `pageSize` na URL.
- Testes E2E (Playwright), regressão visual e Lighthouse (sem config ainda).

## Critérios (EARS)

1. **Ubíqua.** A listagem do catálogo deve derivar busca, coleção, categoria, faixa de preço, disponibilidade, aba, ordenação e página exclusivamente dos search params da rota `/` (omitindo valores padrão) e deve descartar individualmente parâmetros inválidos, de modo que recarregar ou compartilhar a URL reproduza a mesma listagem.
2. **Orientada a evento.** Quando o colecionador alterar busca, coleção, categoria, aba, ordenação, disponibilidade ou acionar "Aplicar" na faixa de preço, a tela deve criar uma entrada no histórico com os demais parâmetros preservados e `page` removida (página 1); quando alterar apenas a página, deve preservar todos os outros parâmetros.
3. **Orientada a estado.** Enquanto a consulta dos parâmetros atuais não tiver resposta, a tela deve exibir skeletons com as dimensões da grade se não houver dados anteriores, ou manter a grade anterior com um indicador `role="status"` de atualização se houver.
4. **Comportamento indesejado (resposta obsoleta).** Se chegar uma resposta cujo eco `query` difere dos parâmetros atuais, então a tela não deve renderizá-la e deve continuar exibindo o estado de carregamento ou a grade anterior até a resposta correta.
5. **Comportamento indesejado (vazio, falha, página inválida).** Se a consulta retornar `total` 0, falhar, ou se `page` exceder `totalPages` com `total` > 0, então a tela deve, respectivamente: exibir o estado vazio (com "Limpar filtros" quando há filtros ativos); exibir a mensagem do erro com o botão "Tentar novamente" que refaz a consulta; e substituir a URL pela última página.

## Cenários (BDD)

```gherkin
Cenário: filtros combinados, reinício da página e restauração pelo histórico
Dado o catálogo padrão com 48 NFTs e a URL "/?page=2"
Quando o colecionador escolhe a coleção "Kurio Apes" e depois informa o preço máximo "1.50" e aciona "Aplicar"
Então a URL contém "collection=Kurio+Apes" e "maxPrice=1.50" e não contém "page"
E a grade mostra somente NFTs da coleção "Kurio Apes" com preço até 1.50 ETH
Quando o colecionador usa o botão voltar do navegador duas vezes e recarrega a página
Então a URL volta a "/?page=2" e a página 2 do catálogo completo é exibida
```

```gherkin
Cenário: resposta obsoleta é descartada
Dado a busca "nomad" respondendo em 1200 ms e a busca "ape" respondendo em 80 ms
Quando o colecionador busca "nomad" e, antes da resposta, busca "ape"
Então a grade mostra somente NFTs que casam com "ape", mesmo depois de a resposta de "nomad" chegar
E a resposta de "nomad" nunca é renderizada
```

```gherkin
Cenário: falha na listagem e nova tentativa
Dado que a primeira requisição de listagem falha com erro 503 e as seguintes funcionam
Quando o colecionador abre "/"
Então skeletons são exibidos durante a espera e depois a mensagem de erro com o botão "Tentar novamente"
Quando o colecionador aciona "Tentar novamente"
Então a grade exibe os 12 primeiros NFTs e a paginação mostra 4 páginas
```

## Rastreabilidade (EARS -> BDD)

| EARS | Cenário BDD | Verificação complementar (teste unitário/de componente) |
|---|---|---|
| 1 | Cenário 1 (recarregar/voltar) | `validateSearch` com `page=0`, `sort=xyz`, `minPrice>maxPrice` |
| 2 | Cenário 1 (`page` some ao filtrar) | página 3 -> trocar aba -> `page` ausente |
| 3 | Cenário 3 (skeletons); Cenário 2 (grade anterior) | troca de filtro mantém grade com `role="status"` |
| 4 | Cenário 2 | chave normalizada: `{}` e defaults explícitos |
| 5 | Cenário 3 (erro/retry) | cenário `empty` e filtro sem resultado; `page=99` -> `replace` para a última |

## Como eu vou saber que funcionou

`npm run test` roda os testes de `src/catalogo/` (um por cenário e por linha da tabela acima, com roteador em memória, como em `src/auth/auth-ui.test.tsx`) e todos passam; typecheck e lint ficam limpos. `npx -y @fission-ai/openspec@2.2.0 validate catalogo-busca-filtros-paginacao-url --strict` é válido.

## Linguagem ubíqua usada aqui

| Termo | O que significa neste projeto |
|---|---|
| Catálogo | Contexto que cobre listar, buscar, filtrar, ordenar, paginar e ver o NFT |
| NFT | Item colecionável do catálogo, com uma ou mais edições |
| Coleção / Categoria | Dois agrupamentos distintos do NFT (`collection`, `category`) |
| Aba | Recorte rápido: Todos, Novos lançamentos ou Em alta |
| Faceta | Opções de filtro derivadas do catálogo (coleções, categorias, menor e maior preço) |
| Disponibilidade | Ao menos uma edição com unidades disponíveis |
| Eco `query` | Parâmetros normalizados que a resposta devolve; base do descarte de respostas obsoletas |
