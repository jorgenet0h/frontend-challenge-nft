# Registro de revisão humana

PR revisado: #2 (ci: quality gates), branch `ci/quality-gates`
Data: 2026-11-28

> **Transparência:** esta revisão foi feita pelo Claude (modelo Sonnet 5.5) a pedido do aluno, que disse não estar a par do conteúdo do PR. Ela NÃO é uma revisão humana independente. Foi feita ANTES de rodar os subagentes `revisor-sinais-ia` e `revisor-seguranca-ia`, sem ver a saída deles. Na comparação, a coluna `quem_achou` usa `claude-principal` (e não `eu`), para não atribuir ao aluno um olhar que não foi dele.

Escopo lido: o diff completo do PR (`gh pr diff 2`), exceto `package-lock.json`. Também li `carteiras-page.tsx` na branch do PR para confirmar uma suspeita (descartada, ver abaixo).

| # | Arquivo:linha | Severidade | Achado e justificativa |
|---|---------------|------------|------------------------|
| 1 | `src/catalogo/contar-filtros.test.ts:27` | media | O teste se chama "concorda com hasActiveFilters", mas nenhuma asserção chama `hasActiveFilters`. O título promete uma garantia que o teste não dá (teste que não prova o que diz). |
| 2 | `src/catalogo/search.ts` (função `countActiveFilters`, logo após `hasActiveFilters`) | baixa | Repete a lista de campos de `hasActiveFilters`. Se um filtro novo entrar em uma e não na outra, as duas divergem. `hasActiveFilters` poderia ser `countActiveFilters(s) > 0`. O próprio registro de taxa de acerto já admite essa duplicação. |
| 3 | `docs/PENDENCIAS.md:10-11` | media | O arquivo diz que S8 "Falta" e que "Não existe `.github/`", dentro do próprio PR que adiciona `.github/`. A documentação já nasce desatualizada e contradiz o PR. |
| 4 | `docs/PENDENCIAS.md:7` | baixa | O arquivo cita o nome de um repositório privado (`mcp-notas-redteam`) em um repositório público. Não vaza código nem segredo, mas expõe a existência do repo. |
| 5 | `vitest.config.ts:26` | media | O mínimo de branches é 90 e a base é 90,04%. Qualquer código novo com um branch sem teste derruba o job e bloqueia o merge. O `docs/CI.md` admite a folga de 0,04, e o limite acaba funcionando como "não escreva código sem teste", o que pode atrapalhar um PR de docs ou de configuração. |
| 6 | `.github/workflows/ci.yml:22,34,46,58,71,83` | baixa | As actions usam tag móvel (`@v4`) em vez de commit SHA. Em CI é o padrão comum, mas tags móveis são um risco de cadeia de suprimentos. |
| 7 | `.github/workflows/ci.yml:4-5` | baixa | `push:` sem filtro de branch e `pull_request:` juntos fazem o CI rodar duas vezes em cada push de branch com PR aberto (gasto de minutos, checks duplicados). |
| 8 | `.github/workflows/ci.yml:68-76` | media | O job `audit` é check obrigatório. Um advisory novo em dependência antiga (sem relação com o PR) passa a bloquear merges de qualquer PR até alguém atualizar o pacote. É decisão consciente do enunciado, mas o risco merece estar anotado. |
| 9 | `.github/workflows/ci.yml` (5 jobs) | baixa | Cada job repete checkout, setup-node e `npm ci` (21 linhas iguais por job). Funciona e isola as falhas, mas é duplicação. |
| 10 | `src/conta/carteiras/wallet-form.tsx:57` + `carteiras-ui.test.tsx:186` | baixa | O checkbox "Igual à carteira principal" copia o endereço da principal para a secundária, e o submit logo em seguida é bloqueado com "Este endereço já é o da carteira principal". A UI oferece uma ação que leva a um erro. Antes o erro vinha do servidor (409), então o comportamento final é o mesmo, só mais rápido. |

## Achados que considero "não bloqueia" (com justificativa)

Nenhum bloqueia o merge, na minha leitura. Justificativas:

- #1: o teste ainda cobre 5 comportamentos reais da função; o problema é só o título enganoso.
- #2, #9: duplicação pequena e estável; refatorar agora seria mexer em código fora do escopo do PR.
- #3, #4: documentação, não comportamento. Corrigir `PENDENCIAS.md` antes do merge é fácil, mas o arquivo não afeta o app.
- #5, #8: são decisões de política explícitas do enunciado (cobertura mínima e `npm audit`), com o risco documentado.
- #6, #7: práticas comuns de CI; não há dado sensível exposto (`permissions: contents: read`).
- #10: o comportamento final é igual ao anterior (o endereço duplicado sempre foi recusado).

## Suspeita verificada e descartada

- `main={main}` em `carteiras-page.tsx` poderia fazer a carteira principal ser bloqueada contra si mesma. Conferi: a seção principal recebe `main={null}`, então a checagem só vale para a secundária. Não é bug.

## O que não consegui avaliar

- Se os checks do GitHub realmente bloqueiam o merge: li a descrição em `docs/CI.md`, mas não reexecutei o teste do PR #3.
- Alterações em `package-lock.json` (não lidas linha a linha; só confirmei que `@vitest/coverage-v8` entrou em `package.json`).
