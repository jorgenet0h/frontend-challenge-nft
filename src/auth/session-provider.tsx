import { useEffect, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getSession } from '@/api/endpoints'
import { sessionStore } from '@/api/session-store'
import { attachSessionSync } from './session-effects'

/**
 * Liga a limpeza de cache/realtime às mudanças de sessão e restaura a sessão após refresh
 * (getSession valida o token guardado; se expirou, o interceptor já chama sessionStore.expire).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  useEffect(() => {
    const detach = attachSessionSync(queryClient)
    const controller = new AbortController()
    if (sessionStore.getToken()) {
      getSession({ signal: controller.signal })
        .then((info) => sessionStore.updateUser(info.user))
        .catch(() => {
          /* sessão inválida: o interceptor trata; falha de rede mantém a sessão local */
        })
    }
    return () => {
      controller.abort()
      detach()
    }
  }, [queryClient])

  return children
}
