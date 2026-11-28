import { createOrder, getQuote, login } from '@/api/endpoints'
import { sessionStore } from '@/api/session-store'
import type { CreateOrderInput } from '@/domain/schemas'

export const ANA = { email: 'ana@example.com', password: 'Senha@123' }
export const BRUNO = { email: 'bruno@example.com', password: 'Senha@456' }

export async function loginAs(creds: { email: string; password: string }) {
  const session = await login(creds)
  sessionStore.setSession(session.token, session.user)
  return session
}

export const ITEMS = [
  { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 },
  { nftId: 'nft-002', editionId: 'ed-1-50', quantity: 1 },
]

export async function buildOrderInput(overrides: Partial<CreateOrderInput> = {}): Promise<CreateOrderInput> {
  const items = overrides.items ?? ITEMS
  const quote = await getQuote({ items, network: 'ethereum' })
  return {
    items,
    network: 'ethereum',
    walletId: 'wallet_ana_1',
    quoteId: quote.quoteId,
    collector: { name: 'Ana Souza', email: 'ana@example.com' },
    ...overrides,
  }
}

export async function placeOrder(key: string, overrides: Partial<CreateOrderInput> = {}) {
  return createOrder(await buildOrderInput(overrides), key)
}
