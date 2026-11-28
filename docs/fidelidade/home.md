# Fidelidade: Início completa

Capturas por `PROMO_Y=2470 node scripts/fidelity-home.mjs` (com `npm run dev`): `home-1440.png`, `home-414.png` (página inteira) e comparações `cmp-home-hero-1440.png`, `cmp-home-promos-1440.png` (Figma à esquerda, implementação à direita) e `cmp-home-414.png`. Medidas do DOM no Chromium (1x).

## Medidas (1440)

| Item | Figma (1x) | Implementação |
|---|---|---|
| Imagem do hero | 870 a 1320, y 101 a 551 (450 x 450) | 870, y 101, 450 x 450 |
| Texto do hero | x 160 | x 160 |
| Promoção (imagem) | 286 x 250, x 120 | 286 x 250, x 120 |
| Promoções (2 colunas) | 586 cada, vão 28 | 586, vão 28 |
| Cartão do blog | 268 x ~370 | 282 x 363 (4 colunas ocupando os 1200) |
| Overflow horizontal | n/a | 0 em 1440 e 414 |

## Diferenças (conscientes)

- O Figma lista 4 cartões de blog com 268 px alinhados à esquerda, deixando 72 px vazios à direita; aqui a grade ocupa os 1200 px (282 px por cartão).
- O Figma trunca o texto da segunda promoção ("...que definem a"); o texto foi encurtado para caber inteiro.
- O hero do Figma não mostra nome e preço; foi acrescentado um selo sobre a arte (desktop) com nome e preço do NFT, pois o hero é o "Destaque" do enunciado e vem da API.
- Os três pontos do Figma são iguais; aqui o ponto ativo é um traço mais largo (estado não depende só de cor) e são botões com 24 px de área.
- Mobile: o Figma mostra uma ilustração com dois NFTs sobrepostos e fundo com círculos; aqui o cartão do hero traz texto e a arte do NFT em destaque (128 px). O título é o do desktop ("Seja dono do futuro da arte digital"). Busca com botão de filtros ao lado, selo "RARO" e navegação inferior seguem fora desta fatia (ver `catalogo.md`).
- Promoções e blog no mobile empilham em uma coluna (o Figma mobile só mostra a primeira tela); 768: promoções em uma coluna, blog em 2.
- O catálogo é mais alto que o do Figma (filtros da ADR D4), então promoções e blog começam mais abaixo (y 2493 contra 2116).
- A "Rede" e as artes: promoções e blog reaproveitam os recortes de `public/nfts/` (os mesmos usados nos NFTs do mock).
