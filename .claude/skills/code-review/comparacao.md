# Comparação humano x agentes

`REGISTRO-COMPARACAO.csv`, colunas: `achado,quem_achou,severidade,prioridade_final`

- `quem_achou`: `eu`, `revisor-sinais-ia`, `revisor-seguranca-ia` (use `;` para vários).
- Preencha só com achados reais.
- Destaque: o que só o humano achou, o que só um agente achou.
- Para cada achado que o humano considera "não bloqueia", peça a justificativa.
- Se não houve divergência real, diga isso com clareza.

Resumo final (até 15 linhas): o que os agentes acharam, no que o humano discordou e por quê, e o que ainda precisa de olho humano (regra de negócio, UX, decisões de arquitetura).
