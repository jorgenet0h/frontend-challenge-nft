# Deploy na Vercel (preparado, NÃO executado)

O deploy é obrigatório na entrega, mas depende de conta e autorização do autor. Nada foi publicado. Este roteiro leva ao deploy com os mocks e o tempo real funcionando.

## O que já está pronto

- `vercel.json`: framework `vite`, `npm ci`, `npm run build` (já usa `VITE_MOCKS=on` via `cross-env`), saída `dist`, rewrite SPA `/(.*)` para `/index.html` e cabeçalhos do service worker.
- A Vercel serve primeiro os arquivos reais do sistema de arquivos e só aplica o rewrite quando nada casa. Por isso `/assets/*`, `/mockServiceWorker.js`, `/nfts/*`, `/favicon.svg` e `/robots.txt` não são reescritos para o `index.html`; apenas rotas como `/cart`, `/nft/nft-001` e `/order/abc` caem no SPA (acesso direto e refresh funcionam).
- `/mockServiceWorker.js` recebe `Service-Worker-Allowed: /` e `Cache-Control: no-cache`; a Vercel o serve como JavaScript.
- Não há variável obrigatória: o build já liga os mocks. Se quiser explicitar, defina `VITE_MOCKS=on` e `VITE_HTTP_TIMEOUT_MS=10000` em Settings > Environment Variables (Production e Preview).

## Opção A: CLI

```bash
npm i -g vercel          # ou: npx vercel
vercel login             # abre o navegador
vercel link              # cria/associa o projeto (aceite os padrões: framework Vite)
vercel --prod            # build na Vercel e publica; imprime a URL pública
```

Antes, confira localmente o mesmo build: `npm run build && npm run preview` e abra `http://localhost:4173`.

## Opção B: importar pelo GitHub (depois que o repositório existir)

1. Em vercel.com/new, importe o repositório privado.
2. Branch de produção: `main` (ou a branch que receber o merge do PR). Framework: Vite; Install `npm ci`; Build `npm run build`; Output `dist` (já vêm do `vercel.json`).
3. Deploy. Cada push gera um Preview; o merge em `main` gera Production.

## Como validar o deploy

1. Abrir a URL pública: o catálogo carrega (48 NFTs, paginação 1 a 4).
2. Acesso direto e refresh: abrir diretamente `/nft/nft-001`, `/cart`, `/nft/inexistente` (deve mostrar a página 404 do app) e `/?scenario=empty`; recarregar com F5 em cada uma. Nenhuma pode devolver a página 404 da Vercel.
3. Service worker: em DevTools > Application > Service Workers, `mockServiceWorker.js` ativo e controlando a página; em Network, `GET /mockServiceWorker.js` com `content-type: text/javascript`. `window.__mock` deve existir no console.
4. Mocks: entrar como `ana@example.com` / `Senha@123`; as chamadas `/api/*` aparecem "(from service worker)" no Network.
5. Compra: adicionar um item, aplicar `WELCOME10`, finalizar e ver o recibo.
6. Tempo real: logado como Ana, com um item no carrinho, rodar `__mock.changeNft('nft-001', { priceEth: '3.00' })` e ver o aviso e o resumo atualizado; `__mock.dropSocket()` mostra "Reconectando…" e volta sozinho.
7. Falhas: `/?scenario=flaky&reset=1`, `/?scenario=session-expired&reset=1` etc. (tabela no README).
8. Primeira visita: o service worker só controla a página depois de registrado; o app espera o registro (`await startMocks()`) antes de renderizar, então não é preciso recarregar.

## Cuidados

- O estado dos mocks vive no `localStorage` do navegador de cada visitante (cada avaliador tem um banco próprio). `?reset=1` restaura.
- O avaliador deve usar a URL final de Production; anote-a em `REVIEW.md` e no PR.
- A versão publicada deve ser o mesmo commit entregue (`solucao` depois do merge em `main`).
- Alternativas aceitas pelo enunciado: Netlify (`_redirects` com `/* /index.html 200`) e Cloudflare Pages; exigem o mesmo build e o mesmo rewrite, e a configuração de cabeçalhos do service worker seria refeita no formato da plataforma.
