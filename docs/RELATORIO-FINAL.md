# Relatório final

Data: 2026-11-28. Ambiente: Windows 10 (10.0.19045), Node v24.19.0, npm 11, Chromium do Playwright. Todas as saídas abaixo foram obtidas nesta sessão; as de `npm ci` a `test:e2e` vêm de um **checkout limpo** (`git clone` do repositório local, branch `solucao`, em um diretório temporário fora do projeto, depois apagado) no commit `443f135`. Os commits seguintes alteram apenas documentação.

## 1. O que foi construído

Marketplace de NFTs Kurio (React 19, TypeScript, TanStack Router e Query, Axios, Tailwind 4, Radix, zod, react-hook-form, socket.io-client) com API REST e Socket.IO simulados por MSW 2 e `@mswjs/socket.io-binding`. Fatias: fundação (contratos, mocks, 14 cenários, realtime), design system, autenticação e sessão, catálogo (RPI com Research, ADR, spec EARS/BDD), detalhe e favoritos, carrinho, pagamento e pedido idempotente, tempo real na UI, perfil e carteiras, Início, acessibilidade e responsividade, E2E, Lighthouse, documentação e deploy preparado. Visão por fatia em `docs/PROGRESSO.md`; arquitetura em `ARCHITECTURE.md`; como rodar em `README.md`.

## 2. Evidências (saídas reais, checkout limpo)

### `npm ci`
```
added 411 packages, and audited 418 packages in 38s
found 0 vulnerabilities
npm warn allow-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn allow-scripts   msw@2.15.0 (postinstall: ...)
```
(O aviso é do npm 11 sobre o `postinstall` do MSW; o `mockServiceWorker.js` já está versionado em `public/`, então nada depende dele.)

### `npm run typecheck` (`tsc -b --noEmit`)
```
> kurio-nft-marketplace@0.0.0 typecheck
> tsc -b --noEmit
```
Saída vazia após o comando, código de saída 0.

### `npm run lint` (oxlint)
Código de saída 0, **0 erros e 11 avisos** (6 `react(only-export-components)`, 4 `no-eval` e 1 `no-unused-vars` em `scripts/`; decisão 102). Exemplos literais:
```
src/components/ui/button.tsx:6:14: warning react(only-export-components): Fast refresh only works when a file only exports components. ...
scripts/a11y-keyboard.mjs:104:22: warning eslint(no-unused-vars): Variable 'wait' is declared but never used. ...
```

### `npm test` (Vitest)
```
 Test Files  20 passed (20)
      Tests  248 passed (248)
```
(O jsdom imprime "Not implemented: Window's scrollTo() method"; é ruído, não falha.)

### `npm run build`
```
> cross-env VITE_MOCKS=on tsc -b && cross-env VITE_MOCKS=on vite build
dist/assets/App-Ch9j3W3u.js    539.00 kB │ gzip: 168.92 kB
(!) Some chunks are larger than 500 kB after minification.
✓ built in 1.25s
```
Código de saída 0. O aviso de chunk grande é do Vite; code-splitting por rota foi testado e descartado porque piorou o Lighthouse (decisão 97).

### `npm run test:e2e` (Playwright, Chromium)
```
  184 passed (2.8m)
```
Por projeto (contagem das linhas `ok` do reporter `list`): **desktop 92 passed, 0 failed; mobile 92 passed, 0 failed.** Inclui as 4 telas visuais por projeto contra as baselines versionadas.

Observação honesta sobre estabilidade: na primeira execução em checkout limpo, 1 de 184 falhou (`03-sessao`, "sessão expirada abre o login com aviso e, ao reentrar, retoma a mesma página"). A causa era uma condição de corrida no **teste** (um refetch em segundo plano consumia a expiração antes do clique no menu). Corrigido em `443f135`; depois disso, 144 execuções repetidas do arquivo (8 repetições x 18 testes) e a suíte completa passaram. Antes da correção a falha apareceu em ~1 de 5 repetições isoladas; uma flakiness residual de outro tipo não pode ser descartada com 3 suítes completas.

### Auditoria Lighthouse (medianas de 3 medições, `lighthouse/reports/SUMMARY.md`)
Gerada em 2026-11-28 com Lighthouse 13.6.0, Chrome do sistema (HeadlessChrome 158), build com mocks em `vite preview`, throttling simulado padrão (mobile: 4G lenta e CPU 4x). Não foi reexecutada nesta fatia; são os relatórios versionados da fatia 11.

| Página | Perfil | Perf | A11y | BP | SEO | LCP | CLS | TBT |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Início | mobile | 98 | 100 | 100 | 100 | 778 ms | 0.021 | 179 ms |
| Início | desktop | 99 | 100 | 100 | 100 | 829 ms | 0.003 | 2 ms |
| Detalhe do NFT | mobile | 92 | 100 | 100 | 100 | 3019 ms | 0.000 | 164 ms |
| Detalhe do NFT | desktop | 100 | 100 | 100 | 100 | 707 ms | 0.000 | 0 ms |

Metas (Perf >= 90, A11y >= 95, BP >= 95, SEO >= 90) atingidas nas 4 combinações. Fraqueza: LCP do Detalhe mobile (3,0 s, acima do limiar "bom" de 2,5 s). Antes/depois e justificativas em `lighthouse/README.md`.

## 3. Cobertura dos itens eliminatórios

| Item eliminatório (enunciado, seção 11) | Evidência |
|---|---|
| Uso efetivo da stack obrigatória | Router: `src/router.tsx` (rotas, `validateSearch`, `beforeLoad`); Query: `src/lib/query-client.ts` e hooks por feature; Axios: `src/api/client.ts` (único ponto REST); MSW: `src/mocks/`; Socket.IO: `src/realtime/socket.ts` com `socket.io-client`. Testes de contrato em `src/api/contracts.test.ts`. |
| Fluxos principais não apenas visuais | E2E `06-compra` (compra até o recibo), `05-carrinho`, `08-conta`, `03-sessao`: 184 passed. Mutations reais contra handlers MSW com estado. |
| Compra confirmada sem resposta da simulação | O recibo só aparece com o pedido `confirmed` vindo do REST/evento (`order-page.tsx`); `07-pagamento-falhas` cobre recusa, clique repetido e timeout; `payment-declined` termina em estado terminal. |
| Exposição de dados entre usuários | Chaves privadas com `userId` e limpeza no logout/troca (`attachSessionSync`); `src/auth/session.test.tsx`; E2E `03-sessao` ("troca de usuário: carrinho, favoritos e perfil de Ana não vazam para Bruno"); `order.updated` filtrado por `userId` no mock e no cliente (`realtime-ui.test.tsx`, `socket.test.ts`). |
| Eventos simulados diretamente na UI | Eventos nascem em `__mock.changeNft`/`settleOrder` (engine do mock), passam pelo socket simulado do MSW e chegam pelo `socket.io-client`; nenhum teste ou componente escreve no cache (`docs/specs/e2e.md`, decisão 94). |
| Ausência de testes E2E executáveis | `npm run test:e2e`: 184 passed (92 desktop, 92 mobile) em checkout limpo. |
| Deploy obrigatório (seção 12) | Feito: https://frontend-challenge-nft-ten.vercel.app. Verificado em Chromium real: acesso direto a `/nft/nft-001`, login com redirect e sessão após refresh, `window.__mock` presente, 0 erros de página. Tempo real e service worker (Content-Type 200 text/javascript) conferidos só por HTTP/E2E local, não por teste no site publicado. |

## 4. Diferenças visuais restantes (consolidado de `docs/fidelidade/*.md`)

Não há comparação pixel a pixel automatizada contra o Figma. A conferência foi visual, lado a lado, com medidas, e as diferenças abaixo permanecem.

| Tela | Diferenças que permanecem |
|---|---|
| Global e design system | Fonte Roboto Mono (substituta); logo um pouco mais pesado; ícone do carrinho e ícones sociais desenhados à mão; títulos do rodapé mais pesados; borda dos campos mais clara que o Figma por contraste (decisão 87); rodapé não re-comparado integralmente após o último ajuste. |
| Login e Cadastro | Descrição quebra em outro ponto; campos começam vazios com anel de foco; modal ~8 px mais alto; botão fechar (X) e anel de foco acrescentados; placeholder alinhado à esquerda; moldura do aparelho não reproduzida. |
| Catálogo | Sem filtro "Rede" e sem contagens; rádios no lugar das linhas; dois campos de preço no lugar do slider; chevron do select sem sobrepor texto; mobile com Sheet de filtros e sem navegação inferior; 8 primeiros NFTs com arte do Figma, demais em SVG placeholder. |
| Detalhe | Sem nota/contagem de avaliações e sem Rede/Contrato/Direitos; textos do mock; chips de edição como estado; botões extras (carrinho, indisponíveis); mobile com cabeçalho global e trilha, sem seta de voltar. |
| Carrinho | "Finalizar compra" e coluna "Quantidade"; "Edição: 1/10" no lugar de "ID do token"; botões +/- de 24 px; totais reais (o Figma é inconsistente); "Colecionadores também viram" com cards reais; mobile com resumo no fluxo. |
| Pagamento e Confirmação | Formulário reduzido e carteiras reais; provedores em rádio; conexão simulada; mobile empilhado; confirmação com ícone lucide em vez da arte, mais linhas de totais, data real. |
| Perfil e Carteiras | Dois formulários; sem "Apelido da carteira" no perfil; `.eth` fixo; tipo da carteira como seção; código de indicação opcional; ícones do menu aproximados; footer incluído. |
| Início | Cartões do blog em 1200 px; texto da 2ª promoção completado; selo de nome e preço no hero; pontos do hero como botões; mobile com cartão de texto no hero; promoções e blog mais abaixo (y 2493 contra 2116). |

## 5. O que NÃO foi feito ou não pôde ser executado

- **Deploy:** executado em https://frontend-challenge-nft-ten.vercel.app (conta do autor). Verificado em Chromium real na URL pública: acesso direto ao detalhe, login com redirect, sessão após refresh, 0 erros de página. NÃO verificado no site publicado: eventos de tempo real (cobertos pelo E2E local contra o mesmo build) e a rota inexistente (o SPA responde 200 e o app mostra o 404).
- **Repositório remoto e PR:** não criados (aguardam o OK).
- **Ping do Engine.IO:** o mock envia `'2'` a cada 20 s; não há teste dedicado.
- **Timeout do Axios no jsdom:** não testado em unitário; o timeout de 10 s é exercido no E2E (`order-timeout`).
- **Leitor de tela:** nenhum foi usado; a acessibilidade foi verificada por axe, teclado e inspeção.
- **Estados de erro no axe:** a auditoria axe cobriu as telas em estado normal; estados de erro (500, offline, validação) não foram auditados pelo axe.
- **Comparação visual com o Figma:** manual, sem diff de pixel (decisão 93 e seção 4).
- **Baselines visuais:** geradas só em Windows/Chromium; em Linux/macOS o `test:e2e` visual pode falhar até regenerar com `npm run test:e2e:update`. Não foi testado fora do Windows.
- **Lighthouse:** não reexecutado nesta fatia (usa os relatórios da fatia 11, ver seção 2). O resultado varia entre máquinas.
- **`npx playwright install chromium`:** o navegador já estava instalado na máquina; a instalação em máquina nova não foi reproduzida.
- **Navegadores além do Chromium:** Firefox e WebKit não foram testados.

## 6. Desvios do Figma

Tabela consolidada em `ARCHITECTURE.md` ("Desvios do Figma consolidados") e detalhe por tela em `docs/fidelidade/*.md`.

## 7. Pendências

1. Validar a demo publicada (https://frontend-challenge-nft-ten.vercel.app) e registrá-la no PR.
2. Aprovar o plano de Git: criar o repositório privado `frontend-challenge-nft`, push de `main` e `solucao`, PR `solucao` para `main` com o `REVIEW.md` como descrição, `git remote add upstream https://github.com/oliviasmim/frontend-challenge`.
3. Preencher as seções "A preencher por Jorge" do `REVIEW.md`.
4. Confirmar as decisões das fases RPI (contextos, feature, ferramenta) que o enunciado pede para confirmar (34 a 36).

## 8. O que você precisa revisar

Tudo está em `docs/DECISOES-PARA-REVISAO.md` (decisões 1 a 104). Prioridade sugerida: 34 a 36 (RPI), 6 a 9 (regras do pedido no mock), 17, 18 e 87 (fonte, cores, contraste), 40, 58, 62, 74 a 83 (desvios de escopo do Figma), 61, 63, 64 (checkout), 68 a 73 (tempo real), 90 e 91 (bugs corrigidos), 93 e 103 (baselines), 99 a 102 (deploy, flaky, lint). Resumo e partes para preencher em `REVIEW.md`.

## 9. Árvore de commits (`git log --oneline` no commit `443f135`)

```
443f135 fix: estabiliza e2e de sessão expirada (refetch em segundo plano consome a expiração)
c82604f docs: README, ARCHITECTURE e deploy
e599f62 test: auditoria Lighthouse com relatórios
417d70a perf: otimizações guiadas por Lighthouse
b43f318 test: estabiliza helpers e2e (menu do usuário, contexto destruído, sessão expirada)
35aedb9 test: regressão visual com baselines
62e3cd5 test: e2e Playwright dos 12 fluxos
2204528 feat: responsividade e acessibilidade
0becd7f feat: home completa (hero, destaques, promos, blog)
b1e29c4 feat: perfil do colecionador e carteiras
e9de576 feat: tempo real na UI (nft.updated, order.updated, reconexão)
2cd2db4 feat: pagamento, pedido idempotente e confirmação
8d837b0 feat: carrinho com cupom e cotação
940d191 feat: detalhe do NFT e favoritos
519a184 feat: catálogo com busca, filtros, ordenação e paginação na URL
3fc3cd5 docs: ADR e spec enxuta do catálogo (fase 2)
90a0d93 docs: RESEARCH do catálogo (fase 1)
73934f6 docs: glossário e spec da feature de catálogo (fase 0)
9d348b5 feat: autenticação e sessão
944ffdf feat: design system e layout base
7753c22 feat: fundação (contratos, mocks MSW, realtime)
c57d912 chore: scaffold
```
Seguem, só com documentação: `docs: REVIEW e relatório final` (este relatório, `REVIEW.md`, decisões 99 a 104, `docs/PROGRESSO.md`).
