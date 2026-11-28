# Decisões para revisão

Formato: **decisão** — alternativas — motivo.

1. **Frames do Figma estão em 2x** (desktop 2880 px, mobile 828 px) — converto medidas para 1x dividindo por 2. Mobile exportado com 828×1792 (só o viewport), então abaixo da dobra segue o padrão do desktop.
2. **Roteamento por código (code-based routes)** do TanStack Router — alternativa: file-based com plugin/codegen — motivo: menos peças e sem passo de geração.
3. **Lint: oxlint** (já vem no template Vite) — alternativa: ESLint — motivo: mais simples.
4. **TypeScript 7 (nativo)** vindo do template Vite atual; mantido.
5. **Pasta de Downloads** do Figma: `C:\Users\jorge\Downloads\Frontend Challenge (cópia)` (Desktop/ e Mobile/), todos os 15 frames presentes.
6. **Carrinho de visitante no cliente** (localStorage), com `POST /cart/merge` ao autenticar; `POST /quote` é sem estado (recebe itens, cupom e rede), servindo visitante e usuário — alternativa: carrinho de visitante no servidor com id anônimo — motivo: mais simples e sem identidade anônima.
7. **Chave de idempotência não inclui o `quoteId`**: o conteúdo é itens, cupom, rede, carteira e colecionador — alternativa: incluir `quoteId` — motivo: um retry após timeout com a mesma chave deve recuperar o pedido mesmo que a cotação tenha mudado depois.
8. **Estoque é reservado na criação do pedido** (via `mutateNft`, emitindo `nft.updated`) e devolvido se o pedido for recusado; o carrinho do servidor só é esvaziado dos itens comprados na confirmação — alternativa: abater só na confirmação — motivo: evita vender o mesmo estoque a dois pedidos pendentes.
9. **Liquidação do pedido** por timer (1,5 s x escala de latência) no runtime do mock, reagendada ao recarregar a página para pedidos pendentes persistidos; `__mock.setAutoSettle(false)` + `__mock.settleOrder(id, outcome)` permitem testar o estado pendente — alternativa: liquidar sob demanda no GET — motivo: o evento `order.updated` precisa sair do mesmo caminho.
10. **Carteiras**: no máximo uma principal e uma secundária (409 `WALLET_SLOT_TAKEN`), endereço duplicado 409 `WALLET_EXISTS`; campos `ensName`, `label` (apelido) e `referralCode` (opcional) existem no contrato; "Igual à carteira principal" fica como comportamento de UI (preencher o formulário), sem campo na API; trocar a principal exige antes alterar a existente (PATCH), sem rebaixamento automático — motivo: simplicidade.
11. **Perfil**: `name`, `displayName`, `username` (único), `ensName` (`*.eth`), `email`, `avatarUrl` (data URL PNG/JPEG/WebP até 512 KB, validado no mock). Troca de senha exige a atual e gera novo sal.
12. **Imagens dos 8 primeiros NFTs** apontam para `/nfts/<slug>-<numero>.png` (ex.: `/nfts/emerald-ape-042.png`); os recortes do Figma entram na fatia 1 (design system). Os demais usam SVG inline determinístico.
13. **Redes**: `ethereum` 0.016, `polygon` 0.002, `base` 0.001 ETH de taxa fixa; cenário `server-error` não afeta rotas de autenticação para permitir login durante o teste; `flaky` falha as requisições de índice 0, 3, 6...
14. **Códigos de erro**: 401 `SESSION_INVALID` (sem token ou token desconhecido) e `SESSION_EXPIRED` (token expirado); 403 `FORBIDDEN` para pedido de outro usuário; 422 `VALIDATION_ERROR`/`COUPON_*`/`WALLET_REQUIRED`/`QUANTITY_LIMIT`; 409 para conflitos (`EMAIL_TAKEN`, `AVAILABILITY_CONFLICT`, `QUOTE_CHANGED`, `IDEMPOTENCY_CONFLICT`...).
15. **Socket do mock**: eventos `nft.updated` vão a todas as conexões; `order.updated` só à conexão cujo `auth.token` (lido do pacote bruto `40{...}`) pertence ao dono. `connectRealtime` retorna um handle síncrono `{ gate, ready, disconnect }` (o import dinâmico é assíncrono) — alternativa: retornar Promise — motivo: `disconnect()` seguro em cleanup de efeitos React.
16. **`window.__mock`** inclui, além dos métodos pedidos, `getScenario`, `scenarios`, `setAutoSettle` e `settleOrder`. `reset()` não altera a escala de latência.
17. **Tipografia: Roboto Mono** (`@fontsource-variable/roboto-mono`) — alternativas: Space Grotesk/Inter (proporcionais), JetBrains Mono — motivo: o Figma é monoespaçado e a largura por caractere (0,6 em) coincide. Suposição registrada em ARCHITECTURE.md.
18. **Cores do Figma** (amostras de pixel): fundo `#140d0a`, superfície `#241612`, faixa do footer `#38220f`, primário `#d28a4c`, texto `#f5f1eb`, texto suave `#cfb28c`, destaque `#e89b55`, linha `#8b5b33`, borda `#3f2319`. `danger`/`success` escolhidos por contraste.
19. **Recortes de NFT duplicados**: o Figma repete 4 artes; os 8 primeiros NFTs apontam para arquivos distintos com o mesmo conteúdo (nomes exigidos pelos fixtures) — alternativa: alias no fixture — motivo: não mexer nos fixtures.
20. **Rotas provisórias com placeholder**; `/` já valida `?q=` (busca do header) e a fatia do catálogo estende o schema. `/styleguide` fica no app como página de referência visual.
21. **Header sem contador real** (`cartCount=0` até a fatia 5) e "Entrar" mostra aviso até o modal da fatia 2.
22. **Toast próprio sobre Radix Toast** (região aria-live), em vez de biblioteca externa.
23. **Mobile**: menu em Sheet em vez da navegação inferior do Figma (ver ARCHITECTURE.md).
24. **Links "Coleções" do footer** apontam para `/` até o catálogo ter filtros na URL.
