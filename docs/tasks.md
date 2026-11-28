# Tasks da Semana 7 (escritas à mão, formato do TASKS-TEMPLATE)

O Spec Kit não foi instalado (`specify` ausente; o projeto já usa OpenSpec e o app está pronto), então este arquivo é manual. Os gates (testes) foram escritos e commitados ANTES de rodar o agente. Quem roda o gate é o autor; o agente não é prova.

## Task T001

**1. O quê**: função pura `countActiveFilters(search: CatalogoSearch): number` exportada de `src/catalogo/search.ts`. Conta `q`, `collection`, `category`, `availability` e `tab` (1 cada); a faixa de preço conta 1 (mesmo com `minPrice` e `maxPrice`); `sort` e `page` não contam.

**2. De onde vem**: EARS #1 do catálogo (estado na URL, `docs/specs/catalogo-listagem.md`); base para um selo de filtros ativos no mobile.

**3. Gate**:

```bash
npx vitest run src/catalogo/contar-filtros.test.ts && npm run typecheck && npm run lint
```

**4. Critério além do gate**: não duplicar a lógica de `hasActiveFilters`; sem abstração nova além da função; sem tratamento de erro falso (a função não lança).

**5. Se falhar 3x**: reviso primeiro o gate (a regra do preço pode estar ambígua), depois a task.

## Task T002

**1. O quê**: função pura `isSameWalletAddress(a: string, b: string): boolean` exportada de `src/conta/carteiras/schemas.ts`. Compara ignorando espaços nas pontas e maiúsculas/minúsculas; string vazia (ou só espaços) nunca é igual.

**2. De onde vem**: `REVIEW.md` §6, "Igual à carteira principal gera 409" (limitação de UX conhecida).

**3. Gate**:

```bash
npx vitest run src/conta/carteiras/mesmo-endereco.test.ts && npm run typecheck && npm run lint
```

**4. Critério além do gate**: sem dependência nova (nada de lib de checksum); sem nome genérico (`utils`, `helper`); sem reimplementar a normalização que já existe no projeto, se houver.

**5. Se falhar 3x**: reviso o gate (EIP-55 pode estar implícito), depois a task.

## Task T003

**1. O quê**: no formulário da carteira secundária, se o endereço for igual ao da principal (usando T002), não enviar a requisição e mostrar no campo de endereço "Este endereço já é o da carteira principal" (`aria-invalid="true"`).

**2. De onde vem**: `REVIEW.md` §6, mesma origem da T002. Depende da T002.

**3. Gate**:

```bash
npx vitest run src/conta/carteiras/carteiras-ui.test.tsx && npm run typecheck && npm run lint
```

(inclui o teste novo "T003" e os 9 testes já existentes do arquivo; o teste de 409 do servidor foi ajustado para simular o erro por MSW com outro endereço, preservando a cobertura do caminho do servidor.)

**4. Critério além do gate**: usar `isSameWalletAddress` (sem comparar strings de novo no formulário); sem `try/catch` falso; sem estado novo desnecessário; o tratamento do 409 do servidor continua existindo.

**5. Se falhar 3x**: reviso a task (talvez falte dizer onde a validação mora: `superRefine` ou no `onSubmit`), antes de culpar o agente.
