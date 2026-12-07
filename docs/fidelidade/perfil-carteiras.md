# Fidelidade: Perfil e Carteiras

Capturas com Playwright (`scripts/fidelity-perfil-carteiras.mjs`, dev com mocks, usuária seed Ana) em 1440, 414 e 390 px: `perfil-*.png`, `carteiras-*.png`. Comparação lado a lado (Figma 2x reduzido a 1x à esquerda, implementação à direita): `cmp-perfil-1440.png`, `cmp-carteiras-1440.png`. O Figma não tem frame mobile: o mesmo padrão visual foi adaptado (menu lateral vira faixa horizontal rolável; formulários em uma coluna). Medidas em 1440, 414 e 390: sem overflow horizontal (`overflowX` = 0).

## Corrigido após a primeira comparação
- Rótulos de 14 px para 15 px (largura medida do texto no Figma), espaço rótulo-campo 12 px e distância entre linhas ~103 px (`gap-y-7`).
- Menu ativo: só a barra lateral de 6 px (o fundo extra não existe no Figma); topo do conteúdo alinhado (30 px).
- Select "Rede" com chevron como no Figma (nativo com `appearance-none`).
- Dica "Opcional..." do ENS removida do campo (virou placeholder).

## Diferenças restantes (intencionais ou menores)
1. Perfil: o Figma tem "Apelido da carteira" na tela de perfil (parece cópia do frame de carteiras); omitido, pois pertence à carteira.
2. Perfil: o Figma tem um único "Salvar" para dados e senha; aqui são dois formulários (dados com "Salvar"; senha com "Alterar senha"), porque são endpoints distintos com erros próprios. "Salvar" fica abaixo do e-mail e o avatar ocupa a 3ª linha da coluna direita (no Figma está sob o ENS).
3. Avatar: texto de ajuda "PNG, JPEG ou WebP, até 512 KB." (não existe no Figma).
4. ENS: o ".eth" do Figma é um select; aqui é um rótulo fixo (não há outros sufixos no contrato).
5. Carteiras: o Figma repete Nome de exibição, Nome do perfil, E-mail, "Tipo de carteira" e ENS no mesmo formulário, e o "Código de indicação" é obrigatório; aqui o tipo é a seção (principal/secundária), os dados do perfil não se repetem e o código é opcional. "Adicionar" no topo direito da principal só aparece quando ela ainda não existe (formulário já aberto).
6. "Igual à carteira principal" é um checkbox (círculo no Figma) e copia os dados para o formulário da secundária.
7. Ícones do menu: lucide mais próximos (Megaphone para Ofertas, Heart para Lista de interesse), não os do Figma; avatar padrão é ícone de usuário (Figma usa ícone de imagem).
8. Header: no Figma aparece "Entrar" (frame sem sessão); com sessão a implementação mostra o avatar do usuário (comportamento da fatia de auth).
9. Página: o Figma termina no conteúdo; a implementação inclui o footer do site.
