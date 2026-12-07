# Auditoria Lighthouse

Reproduzir: `npm ci && npm run lighthouse` (cerca de 2,5 min). O script faz `npm run build` (mocks ligados), sobe
`vite preview` na porta 4174 (PID próprio, encerrado ao final), abre um Chrome novo e sem cache a cada medição e
audita `/?reset=1` e `/nft/nft-001?reset=1` em mobile (emulação padrão: Moto G Power, 4G lenta, CPU 4x) e desktop
(preset oficial), 3 vezes cada, no cenário `default` e com a latência normal do mock.

- Configuração versionada: `lighthouse.config.mjs` (páginas, categorias, metas, flags do Chrome, porta).
- Saída em `reports/`: `<pagina>-<perfil>-<n>.html|json`, `summary.json` e `SUMMARY.md` (medianas, metas, versões,
  ambiente, condições). `baseline/` guarda o resumo ANTES das otimizações.
- Opções: `--pages=home,detail --profiles=mobile,desktop --runs=3 --skip-build --out=<pasta> --strict`.
- `CHROME_PATH` força um Chrome específico; senão o `chrome-launcher` usa o instalado.
- A nota do Lighthouse varia entre máquinas; os valores abaixo são deste ambiente (ver `reports/SUMMARY.md`).

## Antes e depois (medianas de 3 medições)
| Página / perfil | Perf | A11y | BP | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Início mobile, antes | 96 | 100 | 100 | 92 | 778 ms | 0,021 | 214 ms |
| Início mobile, depois | 98 | 100 | 100 | 100 | 778 ms | 0,021 | 179 ms |
| Início desktop, antes | 99 | 100 | 100 | 92 | 837 ms | 0,003 | 2 ms |
| Início desktop, depois | 99 | 100 | 100 | 100 | 829 ms | 0,003 | 2 ms |
| Detalhe mobile, antes | 92 | 100 | 100 | 92 | 3018 ms | 0 | 164 ms |
| Detalhe mobile, depois | 92 | 100 | 100 | 100 | 3019 ms | 0 | 164 ms |
| Detalhe desktop, antes | 96 | 100 | 100 | 92 | 713 ms | 0,123 | 0 ms |
| Detalhe desktop, depois | 100 | 100 | 100 | 100 | 707 ms | 0 | 0 ms |

Todas as metas foram atingidas nas 4 combinações.

## Mudanças guiadas pela auditoria
- SEO 92 -> 100: `public/robots.txt` (auditoria `robots-txt` falhava).
- CLS do Detalhe desktop 0,123 -> 0: o esqueleto era mais curto que o conteúdo e o rodapé (visível na dobra) era
  empurrado; o esqueleto agora reserva `min-h-dvh`.
- `fetchpriority="high"` na imagem principal do Detalhe (candidata a LCP).
- Tentativas descartadas, pois pioraram a nota medida: (a) `React.lazy` nas rotas fora de Início/Detalhe (Detalhe
  mobile 92 -> 88; o split cria mais requisições encadeadas no perfil 4G simulado); (b) `modulepreload` dos chunks
  do App/mocks no HTML (Detalhe mobile 83, concorrência por 1,6 Mbps).

## O que ainda não é "bom" e por quê (honesto)
- Detalhe mobile: LCP 3,0 s (acima dos 2,5 s do limiar "bom"), embora Performance = 92. Em `lcp-breakdown-insight`,
  quase todo o tempo é "atraso no carregamento do recurso" (~0,5 s medido, ~3 s simulado): a imagem do NFT só é
  descoberta depois da resposta de `/api/nfts/nft-001` (mock com latência real), que só começa depois de baixar
  e executar ~330 KB gzip de JS (inclui o MSW, ~140 KB gzip, obrigatório pois os mocks estão ativos como na
  demonstração) numa rede simulada de 1,6 Mbps com 150 ms de RTT. Pré-carregar a imagem exigiria um dado fixo
  fora da API (decisão 84).
- Início mobile: TBT 179 ms (nota 88 na métrica; ~150-230 ms entre execuções), por avaliar o bundle do App + MSW
  com CPU 4x mais lenta.
- Resíduos informativos (não pontuam): `unused-javascript` (código do MSW/rotas não usadas na tela), `bf-cache`
  (service worker do MSW impede o cache de avanço e retorno), `valid-source-maps` (sem source maps em produção).
