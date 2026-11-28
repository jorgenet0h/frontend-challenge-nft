# Pendências S4 a S11

Auditoria feita em 2026-11-28. "Feito" só quando a evidência foi verificada (git log, arquivos, `gh`). Dúvida vira "não verificado".

| Atividade | Entregável pedido | Evidência que existe | Situação | Menor próximo passo |
|---|---|---|---|---|
| S4 | MCP Server + prompt injection via MCP (repositório) | Repo privado `jorgenet0h/mcp-notas-redteam`, commit `962c819` "feat: MCP de notas + prompt injection (S4)". Contém `server.py`, `tests/test_server.py`, `docs/relatorio-red-team.md`, `.mcp.json` | Feito (existência dos arquivos verificada; conteúdo do relatório não auditado) | Nenhum, só conferir se a professora aceita repo privado |
| S5/S6 | Desafio frontend (repositório) | Repo `jorgenet0h/frontend-challenge-nft` (público), PR #1 MERGED, ~25 commits na branch `solucao`, `RESEARCH.md`, `docs/adr/0001-estado-do-catalogo-na-url.md`, `docs/specs/*`, `REVIEW.md`, deploy na Vercel (commit `9985fdb`) | Feito | Nenhum |
| S7 | Spec-Driven: tasks atômicas + gates + taxa de acerto | Pré-requisitos da S6 existem. Parte A: este arquivo. Não existem `tasks.md`, `constitution.md` nem registro de taxa de acerto | Parcial (Parte A feita; Parte B falta) | Confirmar a Parte B e escolher 3 tasks |
| S8 | CI bloqueando merge com cobertura mínima (commit/PR) | Não existe `.github/` neste repositório. Nenhum PR de CI. (O repo `python-no-bolso` tem um `ci.yml`, mas é outro projeto e não é o pedido da S8) | Falta | Criar a branch `ci/quality-gates` e medir a cobertura |
| S9 | Agente de revisão + link do comentário num PR | Não existe `.claude/agents/` nem `.claude/skills/code-review/` neste repo. Nenhum comentário de revisão | Falta (depende da S8) | Fazer a S8 primeiro, para ter o PR alvo |
| S10 | Atividades do site País das Specs (print) | Nenhuma evidência no repositório. Print não verificável por mim | Não verificado | Você confirma se já fez; se não, começar pela lição 1 |
| S11 | App com API de modelo: streaming, system prompt, structured output, tool calling (link do GitHub) | Nenhum repo novo, privado, Next.js. Candidato: `python-no-bolso` (público, Python, tem `agent/loop.py`), que não cumpre o formato pedido (repo novo e privado) | Não verificado | Você me diz se `python-no-bolso` é o entregável da S11; senão, começar pelo plano em 10 linhas |
