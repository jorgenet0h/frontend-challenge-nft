# Spec: Autenticação e sessão (fatia 2)

## Objetivo
Login e Cadastro como modais (estado na URL), validação com react-hook-form + zod, erros de campo vindos da API, retorno ao fluxo anterior (`redirect` seguro), proteção de rotas privadas, sessão restaurável após refresh, carrinho de visitante mesclado ao autenticar, logout/troca de usuário/expiração limpando o cache privado e desconectando o realtime.

## Contrato público
- Search params globais: `?auth=login|register` abre o modal; `?redirect=<caminho interno>` é o destino pós-login.
- Rotas privadas: `/checkout`, `/profile`, `/wallets` (`beforeLoad` redireciona para `/?auth=login&redirect=<destino>`).
- Chaves de cache privado (`src/lib/query-keys.ts`) sempre com `userId`: `cart`, `favorites`, `profile`, `wallets`, `orders`, `quote`.

## Cenários (Gherkin)
```gherkin
Cenário: Validação no cliente
  Dado o modal de login aberto
  Quando envio o formulário vazio
  Então vejo "E-mail inválido" e "Informe a senha"
  E os campos têm aria-invalid="true" e aria-describedby apontando para a mensagem

Cenário: Erro de campo vindo da API
  Dado o cenário "register-conflict" (ou um e-mail já cadastrado)
  Quando crio a conta
  Então o erro "Este e-mail já está cadastrado" aparece associado ao campo e-mail e o foco vai para ele

Cenário: Redirect seguro
  Dado "?auth=login&redirect=//evil.com" ou "https://evil.com"
  Então o redirect é descartado
  E "/checkout" é aceito

Cenário: Rota privada exige sessão
  Quando acesso /checkout sem sessão
  Então chego em "/" com o modal de login e redirect=/checkout
  E após entrar sou levado a /checkout

Cenário: Logout e troca de usuário limpam o cache
  Dado dados privados da Ana em cache e uma conexão realtime registrada
  Quando faço logout (ou entro como Bruno)
  Então o cache privado é removido, o público é mantido e o realtime é desconectado

Cenário: Carrinho de visitante
  Dado itens no carrinho local de visitante
  Quando faço login
  Então os itens são mesclados via /cart/merge, o carrinho local é esvaziado e o contador do Header reflete o carrinho da conta

Cenário: Sessão expirada
  Dado que estou autenticado em /checkout
  Quando a sessão expira
  Então um aviso acessível aparece e o modal de login abre com redirect=/checkout, sem sair da página

Cenário: Fora de escopo
  Quando clico em "Esqueceu a senha?" ou "Continuar com Google/Facebook"
  Então vejo "Indisponível nesta demonstração" (role=status) e nenhuma sessão é criada
```

## Gate
`npm run typecheck && npm run lint && npm test && npm run build`; fidelidade em `docs/fidelidade/auth.md`.
