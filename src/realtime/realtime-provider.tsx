import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/api/session-store'
import { registerRealtimeConnection } from '@/auth/session-effects'
import { useToast } from '@/components/ui/toast'
import { pushCartNotice } from '@/compra/carrinho/cart-notices'
import { applyOrderUpdated } from '@/compra/pedido/use-order'
import { queryKeys } from '@/lib/query-keys'
import { applyNftUpdated, observeVersions, reconcileActiveQueries } from './apply-events'
import { EventGate } from './event-gate'
import { connectRealtime } from './socket'

/**
 * Liga o Socket.IO enquanto há sessão (token + userId). Visitante não conecta (decisão 68).
 * Um efeito por identidade: logout, troca de usuário, expiração e unmount (inclusive StrictMode)
 * desconectam e liberam listeners; o gate nasce junto da conexão, então nada vaza entre usuários.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const { token, user } = useSession()
  const userId = user?.id ?? null
  const identity = token && userId ? `${userId}|${token}` : null
  // Identidade cuja conexão está caída (null = conectada ou sem conexão): derivar evita setState no efeito.
  const [offlineIdentity, setOfflineIdentity] = useState<string | null>(null)

  useEffect(() => {
    if (!token || !userId || !identity) return
    const gate = new EventGate()
    const cache = queryClient.getQueryCache()
    for (const query of cache.getAll()) observeVersions(gate, query)
    const unsubscribe = cache.subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'success') observeVersions(gate, event.query)
    })

    const connection = connectRealtime({
      token,
      userId,
      gate,
      onNftUpdated(event) {
        const change = applyNftUpdated(queryClient, event)
        if (change.inCart) {
          pushCartNotice(`O preço ou a disponibilidade de ${change.name} mudou. O resumo foi atualizado.`)
        } else if (change.viewing) {
          toast({
            title: 'Preço ou disponibilidade atualizados',
            description: `${change.name} mudou. Os dados da página foram atualizados.`,
          })
        }
      },
      onOrderUpdated(event) {
        applyOrderUpdated(queryClient, userId, event)
        if (event.data.status !== 'pending') {
          // Estado terminal: carrinho, cotação e disponibilidade mudaram.
          void queryClient.invalidateQueries({ queryKey: queryKeys.cart(userId) })
          void queryClient.invalidateQueries({ queryKey: ['quote'] })
          void queryClient.invalidateQueries({ queryKey: queryKeys.nfts.all })
        }
      },
      onReconnect: () => reconcileActiveQueries(queryClient),
      onConnectionChange: (connected) => setOfflineIdentity(connected ? null : identity),
    })
    registerRealtimeConnection(connection)

    return () => {
      unsubscribe()
      connection.disconnect()
      registerRealtimeConnection(null)
    }
  }, [queryClient, toast, token, userId, identity])

  const offline = identity !== null && offlineIdentity === identity
  return (
    <>
      {children}
      <div role="status" aria-label="Conexão em tempo real" className="pointer-events-none fixed bottom-4 left-4 z-50">
        {offline ? (
          <p className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-muted shadow-toast">Reconectando…</p>
        ) : null}
      </div>
    </>
  )
}
