# Registro dos subagentes

PR revisado: #2 (`main` <- `ci/quality-gates`), 15 arquivos.
Executado depois do commit `32784eb` (registro de revisão do Claude), sem mostrar esse registro aos agentes.

## Nota sobre duas rodadas

- **Rodada 1 (descartada):** usei `git diff main...ci/quality-gates` com a `main` LOCAL desatualizada (só o scaffold). Os agentes viram 332 e 354 arquivos em vez dos 15 do PR e revisaram código de outro PR (o #1, já mergeado). Erro meu, não dos agentes. Os achados dessa rodada que caem fora dos 15 arquivos (por exemplo `localStorage` em `session-store.ts`, `window.__mock`, `eval` em scripts, senhas de teste, caminho local em `DECISOES-PARA-REVISAO.md`) NÃO são achados do PR #2 e não entram na comparação. Os dois relatórios dessa rodada não foram salvos neste arquivo.
- **Rodada 2 (vale):** `git diff origin/main...ci/quality-gates` (15 arquivos), conferido com `gh pr view 2` (base `main`). A saída completa dessa rodada está abaixo, como foi recebida.

---

## revisor-sinais-ia (rodada 2)

Achados verificados no diff de origin/main...ci/quality-gates (sem package-lock.json). Linhas são as do arquivo na branch; as do ci.yml são aproximadas, porque li o diff e não numerei o arquivo.

1. src/catalogo/search.ts:103, severidade media: countActiveFilters é código morto em produção. `git grep countActiveFilters ci/quality-gates -- src` só encontra a definição e o teste. Nenhum componente a usa, e o selo de filtros do mobile, que justificaria a função, não existe no diff.

2. src/catalogo/search.ts:104-105, severidade baixa: a lista de campos repete a de hasActiveFilters (linhas 95-99), com a variante `minPrice || maxPrice`. Um filtro novo adicionado em só uma das funções faz as duas discordarem. O próprio docs/REGISTRO-TAXA-DE-ACERTO.csv admite a duplicação. O critério da T001 em docs/tasks.md pedia "não duplicar a lógica de hasActiveFilters", e a T001b foi marcada como "passou" mesmo assim.

3. src/catalogo/contar-filtros.test.ts:26, severidade baixa: o título "concorda com hasActiveFilters" promete uma garantia que o teste não dá. Ele não chama hasActiveFilters e só confere contagens fixas. Essa garantia seria a proteção contra a duplicação do achado 2.

4. .github/workflows/ci.yml:76-96, severidade media: o job e2e tem continue-on-error: true e nunca bloqueia merge. Segundo docs/CI.md, as baselines de screenshot do Playwright são do Windows, e o job roda em ubuntu-latest. Pelo que o doc diz, deve falhar sempre por diferença de renderização, virando ruído. Isso é inferência a partir do doc; não rodei o job.

5. .github/workflows/ci.yml:20-76, severidade baixa: os 6 jobs repetem checkout, setup-node, cache e `npm ci`, o que instala as dependências 5 vezes por execução. Lint, typecheck e build poderiam ser etapas de um só job, ou usar uma action composta. Além disso, `on: push` e `on: pull_request` sem filtro rodam o CI em dobro em branches com PR aberto. O `concurrency` por github.ref não deduplica os dois, porque o ref de pull_request é diferente do de push.

6. vitest.config.ts:25 e docs/CI.md, severidade baixa: o comentário "base medida: 93,4 / 90,0 / 90,8 / 94,6" repete um número que envelhece e já está no docs/CI.md. O limite de 90% tem folga de 0,04 ponto em branches, e o próprio doc diz que 3 statements sem cobertura já derrubaram o job. O gate é frágil e pode bloquear PRs sem relação com cobertura. É decisão documentada, mas vale o registro.

7. docs/PENDENCIAS.md, docs/tasks.md e docs/REGISTRO-TAXA-DE-ACERTO.csv, severidade media: são de outras atividades (S4 a S11, tarefas T001 a T003) e não têm relação com o gate de CI. O PR mistura quatro assuntos: o CI, a função countActiveFilters sem uso, a validação de carteira (T002/T003) e documentos de planejamento. Isso dificulta a revisão e o revert.

8. src/conta/carteiras/wallet-form.tsx:34,42 e carteiras-page.tsx:73, severidade baixa: a prop `main` é opcional (`main?: Wallet | null`), mas a página sempre a passa, com `null` na seção primária. Conferi o uso e não há quebra. A prop só existe para esse caso, então o tipo é mais largo do que o uso real.

Não encontrei tratamento de erro falso, testes sem asserção nem nomes genéricos nos testes novos (mesmo-endereco.test.ts, caso T003 em carteiras-ui.test.tsx). O teste de 409 ajustado em carteiras-ui.test.tsx:139-155 passou a simular o erro do servidor por MSW, o que preserva a cobertura do caminho do servidor.

---

## revisor-seguranca-ia (rodada 2)

Revisão de segurança do PR #2 (origin/main...ci/quality-gates, sem package-lock.json).

Achados:

1. .github/workflows/ci.yml:22 (também linhas 23, 34, 35, 46, 47, 58, 59, 71, 72, 83, 84 e 91), severidade media.
   As actions actions/checkout@v4, actions/setup-node@v4 e actions/upload-artifact@v4 estão fixadas só por tag major, que é mutável. O ideal é fixar pelo SHA do commit. São actions oficiais da GitHub, o que reduz o risco. Mesmo assim, uma tag movida passaria a executar código novo no CI sem revisão.

2. .github/workflows/ci.yml:22 (mesmas linhas do checkout), severidade baixa.
   O actions/checkout não define persist-credentials: false. O token fica gravado no .git/config durante o job, e os jobs rodam npm ci e scripts de dependências. O token é limitado por permissions: contents: read (linhas 11-12), então o impacto é pequeno.

3. .github/workflows/ci.yml:91-96, severidade baixa.
   O job e2e envia playwright-report como artefato, por 7 dias, num repositório público. O relatório pode conter screenshots, traces e DOM da aplicação. Hoje os dados são de mocks, então não vi dado sensível. Vale lembrar disso se os testes passarem a usar dados reais.

4. package.json:51, severidade baixa.
   @vitest/coverage-v8 entra como ^5.1.2, com versão não fixada. O nome é o do pacote oficial, sem typosquatting aparente, e o estilo segue as outras dependências. O lockfile e o npm ci fixam a versão efetiva. Não verifiquei se a versão é compatível com a do vitest instalado. Não li o package.json completo nem o lockfile.

Verificado e sem achado:
- O gatilho é pull_request, não pull_request_target, e não há segredos nem secrets.* no workflow.
- O workflow não usa interpolação de github.event.* dentro de run:. A única expressão usada é env.NODE_VERSION, que é constante.
- Não há eval, HTML injetado ou SQL no código de src/.
- isSameWalletAddress e a validação em src/conta/carteiras/wallet-form.tsx são só checagem de UX no cliente. O servidor continua tratando o 409, e o código não expõe dados de outro usuário.
- Os arquivos docs/* citam nomes de repositórios (um deles privado), mas não contêm tokens nem senhas.
