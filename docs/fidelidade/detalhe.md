# Fidelidade: detalhe do NFT

Capturas por `node scripts/fidelity-detalhe.mjs` (com `npm run dev` rodando): `detalhe-1440.png`, `detalhe-768.png`, `detalhe-414.png`, `detalhe-390.png` (página inteira) e comparações `cmp-detalhe-1440.png` (Figma à esquerda, implementação à direita, primeira dobra) e `cmp-detalhe-414.png`. Figma lido a 2x, medidas divididas por 2.

## Medidas (1440)

| Item | Figma (1x) | Implementação |
|---|---|---|
| Miniaturas | 100x100, x 120, passo 116 | 100x100, x 120, passo 116 |
| Caixa da imagem | x 248, 444x444, arte 404 | x 248, 444x444, arte 404 |
| Coluna de informações | começa em x 725 | x 725 |
| Overflow horizontal | n/a | 0 em 1440, 768, 414 e 390 |

## Diferenças encontradas e correções

Corrigidas depois da primeira captura:
- A galeria ficava fora de ordem na grade (a coluna de informações vinha antes); corrigido com `order` nas três colunas.
- Coluna de miniaturas esticava até a altura da linha; passou a `self-start`.
- Botões de quantidade aumentados (36 px).

Diferenças que permanecem (decisão ou limite do contrato):
- Avaliações: o Figma mostra "19 avaliações" e nota 4.8; sem dado na API, mostramos estrelas e "Avaliações de colecionadores" como ação indisponível (sem número inventado).
- Descrição e bloco "Detalhes do NFT" usam o texto do mock, não o texto longo do Figma (Rede, Contrato, Direitos autorais não existem no contrato).
- Miniaturas: o contrato tem uma só imagem; as 4 miniaturas repetem a arte (como no Figma, que repete a mesma).
- Chip "ABERTA" é um indicador de estado da edição selecionada (não botão); vira "ESGOTADA" quando for o caso.
- Acréscimos funcionais ausentes do Figma: botão de carrinho ao lado de "Comprar", linha "Disponíveis / Limite por pedido", texto "esgotada" nos chips, botões "Atividade", "Fazer oferta" e "Acompanhar" (indisponíveis).
- "Mais desta coleção" é grade de até 5 cards reais da coleção, sem carrossel/pontos.
- Mobile: o Figma não tem cabeçalho nem miniaturas, tem seta de voltar, nota em pílula, ID/coleção antes da barra de compra e imagem cortada; aqui o cabeçalho global permanece, há trilha "Início / Mercado" e a ordem é título, descrição, edição, quantidade/preço/compra, ID/coleção/atributos.
- Cabeçalho desktop: contador do carrinho vem do estado real (sem "6" fixo).
- Tipografia: Roboto Mono como substituta (ARCHITECTURE.md).

Não há comparação pixel a pixel automatizada; a conferência foi visual lado a lado mais as medidas acima.
