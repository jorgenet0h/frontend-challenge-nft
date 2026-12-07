# Revisão humana (Jorge)

PR revisado: #2 (ci: quality gates), branch `ci/quality-gates`
Data: 2026-12-06
Autor: Jorge Assunção Neto

> **Transparência:** li e escrevi estes achados por conta própria no PR. Antes disso, o Claude me explicou, em conversa, parte dos achados que ele havia registrado no `REGISTRO-REVISAO-HUMANA.md`. Por isso minha revisão não é totalmente independente. As soluções propostas abaixo são minhas.

| # | Arquivo | Severidade | Achado e o que eu faria |
|---|---------|-----------|-------------------------|
| 1 | `.github/workflows/ci.yml` | baixa | O CI pode rodar duas vezes quando há push em branch com PR aberto. Eu restringiria o evento `push` à branch `main`. |
| 2 | `.github/workflows/ci.yml` | média | Eu separaria os testes E2E funcionais dos visuais, e tornaria os funcionais obrigatórios, para que problemas de funcionamento não passem despercebidos. |
| 3 | `vitest.config.ts` | média | Cobertura de branches em 90,04%, muito perto do mínimo de 90%. Qualquer mudança sem testes pode derrubar o CI. Eu manteria o limite e adicionaria testes aos componentes menos testados para aumentar a margem. |
| 4 | `src/catalogo/search.ts` | baixa | `hasActiveFilters` e `countActiveFilters` duplicam a regra. Se um filtro novo entrar em só uma delas, elas passam a discordar. Eu faria `hasActiveFilters` usar o resultado de `countActiveFilters`. |
| 5 | `src/catalogo/contar-filtros.test.ts` | baixa | O nome do teste diz que verifica a concordância entre duas funções, mas só uma é executada. Eu adicionaria verificações com as duas, para o teste cumprir o que promete. |

## Meu veredito
Nenhum item bloqueia o merge, na minha leitura. São melhorias de robustez e clareza.

## O que eu não avaliei
- Li só 4 arquivos do PR, não os 15.
- Não rodei o CI nem conferi se os checks bloqueiam o merge de fato.
- Não li o `package-lock.json`.
