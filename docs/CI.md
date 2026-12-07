# CI e quality gates

Workflow: `.github/workflows/ci.yml`, executado em todo `push` e `pull_request`. Node 24 e cache do npm.

## Jobs

| Job | O que faz | Bloqueia merge |
|---|---|---|
| `lint` | `npm run lint` (oxlint). Erros falham; warnings não. | sim |
| `typecheck` | `npm run typecheck` (`tsc -b --noEmit`) | sim |
| `build` | `npm run build` (tsc + vite build, mocks ligados) | sim |
| `test (cobertura >= 90%)` | `npm run test:coverage` (Vitest + v8). Falha se algum índice ficar abaixo do mínimo. | sim |
| `audit` | `npm audit --audit-level=high` (dependências com falha alta/crítica) | sim |
| `e2e (opcional)` | Playwright com `continue-on-error: true`; relatório vira artefato | não |

## Cobertura mínima: 90% (statements, branches, functions, lines)

Medida na base (src/, sem testes e mocks): 93,4% / 90,04% / 90,75% / 94,56%.
O limite fica em `vitest.config.ts` (`coverage.thresholds`). Foi escolhido logo abaixo da base atual para barrar regressão sem exigir testes novos. A folga de branches é de 0,04 ponto, então código novo sem teste derruba o job. Isso foi observado de verdade: um arquivo de teste de lint com 3 statements sem cobertura levou branches a 89,92% e o job falhou (`Coverage for branches (89.92%) does not meet global threshold (90%)`).

Áreas mais fracas hoje: `header.tsx` (74%), `footer.tsx` (71%), `receipt.tsx` (67%), `card.tsx` e `tooltip.tsx` (0%).

## Proteção da `main`

Configurada via `gh api -X PUT repos/jorgenet0h/frontend-challenge-nft/branches/main/protection`
(repositório público, sem restrição de plano):

- checks obrigatórios: `lint`, `typecheck`, `build`, `test (cobertura >= 90%)`, `audit`;
- `strict: true` (a branch do PR precisa estar atualizada com a `main`);
- `enforce_admins: true`: a regra vale também para administradores (o dono não consegue forçar o merge com `--admin`). Ativado depois da configuração inicial, via `POST .../protection/enforce_admins`;
- sem exigência de revisão obrigatória e sem restrição de push.

### Teste do bloqueio (PR #3, fechado sem merge)

Foi adicionado `src/lint-quebrado.tsx` com um hook chamado dentro de `if` (`react-hooks/rules-of-hooks`, erro de lint).
Resultado nos checks obrigatórios: `lint` falhou, `test` falhou (cobertura), `typecheck`, `build` e `audit` passaram.
`gh pr merge 3` foi recusado com "the head branch is not up to date with the base branch". Essa mensagem citou o requisito `strict`, não os checks vermelhos. Os checks vermelhos também impedem o merge; o PR foi fechado sem merge e a branch apagada.

## Rodar tudo localmente

```bash
npm ci
npm run lint
npm run typecheck
npm run build
npm run test:coverage   # falha abaixo de 90%
npm audit --audit-level=high
npm run test:e2e        # opcional; baselines de screenshot são do Windows
```
