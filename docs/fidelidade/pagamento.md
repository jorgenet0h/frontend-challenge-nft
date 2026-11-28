# Fidelidade: pagamento e confirmação

Capturas por `node scripts/fidelity-pagamento.mjs` (com `npm run dev` rodando): `pagamento-1440.png`, `pagamento-414.png`, `revisao-1440.png`, `aguardando-1440.png`, `confirmacao-1440.png` e comparações `cmp-pagamento-1440.png`, `cmp-pagamento-414.png`, `cmp-confirmacao-1440.png` (Figma à esquerda). Figma a 2x, medidas divididas por 2. Dados: itens dos frames (desktop 2, 6, 9; mobile 1, 1, 2, 2), usuária ana.

## Medidas (1440)
| Item | Figma (1x) | Implementação |
|---|---|---|
| Coluna do resumo | x 915, 405 px | x 915, 405 px |
| Linhas de item | 405 x ~70, passo ~82 | 405 x 70, passo 82 |
| Botão "Confirmar compra" | 405 x ~45 | 405 x 45 |
| Modal de confirmação | 578 px, centrado | 578 px, centrado |
| Overflow horizontal | n/a | 0 em 1440 e 414 |

## Correções após a primeira captura
- Nome do NFT truncava ("Emerald Ape #0…") e o total "16.11 ETH" quebrava em duas linhas: fonte do nome reduzida, total com `nowrap`.
- Campo de e-mail/Rede reordenados para a mesma grade de duas colunas do Figma.

## Diferenças que permanecem
- Formulário: Figma tem Rede/endereço/tipo de carteira/ENS/código de indicação/"Usar outra carteira?"; aqui só nome, usuário, e-mail, rede, observação e a seleção das carteiras reais (decisão 62). Campos vêm preenchidos pelo perfil.
- Os três provedores aparecem como radios simples (o Figma tem chip "MetaMask · WalletConnect · Coinbase" e ícones); a conexão simulada (aprovar/recusar/desconectar) não existe no Figma.
- Mobile: o Figma é um painel "Pagamento com carteira" (seta de voltar, cartões de carteira primeiro, provedores com ícones, total e botão em degradê fixos no rodapé). Aqui a página empilha formulário, carteiras, resumo, provedores e botão; o botão é pílula, sem degradê. É a maior diferença restante.
- Itens mostram "Edição: 1/10" em vez de "ID do token: #0042" (não existe no contrato). Desconto aparece como "(-) 0.00 ETH".
- Confirmação: ícone é um envelope com check (lucide) no lugar da arte "THANK YOU"; mostra Subtotal e Desconto além de taxa e total; carteira exibe o rótulo real ("Carteira principal"), a data é a real; o bloco de metadados quebra em duas linhas por causa do texto mais longo; ao lado do botão "Ver no Etherscan" há "Continuar explorando"; a barra laranja inferior existe (`border-b-8`). Fundo da página atrás do modal mostra o conteúdo da rota `/order/$id`, não a tela em branco do Figma.
- Cabeçalho logado mostra avatar em vez de "Entrar" (estado diferente do frame).
