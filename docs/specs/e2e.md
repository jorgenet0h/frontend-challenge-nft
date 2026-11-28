# Fatia 10: Testes Playwright E2E e regressão visual

## Objetivo
Provar, em Chromium real e contra o build de produção com mocks (`VITE_MOCKS=on`), os 12 itens da seção 9 do
enunciado e a regressão visual de Início, Detalhe, Carrinho e Pagamento, em desktop (1440x900) e mobile (414x896).

## Princípios
- Observar a interface e os resultados (texto, papéis ARIA, URL). Nunca setar cache ou estado da UI.
- REST sempre pelos handlers MSW reais (service worker). Tempo real SOMENTE pelo `socket.io-client` do app:
  `__mock.changeNft`, `emitRaw` e `dropSocket` (o app só conecta autenticado: decisão 68).
- Cada teste parte de estado isolado (`boot` em `e2e/fixtures.ts`): contexto novo, `localStorage.clear()`,
  `__mock.reset(cenário)`, recarga da página (o `EventGate` não zera na reconexão: decisão 72) e
  `__mock.setLatencyScale(0)`, salvo nos testes de skeleton e lentidão.
- Sem dados fictícios nos testes além das credenciais e cupons documentados (ana, bruno, WELCOME10, SAVE005, SUMMER20).
- Sem `waitForTimeout`: somente auto-wait e `expect` com retry.

## Mapeamento dos 12 itens
| # | Item do enunciado | Arquivo | Projetos |
|---|---|---|---|
| 1 | Busca, filtros, ordenação, paginação, histórico | `e2e/01-catalogo.spec.ts` | desktop, mobile |
| 2 | Detalhe direto e inexistente | `e2e/02-detalhe.spec.ts` | desktop, mobile |
| 3 | Cadastro, login, expiração, logout, troca de usuário | `e2e/03-sessao.spec.ts` | desktop, mobile |
| 4 | Favoritos, falha de mutation, rollback | `e2e/04-favoritos.spec.ts` | desktop, mobile |
| 5 | Carrinho, quantidades, remoção, cupom, persistência | `e2e/05-carrinho.spec.ts` | desktop, mobile |
| 6 | Compra completa até o recibo | `e2e/06-compra.spec.ts` | desktop, mobile |
| 7 | Pagamento recusado, clique repetido, timeout | `e2e/07-pagamento-falhas.spec.ts` | desktop, mobile |
| 8 | Perfil, avatar, senha, carteiras | `e2e/08-conta.spec.ts` | desktop, mobile |
| 9 | Preço/disponibilidade por Socket.IO no checkout | `e2e/09-tempo-real-checkout.spec.ts` | desktop, mobile |
| 10 | Eventos duplicados/antigos, desconexão, pedido pendente | `e2e/10-eventos-reconexao.spec.ts` | desktop, mobile |
| 11 | Teclado, foco de diálogos, validação | `e2e/11-teclado-validacao.spec.ts` | desktop, mobile |
| 12 | Skeletons, falha e "Tentar novamente" | `e2e/12-skeleton-falha.spec.ts` | desktop, mobile |
| - | Regressão visual | `e2e/13-visual.spec.ts` | desktop, mobile |

## Regressão visual
`toHaveScreenshot` de Início, Detalhe, Carrinho e Pagamento, com cenário `default`, latência 0, animações
desabilitadas, `reducedMotion: 'reduce'`, `document.fonts.ready`, e máscara em conteúdo instável (datas do blog).
Baselines versionadas em `e2e/__snapshots__/` sem sufixo de plataforma (geradas em Windows/Chromium).

## Gate
```
npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e
```
`npm run test:e2e` sobe `npm run build && npm run preview` (porta 4173) se não houver servidor, roda os dois
projetos e gera `playwright-report/` (HTML) e `test-results/` (traces e screenshots de falha, ambos ignorados no Git).
Termina verde duas vezes seguidas.
