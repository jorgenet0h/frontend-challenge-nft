// Efeitos de mudança de sessão: limpa o cache privado e desconecta o realtime.
import type { QueryClient } from '@tanstack/react-query'
import { sessionStore, type SessionState } from '@/api/session-store'
import { isPrivateKey } from '@/lib/query-keys'

/** Qualquer coisa com `disconnect()` (o handle de `connectRealtime`). */
export interface Disconnectable {
  disconnect: () => void
}

let realtime: Disconnectable | null = null

/**
 * Ponto de extensão para a fatia de tempo real: registre a conexão ativa (ou `null`).
 * Em logout, troca de usuário ou expiração ela é desconectada e esquecida.
 */
export function registerRealtimeConnection(connection: Disconnectable | null) {
  realtime = connection
}

function identity(state: SessionState) {
  return `${state.user?.id ?? ''}|${state.token ?? ''}`
}

export function clearPrivateCache(queryClient: QueryClient) {
  const predicate = (query: { queryKey: readonly unknown[] }) => isPrivateKey(query.queryKey)
  void queryClient.cancelQueries({ predicate })
  queryClient.removeQueries({ predicate })
}

/** Assina o sessionStore; devolve a função de cancelamento. */
export function attachSessionSync(queryClient: QueryClient): () => void {
  return sessionStore.subscribe((next, prev) => {
    if (identity(next) === identity(prev)) return // ex.: atualização de perfil
    clearPrivateCache(queryClient)
    const connection = realtime
    realtime = null
    connection?.disconnect()
  })
}
