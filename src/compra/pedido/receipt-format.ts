import type { Network } from '@/domain/schemas'

export const NETWORK_NAMES: Record<Network, { chain: string; explorer: string }> = {
  ethereum: { chain: 'Ethereum', explorer: 'Etherscan' },
  polygon: { chain: 'Polygon', explorer: 'Polygonscan' },
  base: { chain: 'Base', explorer: 'Basescan' },
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export function formatReceiptDate(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`
}

export function shortHash(hash: string): string {
  return hash.length > 12 ? `${hash.slice(0, 6)}…${hash.slice(-4)}` : hash
}
