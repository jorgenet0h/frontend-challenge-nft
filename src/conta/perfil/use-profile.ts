import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getProfile } from '@/api/endpoints'
import { sessionStore, useCurrentUser } from '@/api/session-store'
import type { User } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'

/** Perfil do usuário da sessão (chave com `userId`: nada vaza entre usuários). */
export function useProfile() {
  const user = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.profile(user?.id ?? 'anon'),
    queryFn: ({ signal }) => getProfile({ signal }),
    enabled: Boolean(user),
  })
}

/** Depois de uma mutação de perfil/avatar: grava no cache e na sessão (Header e demais telas). */
export function useApplyUser() {
  const queryClient = useQueryClient()
  return (user: User) => {
    queryClient.setQueryData(queryKeys.profile(user.id), user)
    sessionStore.updateUser(user)
  }
}
