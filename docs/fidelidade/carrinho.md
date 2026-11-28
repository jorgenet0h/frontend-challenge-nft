# Fidelidade: carrinho

Capturas por `node scripts/fidelity-carrinho.mjs` (com `npm run dev` rodando): `carrinho-1440.png`, `carrinho-414.png` (página inteira) e comparações `cmp-carrinho-1440.png` / `cmp-carrinho-414.png` (Figma à esquerda, implementação à direita, primeira dobra). Figma lido a 2x, medidas divididas por 2. Dados da captura: quantidades dos frames (desktop 2, 6, 9; mobile 1, 1, 2, 2).

## Medidas (1440)

| Item | Figma (1x) | Implementação |
|---|---|---|
| Tabela | x 120, 782 px | x 120, 782 px |
| Linhas (y, altura) | 169, 251, 333; 70 px | 169, 251, 333; 70 px |
| Resumo | x 988, 332 px | x 988, 332 px |
| Campo do cupom | y 205, 40 px | y 205, 40 px |
| Botão final | y 444, 41 px | y 441, 41 px |
| Overflow horizontal | n/a | 0 em 1440 e 414 |

## Correções após a primeira captura
- Linhas e resumo estavam 12 px abaixo do Figma (margem do grid); corrigido.
- Rótulo "Desconto do lançamento" quebrava em duas linhas; fonte e `nowrap` ajustados.
- Mobile: o preço da linha mostra o total da linha (como no Figma, 1.79 x 2 = 3.58); nome longo cortava o texto; a linha agora cresce (`min-h-[100px]`).

## Diferenças que permanecem
- Botão: o Figma diz "Conectar e finalizar"; aqui "Finalizar compra" (pedido do escopo; a conexão de carteira é da fatia 6).
- Cabeçalho da coluna de quantidade: Figma "Edições"; aqui "Quantidade" (é o controle de quantidade); a edição aparece em "Edição: 1/10" sob o nome (no desktop do Figma há "ID do token", que não existe na cotação).
- Botões +/- têm 24 px no desktop (Figma 18 px) por alvo de toque; lixeira visível sempre, no mobile abaixo do stepper (o Figma a sobrepõe ao "+").
- Desconto aparece como "(-) 0.00 ETH" (Figma "(-) 00.00"); valores vêm da cotação sem padding artificial. Subtotal/total mobile diferem do Figma porque o Figma usa preços inconsistentes com o catálogo (Golden Beat 0.99 x 2 aparece como 1.98, mas o subtotal 8.92 do frame não fecha com as linhas); mostramos o que a API cota.
- "Colecionadores também viram": 5 cards reais do catálogo (os 5 primeiros), sem pontos de carrossel; o Figma mostra outra seleção.
- Mobile: sem seta de voltar; o cabeçalho global permanece; o painel de resumo é parte do fluxo (no Figma é fixo no rodapé, com cantos superiores arredondados e o botão em degradê).
- Seletor de rede inexistente no frame, portanto ausente.
- Fonte: Roboto Mono (substituta, ver ARCHITECTURE.md); contador do cabeçalho é o real.
