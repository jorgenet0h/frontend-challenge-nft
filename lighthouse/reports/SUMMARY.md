# Lighthouse: medianas de 3 medições

Metas: Performance >= 90, Acessibilidade >= 95, Boas práticas >= 95, SEO >= 90.

| Página | Perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | TBT | FCP | SI | TTI |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Início | mobile | 98 | 100 | 100 | 100 | 778 ms | 0.021 | 179 ms | 778 ms | 819 ms | 3275 ms |
| Início | desktop | 99 | 100 | 100 | 100 | 829 ms | 0.003 | 2 ms | 529 ms | 529 ms | 831 ms |
| Detalhe do NFT | mobile | 92 | 100 | 100 | 100 | 3019 ms | 0.000 | 164 ms | 769 ms | 788 ms | 3071 ms |
| Detalhe do NFT | desktop | 100 | 100 | 100 | 100 | 707 ms | 0.000 | 0 ms | 218 ms | 255 ms | 707 ms |

## Medições individuais (Perf / A11y / BP / SEO)

| Página | Perfil | Execução | Notas | LCP | CLS | TBT |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Início | mobile | 1 | 98 / 100 / 100 / 100 | 780 ms | 0.021 | 179 ms |
| Início | mobile | 2 | 99 / 100 / 100 / 100 | 778 ms | 0.021 | 136 ms |
| Início | mobile | 3 | 96 / 100 / 100 / 100 | 778 ms | 0.021 | 228 ms |
| Início | desktop | 1 | 99 / 100 / 100 / 100 | 829 ms | 0.003 | 2 ms |
| Início | desktop | 2 | 99 / 100 / 100 / 100 | 834 ms | 0.003 | 2 ms |
| Início | desktop | 3 | 99 / 100 / 100 / 100 | 826 ms | 0.003 | 2 ms |
| Detalhe do NFT | mobile | 1 | 92 / 100 / 100 / 100 | 3019 ms | 0.000 | 163 ms |
| Detalhe do NFT | mobile | 2 | 92 / 100 / 100 / 100 | 3018 ms | 0.000 | 164 ms |
| Detalhe do NFT | mobile | 3 | 92 / 100 / 100 / 100 | 3022 ms | 0.000 | 166 ms |
| Detalhe do NFT | desktop | 1 | 100 / 100 / 100 / 100 | 720 ms | 0.000 | 0 ms |
| Detalhe do NFT | desktop | 2 | 100 / 100 / 100 / 100 | 707 ms | 0.000 | 0 ms |
| Detalhe do NFT | desktop | 3 | 100 / 100 / 100 / 100 | 704 ms | 0.000 | 0 ms |

## Ambiente e condições

- Gerado em: 2026-11-28T18:30:45.810Z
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
