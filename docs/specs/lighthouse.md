# Fatia 11: Auditoria Lighthouse

## Objetivo
Medir Performance, Acessibilidade, Boas práticas e SEO de Início (`/`) e Detalhe do NFT (`/nft/nft-001`), em
perfis mobile e desktop, sobre o build de produção com mocks ativos (`VITE_MOCKS=on`) e o cenário `default`,
com 3 medições por combinação e MEDIANA por categoria. Metas: Performance >= 90, Acessibilidade >= 95,
Boas práticas >= 95, SEO >= 90. Registrar LCP, CLS e TBT. Sem simplificações exclusivas para a nota
(latência real do mock, imagens, fontes e funcionalidades carregadas normalmente).

## Cenários (Gherkin)
```gherkin
Funcionalidade: Auditoria Lighthouse reprodutível
  Cenário: Rodar o gate
    Dado um checkout limpo com dependências instaladas
    Quando executo `npm run lighthouse`
    Então o script faz o build, sobe o preview em uma porta própria (4174) e o encerra ao final
    E audita `/` e `/nft/nft-001` em mobile e desktop, 3 vezes cada, com Chrome novo a cada medição
    E grava HTML e JSON de cada execução em lighthouse/reports/
    E grava summary.json e SUMMARY.md com medianas, metas, versões, ambiente e condições

  Cenário: Estado conhecido
    Dado que as páginas são abertas com `?reset=1` e o cenário default
    Então o banco do mock parte do seed e a latência é a normal (sem setLatencyScale(0))

  Cenário: Meta não atingida
    Quando uma mediana fica abaixo da meta
    Então SUMMARY.md a marca como "abaixo" e a causa é justificada na documentação

  Cenário: Execução parcial
    Quando passo `--pages=home --profiles=mobile --runs=1 --skip-build --out=.tmp/x`
    Então apenas essa combinação é medida (diagnóstico; o gate usa o padrão completo)
```

## Gate
`npm run lighthouse` (saída 0 mesmo abaixo da meta: a avaliação é o relatório; `--strict` falha se alguma meta
não for atingida).
