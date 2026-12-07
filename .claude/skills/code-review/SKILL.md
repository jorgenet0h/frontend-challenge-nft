---
name: code-review
description: Revisa um diff ou PR com foco em sinais de código gerado por IA e em segurança. Use quando o usuário pedir revisão de PR, de branch ou do diff pendente.
---

# Code review

Fluxo curto. Os detalhes ficam em arquivos separados: leia só o que o passo pedir.

1. Obtenha o diff: `gh pr diff <número>` (PR) ou `git diff main...HEAD` (branch).
2. O humano revisa primeiro e registra os achados. Não rode subagentes antes disso.
3. Delegue o diff aos subagentes (somente leitura):
   - `revisor-sinais-ia`: qualidade e sinais de código gerado por IA.
   - `revisor-seguranca-ia`: segurança.
4. Formato de cada achado: `arquivo:linha`, severidade, justificativa. Veja `formato-achados.md`.
5. Compare com os achados humanos e classifique cada um. Veja `comparacao.md`.
6. Nunca comente no PR sem o OK do humano.

## Arquivos de apoio (carregue sob demanda)

- `formato-achados.md`: modelo e escala de severidade.
- `comparacao.md`: como montar o CSV de comparação e o resumo final.
