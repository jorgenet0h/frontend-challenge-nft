# Fidelidade: Login e Cadastro (fatia 2)

Comparação feita com `scripts/fidelity-auth.mjs` (Playwright, Chromium, DPR 1, `npm run dev` com mocks). Figma (2x, reduzido a 1x) à esquerda e implementação à direita em `cmp-auth-{login,register}-{1440,414}.png`; capturas completas em `auth-{login,register}-{1440,414}.png`. Sem overflow horizontal nos dois viewports.

## Desktop 1440 (modal 500 px, a 158 px do topo)
Igual: largura/posição do modal, barra inferior laranja, abas "Entrar | Criar conta" com divisor laranja, campos de 40 px, botão primário de 44 px, divisor "Ou continue com" de borda a borda, botões Google/Facebook de 40 px, "Esqueceu a senha?" alinhado à direita.

Diferenças restantes:
- Texto de descrição um pouco mais pesado e quebrando em outro ponto ("perfil de / criador" no Figma vs "perfil de criador." na linha seguinte).
- No Figma o campo de senha do login aparece preenchido e focado (estado de exemplo); aqui os campos começam vazios com foco no e-mail e anel de foco acessível visível.
- O modal acaba ~8 px mais baixo no login (altura 608 vs ~600) por espaçamento inferior.
- Fundo da página atrás é o placeholder da Home (a Home real entra na fatia 3).

## Mobile 414 (tela cheia)
Igual: logo KURIO, título, campos de 50 px (pitch 62), botão de 60 px, divisor, botões sociais, link de troca "Novo na Kurio? Crie uma conta" / "Já tem uma conta? Entre", textos "Criar perfil" e "Criar perfil de colecionador".

Diferenças restantes:
- Cantos arredondados e entalhe do aparelho do frame não são reproduzidos (é a moldura do dispositivo).
- O Figma centraliza o placeholder "Nome de usuário" (inconsistência do frame); aqui fica alinhado à esquerda como os demais.
- Botão de fechar (X) no canto superior direito não existe no frame; mantido por acessibilidade (Esc também fecha).
- Anel de foco no primeiro campo ao abrir.
- Deslocamentos verticais de até ~4 px entre blocos.
