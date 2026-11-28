import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { getOrder } from '@/api/endpoints'
import { useCurrentUser } from '@/api/session-store'
import type { Order, OrderUpdatedEvent } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'

/** Intervalo do polling leve enquanto o pedido está pendente. */
export const ORDER_POLL_MS = 1500

export const isTerminal = (order: Pick<Order, 'status'> | undefined): boolean =>
  order !== undefined && order.status !== 'pending'

/**
 * Pedido por id (`GET /orders/:id`). Enquanto `pending` repete a consulta (refetchInterval) e para
 * nos estados terminais. A fatia de tempo real chama `applyOrderUpdated` com `order.updated`.
 */
export function useOrder(orderId: string | null, pollMs: number = ORDER_POLL_MS) {
  const user = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.order(user?.id ?? 'anon', orderId ?? ''),
    queryFn: ({ signal }) => getOrder(orderId!, { signal }),
    enabled: Boolean(user && orderId),
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? pollMs : false),
    retry: false,
  })
}

/**
 * Aplica `order.updated` (tempo real) ao cache do pedido: atualiza status/versão sem apagar o
 * recibo e reconcilia por REST. Ignora versões antigas.
 */
export function applyOrderUpdated(queryClient: QueryClient, userId: string, event: OrderUpdatedEvent) {
  const key = queryKeys.order(userId, event.data.orderId)
  queryClient.setQueryData<Order>(key, (current) => {
    if (!current || event.version <= current.version) return current
    return { ...current, status: event.data.status, declineReason: event.data.declineReason, version: event.version }
  })
  void queryClient.invalidateQueries({ queryKey: key })
}

/** Efeitos de um pedido que chegou a estado terminal: carrinho, cotação e disponibilidade mudaram. */
export function useRefreshAfterSettlement() {
  const queryClient = useQueryClient()
  const user = useCurrentUser()
  return () => {
    if (user) void queryClient.invalidateQueries({ queryKey: queryKeys.cart(user.id) })
    void queryClient.invalidateQueries({ queryKey: ['quote'] })
    void queryClient.invalidateQueries({ queryKey: queryKeys.nfts.all })
  }
}
