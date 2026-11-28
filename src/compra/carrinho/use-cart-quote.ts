import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getQuote } from '@/api/endpoints'
import { useCurrentUser } from '@/api/session-store'
import type { CartItem, Network, QuoteInput } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'

/** Rede da cotação do carrinho: o frame não tem seletor; a escolha de rede é do pagamento. */
export const CART_NETWORK = 'ethereum' as const

/**
 * Cotação do carrinho (`POST /quote`): ÚNICA fonte de subtotal, desconto, taxa e total.
 * Visitante envia os itens (e o cupom local) no corpo; autenticado envia os itens do servidor.
 * Chave `['quote', userId|'guest', input]`; `keepPreviousData` evita piscar o resumo a cada mudança.
 */
export function useCartQuote(items: CartItem[], couponCode: string | null, network: Network = CART_NETWORK) {
  const user = useCurrentUser()
  const input: QuoteInput = { items, couponCode, network }
  return useQuery({
    queryKey: queryKeys.quote(user?.id ?? null, input),
    queryFn: ({ signal }) => getQuote(input, { signal }),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
  })
}
