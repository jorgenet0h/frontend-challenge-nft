# Spec: Design system e layout base (fatia 1)

## Objetivo
Tokens extraídos do Figma, componentes shadcn/ui (Radix + cva + Tailwind v4), layout base (Header, Footer, Container) e esqueleto de rotas do TanStack Router, sem implementar as telas.

## Cenários (Gherkin)
```gherkin
Cenário: Tokens vêm do Figma
  Dado os PNGs em docs/figma
  Quando rodo "npm run tokens"
  Então docs/fidelidade/tokens.json lista fundo, superfície, botão, texto e borda
  E src/index.css declara essas cores em @theme

Cenário: Skeleton respeita movimento reduzido
  Dado um Skeleton com className "h-64 w-full"
  Então ele mantém as dimensões e tem a classe motion-reduce:animate-none

Cenário: Diálogo acessível
  Quando aciono o gatilho de um Dialog
  Então role="dialog" aparece com o título, o foco fica preso e Esc fecha devolvendo o foco

Cenário: Ação fora de escopo não simula sucesso
  Quando clico em "Criadores" ou numa rede social
  Então um aviso aria-live "Indisponível nesta demonstração" é anunciado

Cenário: Layout responsivo
  Dado viewport 1440 ou 414
  Então o conteúdo tem 1200 px (margem 120) no desktop, 24 px de gutter no mobile e não há overflow horizontal
  E no mobile o menu abre num Sheet com foco preso

Cenário: Rotas
  Dado /, /nft/$id, /cart, /checkout, /profile, /wallets e uma URL inexistente
  Então cada uma renderiza dentro do layout (a inexistente mostra o 404)
```

## Gate
`npm run typecheck && npm run lint && npm test && npm run build` verdes; screenshots comparados em docs/fidelidade/design-system.md.
