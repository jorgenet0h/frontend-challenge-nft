# Fidelidade: design system (header, footer, componentes)

Screenshots Playwright/Chromium (`node scripts/fidelity-shots.mjs`, com `npm run dev` rodando), comparação `node scripts/fidelity-compare.mjs` (Figma em cima, implementação embaixo): `cmp-header-1440.png`, `cmp-footer-1440.png`, `cmp-header-414.png`; também `styleguide-1440.png`, `styleguide-414.png`, `menu-414.png`, `footer-414.png`, `header-*.png`.

## Header 1440 (cmp-header-1440.png)
Corrigido após a 1ª comparação: o contêiner estava com 1136 px (padding dentro do max-width) e agora tem 1200 px com margem 120; posições do logo (y 41), nav (y 36), ícones de 24 px e botão "Entrar" (x 1220-1320) batem a +-1 px; peso/espaçamento do logo e ícone do botão ajustados.
Diferenças restantes: o badge do carrinho só aparece com itens (verificado no styleguide com 6); o ícone do carrinho do Figma é outro desenho; logo um pouco mais pesado.

## Footer 1440 (cmp-footer-1440.png)
Corrigido: colunas (297/266/265 + resto), pitch de 303 px das faixas, tamanhos de fonte (14 px links, 17-18 px títulos), quebra de linhas, botão Enviar, espaço dos ícones sociais e largura do selo de carteiras.
Diferenças restantes: títulos de coluna um pouco mais pesados; ícones de redes sociais desenhados à mão; selo "Carteiras compatíveis" ~1-2 px de diferença; alturas ligeiramente diferentes na 1ª faixa. Nem toda a faixa foi re-comparada após o último ajuste fino do selo/botão.

## Mobile 414 (cmp-header-414.png, menu-414.png, footer-414.png)
O Figma mobile não traz header de site nem footer (tela de app). Implementado: logo + carrinho + menu (Sheet) e barra "Explorar coleções". Diferenças: sem botão de filtros (gradiente) e sem navegação inferior com botão central (fatias 3 e 9); footer mobile em coluna única sem referência no Figma. Sem overflow horizontal (medido: 0 px em 1440 e 414).

## Componentes
Não há frame do Figma para componentes isolados; conferidos contra detalhes dos frames (botão #d28a4c com texto escuro, inputs com borda `line`, diálogo com barra inferior laranja de 8 px, paginação com ativo preenchido, abas com sublinhado laranja). Diferença conhecida: skeleton com pouco contraste (surface -> surface-strong).
Não declaramos "igual": as diferenças acima permanecem.
