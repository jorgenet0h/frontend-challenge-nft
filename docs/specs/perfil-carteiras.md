# Spec: Perfil e Carteiras (fatia 8)

Contexto: Conta e sessão (suporte transversal). Código em `src/conta/perfil/` e `src/conta/carteiras/`; casca compartilhada (menu lateral) em `src/conta/`.

## Objetivo
O colecionador autenticado edita seus dados, avatar e senha em `/profile` e cadastra/edita a carteira principal e a secundária em `/wallets`, com validação no cliente (zod) e erros de campo vindos da API, em desktop e mobile. Alterações confirmadas persistem após refresh (o mock persiste) e refletem no Header e no checkout.

## Escopo
- `/profile` e `/wallets` privadas (guarda já existente).
- Menu lateral do Figma: Dados do perfil e Carteiras funcionam; Atividade, Lista de interesse (watchlist), Ofertas, Arquivos baixados e Suporte exibem "Indisponível nesta demonstração" e não navegam.
- Fora do escopo: recuperação de senha, "Nome" completo (não aparece no Figma), tipo de carteira como campo (é a seção).

## Critérios (EARS)
1. Quando a página carrega, o sistema deve mostrar skeleton e, na falha, mensagem com "Tentar novamente".
2. Quando o formulário tem campo inválido, o sistema deve marcar `aria-invalid`, associar o erro por `aria-describedby` e focar o primeiro campo inválido.
3. Quando a API devolve erro de campo (e-mail ou usuário em uso, senha atual incorreta, endereço duplicado), o sistema deve exibi-lo no campo.
4. Quando o arquivo de avatar não é PNG, JPEG ou WebP, ou passa de 512 KB, o sistema não deve enviá-lo e deve explicar o motivo.
5. Quando perfil ou avatar mudam, o sistema deve atualizar `sessionStore` (Header) e o cache `queryKeys.profile(userId)`.
6. Quando uma carteira muda, o sistema deve invalidar `queryKeys.wallets(userId)`.
7. Os dados são isolados por usuário (chaves com `userId`, cache privado limpo na troca de sessão).

## Cenários (Gherkin)
```gherkin
Funcionalidade: Perfil
  Cenário: Editar dados com erro de campo da API
    Dado que Ana está em /profile
    Quando troca o e-mail por "bruno@example.com" e salva
    Então o campo E-mail mostra "Este e-mail já está cadastrado" e recebe foco

  Cenário: Salvar dados e ver no Header
    Quando Ana troca o nome de exibição para "Ana Maria" e salva
    Então o Header mostra "Ana Maria" e, após remontar a tela, o valor persiste

  Cenário: Avatar inválido
    Quando Ana escolhe um arquivo GIF ou maior que 512 KB
    Então nada é enviado e aparece o motivo

  Cenário: Avatar válido e remoção
    Quando Ana escolhe um PNG válido
    Então vê a pré-visualização com texto alternativo e o avatar é salvo; "Remover" volta ao ícone padrão

  Cenário: Alterar senha
    Quando informa senha atual errada, vê o erro no campo
    E com confirmação diferente da nova, vê o erro no campo confirmação
    E com dados corretos, vê o sucesso e consegue entrar com a nova senha

Funcionalidade: Carteiras
  Cenário: Cadastrar a primeira carteira
    Dado que Bruno não tem carteira
    Quando preenche apelido, rede e endereço válidos e salva
    Então a carteira principal aparece e o checkout a lista

  Cenário: Validar endereço
    Quando o endereço não é 0x + 40 hexadecimais, o campo mostra o erro

  Cenário: Editar e conflito
    Quando Ana edita o apelido, persiste; quando repete na secundária o endereço da principal, vê "Esta carteira já está cadastrada"

  Cenário: Fora do escopo
    Quando clica em "Atividade", aparece "Indisponível nesta demonstração" e a rota não muda
```

## Gate
`npm run typecheck && npm run lint && npm test && npm run build`
