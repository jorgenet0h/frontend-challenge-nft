# Lighthouse: medianas de 3 medições

Metas: Performance >= 90, Acessibilidade >= 95, Boas práticas >= 95, SEO >= 90.

| Página | Perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | TBT | FCP | SI | TTI |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Início | mobile | 96 | 100 | 100 | 92 | 778 ms | 0.021 | 214 ms | 778 ms | 854 ms | 3280 ms |
| Início | desktop | 99 | 100 | 100 | 92 | 837 ms | 0.003 | 2 ms | 536 ms | 536 ms | 839 ms |
| Detalhe do NFT | mobile | 92 | 100 | 100 | 92 | 3018 ms | 0.000 | 164 ms | 768 ms | 769 ms | 3067 ms |
| Detalhe do NFT | desktop | 96 | 100 | 100 | 92 | 713 ms | 0.123 | 0 ms | 220 ms | 263 ms | 713 ms |

## Medições individuais (Perf / A11y / BP / SEO)

| Página | Perfil | Execução | Notas | LCP | CLS | TBT |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Início | mobile | 1 | 96 / 100 / 100 / 92 | 794 ms | 0.021 | 214 ms |
| Início | mobile | 2 | 99 / 100 / 100 / 92 | 776 ms | 0.037 | 135 ms |
| Início | mobile | 3 | 96 / 100 / 100 / 92 | 778 ms | 0.021 | 242 ms |
| Início | desktop | 1 | 99 / 100 / 100 / 92 | 837 ms | 0.003 | 2 ms |
| Início | desktop | 2 | 99 / 100 / 100 / 92 | 825 ms | 0.003 | 2 ms |
| Início | desktop | 3 | 99 / 100 / 100 / 92 | 845 ms | 0.003 | 3 ms |
| Detalhe do NFT | mobile | 1 | 91 / 100 / 100 / 92 | 3018 ms | 0.000 | 198 ms |
| Detalhe do NFT | mobile | 2 | 92 / 100 / 100 / 92 | 3016 ms | 0.000 | 163 ms |
| Detalhe do NFT | mobile | 3 | 92 / 100 / 100 / 92 | 3019 ms | 0.000 | 164 ms |
| Detalhe do NFT | desktop | 1 | 96 / 100 / 100 / 92 | 713 ms | 0.123 | 0 ms |
| Detalhe do NFT | desktop | 2 | 96 / 100 / 100 / 92 | 717 ms | 0.123 | 0 ms |
| Detalhe do NFT | desktop | 3 | 96 / 100 / 100 / 92 | 704 ms | 0.123 | 0 ms |

## Ambiente e condições

- Gerado em: 2026-11-28T18:21:16.924Z
- Lighthouse: 13.6.0 (pacote ^13.6.0); chrome-launcher ^1.2.3
- Navegador: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36 (Chrome do sistema (chrome-launcher))
- Node: v24.19.0
- SO: Windows_NT 10.0.19045 (win32 x64)
- CPU: Intel(R) Core(TM) i5-4590 CPU @ 3.30GHz x4; RAM aproximada: 16 GB
- Build: npm run build (VITE_MOCKS=on), servido por vite preview
- Cenário: default (?reset=1), latência normal do mock
- Throttling: simulado (padrão Lighthouse): mobile = 4G lenta + CPU 4x; desktop = preset desktop
- Execução: headless, perfil novo a cada medição
- Agregação: mediana por categoria e por métrica
