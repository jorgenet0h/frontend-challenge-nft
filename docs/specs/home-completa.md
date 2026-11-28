# Spec: Início completa (hero, destaques, promoções, blog)

Fatia à parte do catálogo. A ADR 0001 deixou hero/destaques/promoções/blog fora de escopo e **não é alterada**: o catálogo, a URL e seus testes seguem iguais. Esta fatia só acrescenta blocos em volta de `CatalogoPage`.

## Decisão

- Rota `/` renderiza `InicioPage` (`src/inicio/`): `Hero` + `CatalogoPage` + `Promos` + `Blog`. O rodapé (com "Antecipe-se ao próximo lançamento") já é global.
- **Hero / "Destaques"**: texto de boas-vindas (editorial) e o NFT em destaque vindo da API (`GET /nfts?tab=trending&sort=recent&pageSize=3`). Os três pontos do Figma viram um seletor real de 3 destaques (botões com `aria-pressed`, sem rotação automática). Sem dados: mensagem "Nenhum NFT em destaque no momento."; sem dado fictício na UI.
- **Promoções e blog "Diário da Cunhagem"**: conteúdo editorial estático em `src/inicio/conteudo-editorial.ts` (não são respostas de API; o backend não tem blog nem promoções). Botões "Explorar" (promo) e "Ler mais" (artigo) chamam `useUnavailable` ("Indisponível nesta demonstração") e não simulam sucesso.
- "EXPLORAR" do hero é âncora para `#catalogo` (função real).
- O `h1` visível passa a ser o do hero; o título sr-only do catálogo vira `h2`.

## Desempenho (LCP/CLS)

- Hero: caixa quadrada de largura fixa por breakpoint (skeleton com as mesmas dimensões enquanto carrega); `<img width=450 height=450 fetchpriority="high" decoding="async">`.
- Promos e blog: `loading="lazy"`, `width`/`height` e `aspect-ratio` definidos.
- A arte do destaque só é conhecida depois da resposta da API; por isso o LCP do hero depende da API (mitigado pelo skeleton de mesmo tamanho). `staleTime` 30 s.

## Critérios (EARS)

1. Quando a Início carregar, o hero deve exibir o primeiro NFT "Em alta" da API com `alt` e link para `/nft/:id`.
2. Quando o colecionador acionar um ponto do hero, o NFT correspondente deve ser exibido e o ponto marcado com `aria-pressed="true"`.
3. Se a API não devolver NFTs em alta, o hero deve exibir a mensagem de ausência, sem conteúdo inventado.
4. Quando o colecionador acionar "Explorar" (promoção) ou "Ler mais" (artigo), a tela deve avisar "Indisponível nesta demonstração" e não deve navegar nem simular sucesso.
5. As imagens abaixo da dobra devem ser `lazy` e ter dimensões declaradas.

Testes: `src/inicio/inicio-ui.test.tsx`.
