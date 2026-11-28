# Fidelidade: catálogo (Início)

Capturas geradas por `node scripts/fidelity-catalogo.mjs` (com `npm run dev` rodando): `catalogo-1440.png`, `catalogo-768.png`, `catalogo-414.png`, `catalogo-390.png` (página inteira). Comparações lado a lado: `cmp-catalogo-1440.png` (Figma em cima, implementação embaixo, região do catálogo a partir de y 640 no Figma) e `cmp-catalogo-414.png` (Figma à esquerda, implementação à direita, primeira tela mobile). Medidas feitas no DOM do Chromium (1x).

## Medidas

| Item | Figma (1x) | Implementação |
|---|---|---|
| Contêiner | 120 a 1320 (1200) | 120 a 1320 |
| Sidebar de filtros | 310 de largura, x 120 | 310, x 120 |
| Coluna da grade | começa em x 478 | começa em x 478 |
| Cards (3 colunas) | 258 de largura, x 478/770/1062 | 258, x 478/770/1062 |
| Caixa da arte | 258 x 300, arte 250 x 250 | 258 x 300, arte 250 x 250 |
| Passo entre linhas | 428 | 426 |
| Overflow horizontal | n/a | 0 em 1440, 768, 414 e 390 |

## Diferenças encontradas e correções

Corrigidas depois da primeira comparação:
- Cards: nome e preço ficam fora da caixa (só a arte tem fundo), nome em 16 px e preço em 18 px bold; a primeira versão envolvia tudo numa caixa e usava 14 px.
- Grade: coluna começando em 478 (gap de 48 entre sidebar e grade) e gap horizontal de 34 entre cards; a primeira versão tinha 470 e 38.
- Abas e "Ordenar por" em 15 px no desktop; no mobile 14 px com gap menor para caber numa linha em 414.
- Preço antigo sem tachado (o Figma mostra texto simples mais claro).
- Títulos dos grupos de filtro em 18 px.
- Arte do card com 250 px (a primeira versão tinha 256).

Diferenças que permanecem (decisão da ADR-0001 ou limite do contrato):
- Sem hero, "NFT em destaque", promoções, blog e bloco de newsletter da Home: fora desta fatia (ADR, lacuna 2). O rodapé global já existe e é o do design system.
- Sidebar: o Figma lista "Coleções" com nove itens, contagens e o grupo "Rede"; aqui há "Coleções" e "Categorias" com os valores do mock, sem contagens e sem "Rede" (ADR D4). Os itens são botões de rádio (seleção única, acessíveis) e não linhas de texto laranja; a lista fica mais alta que a do Figma.
- Faixa de preço: dois campos com rótulo e "Aplicar" no lugar do slider com a legenda "Preço: 0,02 - 12,30 ETH" (ADR D4/D6).
- Seletor de ordenação: o chevron fica à direita sem sobrepor o texto (no Figma o texto encosta no ícone).
- Mobile: o Figma mostra busca com botão de filtros ao lado, hero compacto, cards cuja caixa envolve o texto, selo "RARO", coração e navegação inferior. Implementado: busca do cabeçalho existente, botão "Filtros" (Sheet) abaixo das abas, cards iguais aos do desktop em 2 colunas; selo, coração e navegação inferior ficam para outras fatias. Em 390 as abas quebram em duas linhas.
- Imagens: os 8 primeiros NFTs usam as artes recortadas do Figma; os demais, o placeholder SVG do mock.
- Tipografia: Roboto Mono como substituta da fonte do Figma (ARCHITECTURE.md).

Não há comparação pixel a pixel automatizada (sem `playwright.config` nem regressão visual; ADR lacuna 18). A conferência foi visual, lado a lado, mais as medidas acima.
