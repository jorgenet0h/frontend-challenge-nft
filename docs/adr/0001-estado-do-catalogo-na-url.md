# ADR-0001: Guardar o estado do catálogo na URL e tratar consultas obsoletas, vazias e inválidas

## Status

Aceita (Fase 2 do RPI). Base: `RESEARCH.md` (fatos F1...F96, lacunas 1-20).

## Contexto

A rota `/` é um placeholder (F1) e o colecionador precisa buscar, filtrar, ordenar e paginar o catálogo. O enunciado exige que esse estado sobreviva a refresh e ao histórico, que filtros sejam combináveis e reiniciem a página, e que as consultas tratem vazio, falha e respostas fora de ordem (F10-F13). O contrato (`GET /nfts`) já existe e ecoa `query` justamente para a UI descartar respostas obsoletas (F23); o Figma mostra filtros que o contrato não suporta (F84, F89). Escala M: muda o contrato entre URL, roteador e cache.

## Decisão

Cada ponto abaixo é uma decisão; as alternativas descartadas vêm junto.

**D1. Estado na URL (`validateSearch` da rota `/`), derivado por Zod do `nftListQuerySchema`.** Busca, coleção, categoria, faixa de preço, disponibilidade, aba, ordenação e página são search params; valores padrão são omitidos da URL. Cada mudança é uma navegação `push` (o histórico funciona). O campo de busca do cabeçalho passa a ler `q` da URL e, ao buscar, preserva os demais filtros e zera `page` (lacuna 9). Descartadas: estado local/contexto (perde refresh e voltar); híbrido URL+store (duas fontes da verdade).

**D2. Resposta obsoleta: três camadas.** (a) `signal` do Query repassado a `listNfts` (F27, F74); (b) chave de cache construída dos parâmetros **normalizados** (defaults aplicados, `pageSize` explícito), então `{}` e defaults explícitos são a mesma chave (lacuna 16); (c) a tela só renderiza dados cujo eco `query` é igual aos parâmetros atuais normalizados; senão trata como carregando. `placeholderData: keepPreviousData` mantém a grade anterior durante a troca. Descartadas: só `signal` (o mock/rede pode entregar a resposta mesmo assim); debounce (esconde a corrida, não a resolve); `useInfiniteQuery` (o contrato é paginado por número, F23).

**D3. Parâmetros inválidos e página fora do intervalo.** Parâmetro inválido é descartado individualmente (vira padrão), sem tela de erro e sem ser enviado ao servidor (evita o 422, F30); `page` não inteira ou menor que 1 vira 1; `minPrice > maxPrice` troca os valores; `pageSize` não é parâmetro de URL (ignorado). `page > totalPages` com `total > 0`: a tela faz `replace` para a última página (F31). Descartadas: exibir erro 422 (hostil para links compartilhados); mostrar vazio na página inexistente (beco sem saída).

**D4. Filtros do Figma sem suporte da API.** *Rede*: fora (sem `network` no `Nft`; "Solana" não existe, F89). *Coleções com contagem*: dois grupos, "Coleções" (`collection`) e "Categorias" (`category`), a partir das facetas, **sem contagens** (a faceta não as devolve, F26; calcular no cliente seria incorreto com filtros ativos); seleção única (F34). *Slider de faixa de preço*: dois campos numéricos (mín./máx. ETH) com limites das facetas. Abas usam os valores do contrato (`all|new|trending`) com os rótulos do Figma. Ordenação: "Listados recentemente", "Menor preço", "Maior preço", "Nome (A-Z)". Disponibilidade: caixa "Somente disponíveis" e selo "Esgotado" no card (lacuna 7). Descartadas: simular rede/contagens no cliente (dado fictício fora do mock, F16); alterar o contrato (fora desta fatia). Os desvios vão para `ARCHITECTURE.md` (F14).

**D5. Itens por página: 12 (default da API, enviado explicitamente).** Com 48 fixtures são as 4 páginas "1 2 3 4" do Figma (F40, F87) e preenchem linhas completas em 2 e 3 colunas. Os 9 cards do recorte do Figma são só o recorte (F86, o 9º sem legenda). Descartada: 9 (daria 6 páginas, divergindo do Figma).

**D6. A faixa de preço só é aplicada ao acionar "Aplicar"** (como no Figma, F84): os campos são rascunho local; valor que não casa com `ethString` mostra erro inline e bloqueia o botão. Descartada: aplicar a cada tecla (rajada de requisições e de entradas no histórico).

**D7. Estados e atualização.** Carga inicial: skeletons com as dimensões da grade (F15). Troca de parâmetros: grade anterior mantida e `role="status"` "Atualizando". Vazio com filtros ativos: "Nenhum NFT encontrado" + "Limpar filtros"; vazio sem filtros: "Nenhum NFT disponível ainda" (lacuna 14). Erro: mensagem do `ApiError` + "Tentar novamente" (refetch), sem retry automático além do `retry: 1` global (F70). Falha nas facetas não bloqueia a listagem (os grupos de filtro somem). Atualização em segundo plano = refetch do Query quando a consulta está stale (`staleTime` 30 s, F70), sinalizada pelo mesmo indicador. Abas e paginação são botões que navegam (o histórico vem da URL), não links (lacuna 19).

## Lacunas do RESEARCH: resolução

| Lacuna | Resolução |
|---|---|
| 1 frases reais | Fora de escopo: sem pesquisa de usuário; os EARS se apoiam na reconstrução do enunciado |
| 2 hero/destaques | Fora de escopo: fatia própria (o placeholder cita hero/blog); só o catálogo |
| 3 Coleções vs categorias | D4 |
| 4 Rede | D4 (omitido; desvio documentado) |
| 5 faixa de preço | D4, D6 |
| 6 rótulos de ordenação | D4 |
| 7 disponibilidade | D4 |
| 8 mobile/tablet | Botão de filtros abre `Sheet` com os mesmos controles e a ordenação; grade de 2 colunas (mobile e 768) e 3 (desktop), sem masonry |
| 9 busca | D1; sem debounce (busca no envio do formulário do cabeçalho) e sem mínimo de caracteres |
| 10 tamanho de página | D5 |
| 11 fora de ordem | D2; testes com atrasos controlados no handler do teste, sem depender do índice global do cenário `out-of-order` |
| 12 params inválidos | D3 |
| 13 página fora do intervalo | D3 |
| 14 vazio | D7 |
| 15 segundo plano | D7; `nft.updated` -> cache fica fora de escopo (fatia 7, tempo real) |
| 16 chaves de cache | D2 |
| 17 `scenario`/`reset` | Fora de escopo: lidos de `location` pelo bootstrap dos mocks antes do roteador e guardados em `localStorage`; só se verifica que a tela não depende deles |
| 18 Lighthouse/regressão visual | Fora de escopo: dependem da tela pronta e de `playwright.config` inexistente (F96); fatia de E2E |
| 19 acessibilidade abas/paginação | D7 |
| 20 ambiente | Sem ação: fatos de runtime são verificados nos testes da implementação |

## Consequências

**Positivas:**
- Uma só fonte da verdade (URL): refresh, voltar e link compartilhado funcionam sem código extra de sincronização.
- Chave de cache normalizada e eco comparado eliminam resposta fora de ordem e duplicidade de cache.
- O escopo cabe em `src/catalogo/` sem tocar o contrato nem o contexto Compra (F8).

**Negativas / trade-offs:**
- Filtro "Rede", contagens por coleção e slider ficam fora: a tela diverge do Figma (registrado em `ARCHITECTURE.md`).
- Cada filtro cria uma entrada no histórico (voltar percorre filtros); aceito por exigência do enunciado.
- Trocar `minPrice > maxPrice` é silencioso; a URL não é reescrita para a forma canônica.
- Sem `nft.updated`, preço e disponibilidade só atualizam por refetch por staleness até a fatia 7.
