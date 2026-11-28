// Fábrica de chaves do TanStack Query. Dados privados SEMPRE levam o userId na chave e a raiz
// listada em PRIVATE_ROOTS, para que logout/troca de usuário os remova do cache.
import type { NftListParams, QuoteInput } from '@/domain/schemas'

export const queryKeys = {
  // públicos
  nfts: {
    all: ['nfts'] as const,
    list: (params: NftListParams) => ['nfts', 'list', params] as const,
    detail: (id: string) => ['nfts', 'detail', id] as const,
    facets: () => ['nfts', 'facets'] as const,
  },
  // privados (por usuário)
  cart: (userId: string) => ['cart', userId] as const,
  favorites: (userId: string) => ['favorites', userId] as const,
  profile: (userId: string) => ['profile', userId] as const,
  wallets: (userId: string) => ['wallets', userId] as const,
  orders: (userId: string) => ['orders', userId] as const,
  order: (userId: string, orderId: string) => ['orders', userId, 'detail', orderId] as const,
  /** `userId` nulo = visitante (cotação do carrinho local). */
  quote: (userId: string | null, input: QuoteInput) => ['quote', userId ?? 'guest', input] as const,
}

export const PRIVATE_ROOTS: readonly string[] = ['cart', 'favorites', 'profile', 'wallets', 'orders', 'quote']

export function isPrivateKey(queryKey: readonly unknown[]): boolean {
  return typeof queryKey[0] === 'string' && PRIVATE_ROOTS.includes(queryKey[0])
}
