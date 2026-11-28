import { useQuery } from '@tanstack/react-query'
import { getWallets } from '@/api/endpoints'
import { useCurrentUser } from '@/api/session-store'
import { queryKeys } from '@/lib/query-keys'

/** Carteiras do usuário da sessão; a mesma chave é usada pelo checkout. */
export function useWallets() {
  const user = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.wallets(user?.id ?? 'anon'),
    queryFn: ({ signal }) => getWallets({ signal }),
    enabled: Boolean(user),
  })
}
