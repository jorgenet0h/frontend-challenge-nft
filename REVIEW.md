# REVIEW: Kurio NFT Marketplace (semanas 5 e 6)

Descrição do PR `solucao` para `main`. As partes marcadas "A preencher por Jorge" são o julgamento do autor e foram deixadas em branco de propósito.

## 1. O que foi feito

App de marketplace de NFTs (React 19, TypeScript, TanStack Router e Query, Axios, MSW 2 com Socket.IO simulado) que roda sem backend, e os documentos do método RPI.

- **App:** catálogo com busca, filtros, ordenação e paginação na URL; detalhe com edições e favoritos otimistas; carrinho (visitante e conta) com cupom e cotação; checkout com carteira, revisão e pedido idempotente; recibo; perfil, avatar, senha e carteiras; Início completa; tempo real (`nft.updated`, `order.updated`) com reconciliação por REST.
- **Mocks:** 14 cenários determinísticos, `window.__mock`, persistência em `localStorage`, `?scenario=` e `?reset=1`.
- **Qualidade:** 248 testes Vitest, 184 testes Playwright (desktop e mobile, 12 fluxos mais regressão visual), auditoria de acessibilidade (axe 24 para 0), Lighthouse com 3 medições (metas atingidas).
- **Documentos RPI (contexto Catálogo):** `GLOSSARIO.md` (2 bounded contexts: Catálogo e Compra), `RESEARCH.md`, `docs/adr/0001-estado-do-catalogo-na-url.md`, spec enxuta com 5 critérios EARS e 3 cenários BDD (`docs/specs/catalogo-listagem.md`, OpenSpec em `openspec/`), feature implementada a partir deles.
- **Entrega:** `README.md` (setup, credenciais, cenários, reprodução de falhas), `ARCHITECTURE.md`, `docs/DEPLOY.md`, `vercel.json`, `docs/RELATORIO-FINAL.md` (saídas reais dos comandos).

Evidências e números completos: `docs/RELATORIO-FINAL.md`.

## 2. O que você deve revisar

Todas as decisões estão numeradas em `docs/DECISOES-PARA-REVISAO.md` (1 a 104), com alternativas. As mais importantes:

| Decisão | Por que revisar |
|---|---|
| 34 a 36 e 44 | Contextos Catálogo e Compra, feature escolhida (catálogo na URL) e OpenSpec: o enunciado pede que você confirme. |
| 6, 7, 8, 9 | Regras do mock que definem o comportamento do pedido: carrinho de visitante no cliente, chave de idempotência sem `quoteId`, estoque reservado na criação do pedido, liquidação por timer. |
| 17, 18, 87 | Fonte Roboto Mono (suposição) e cores amostradas; a borda dos campos foi clareada para passar em contraste, afastando-se do Figma. |
| 40, 58, 62, 74 a 79, 82, 83 | Desvios de escopo do Figma: filtros sem "Rede", slider por dois campos, formulário de pagamento reduzido, dois formulários no perfil, destaques da Home e conteúdo editorial estático. |
| 61, 63, 64 | Conexão de carteira simulada no cliente e política de revalidação/"Confirmar novo valor" no checkout. |
| 68, 72, 73 | Quem conecta o socket (só autenticado) e como o `EventGate` reconcilia REST e eventos. |
| 90, 91 | Dois bugs reais do app achados pelo E2E e corrigidos (carrinho vazio após login e retry com carrinho vivo). |
| 93, 103 | Baselines visuais só de Windows/Chromium. |
| 99, 100 | Deploy preparado e não executado. |

Desvios do Figma consolidados: `ARCHITECTURE.md` (tabela) e `docs/fidelidade/*.md` (por tela).

## 3. Riscos e limitações conhecidas

- **Deploy não executado** (o enunciado o torna obrigatório): roteiro em `docs/DEPLOY.md`; a URL pública ainda não existe e precisa ser validada depois (refresh das rotas, service worker, Socket.IO).
- **Fidelidade visual sem diff de pixel contra o Figma:** conferência lado a lado e medidas; a regressão visual automatizada compara com baselines do próprio app (geradas em Windows, podem falhar em outro SO).
- **Não cobertos por teste dedicado:** ping do Engine.IO (o mock envia `'2'` a cada 20 s; sem teste dedicado), timeout do Axios no jsdom (coberto no E2E), leitor de tela (nenhum foi usado), estados de erro no axe.
- **Detalhe mobile no Lighthouse:** LCP de 3,0 s (Performance 92, meta atingida), pois a imagem só é descoberta depois da API simulada.
- **Mock é uma simulação:** o "usuário de outra sessão" é emitido por `emitRaw`; sem rooms nem recuperação de estado do Engine.IO; token não verificável fora do mock.
- **Lint:** 11 avisos, 0 erros (decisão 102).
- **Imagens:** só 4 artes existem no Figma; recortes de resolução limitada e placeholders SVG a partir do 9º NFT.

## 4. Como verificar rápido

```bash
npm ci && npm run typecheck && npm run lint && npm test && npm run build
npx playwright install chromium && npm run test:e2e   # cerca de 3 min
npm run dev                                           # ana@example.com / Senha@123
```

## 5. Leitura crítica (A preencher por Jorge)

> A preencher por Jorge: o que o agente fez bem e o que fez mal ou a mais.

(em branco)

## 6. O que eu mudaria ou rejeitaria (A preencher por Jorge)

> A preencher por Jorge: decisões das seções 2 e 3 que você muda, aceita ou rejeita, e por quê.

(em branco)

## 7. Regras para o CLAUDE.md / próximos prompts (A preencher por Jorge)

> A preencher por Jorge: o que ensinar ao agente para a próxima vez.

(em branco)

## 8. Veredito (A preencher por Jorge)

> A preencher por Jorge: pronto para enviar, enviar com ressalvas ou refazer.

(em branco)
