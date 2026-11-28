# Decisões para revisão

Formato: **decisão** — alternativas — motivo.

1. **Frames do Figma estão em 2x** (desktop 2880 px, mobile 828 px) — converto medidas para 1x dividindo por 2. Mobile exportado com 828×1792 (só o viewport), então abaixo da dobra segue o padrão do desktop.
2. **Roteamento por código (code-based routes)** do TanStack Router — alternativa: file-based com plugin/codegen — motivo: menos peças e sem passo de geração.
3. **Lint: oxlint** (já vem no template Vite) — alternativa: ESLint — motivo: mais simples.
4. **TypeScript 7 (nativo)** vindo do template Vite atual; mantido.
5. **Pasta de Downloads** do Figma: `C:\Users\jorge\Downloads\Frontend Challenge (cópia)` (Desktop/ e Mobile/), todos os 15 frames presentes.
