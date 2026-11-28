// Configuração versionada da auditoria (consumida por lighthouse/run.mjs).
// Throttling: padrão do Lighthouse (simulado). Mobile = emulação de Moto G Power + 4G lenta + CPU 4x;
// desktop = preset oficial (1350x940, 40 ms RTT, 10 Mbps, sem CPU slowdown).
export const baseUrlPort = 4174

export const pages = {
  home: { label: 'Início', path: '/?reset=1' },
  detail: { label: 'Detalhe do NFT', path: '/nft/nft-001?reset=1' },
}

export const categories = ['performance', 'accessibility', 'best-practices', 'seo']

export const targets = { performance: 90, accessibility: 95, 'best-practices': 95, seo: 90 }

export const chromeFlags = ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-extensions']

/** Flags comuns do Lighthouse (sem alterar throttling nem desligar recursos). */
export const settings = {
  onlyCategories: categories,
  output: ['json', 'html'],
  locale: 'pt-BR',
}

export const defaultRuns = 3
