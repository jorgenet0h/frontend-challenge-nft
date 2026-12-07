import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrentUser } from '@/api/session-store'
import { addFavorite, getFavorites, removeFavorite } from '@/api/endpoints'
import type { Favorites } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'

/** Favoritos do usuário autenticado (visitante não consulta nada). */
export function useFavorites() {
  const user = useCurrentUser()
  return useQuery({
    queryKey: queryKeys.favorites(user?.id ?? 'guest'),
    queryFn: ({ signal }) => getFavorites({ signal }),
    enabled: Boolean(user),
  })
}

interface ToggleVariables {
  nftId: string
  favorite: boolean
}

/**
 * Favoritar/desfavoritar com atualização otimista: `onMutate` grava no cache e guarda o estado
 * anterior, `onError` restaura e `onSettled` sincroniza com o servidor.
 */
export function useToggleFavorite() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const key = queryKeys.favorites(user?.id ?? 'guest')
  return useMutation({
    mutationFn: ({ nftId, favorite }: ToggleVariables) => (favorite ? addFavorite(nftId) : removeFavorite(nftId)),
    onMutate: async ({ nftId, favorite }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Favorites>(key)
      const ids = previous?.nftIds ?? []
      const nftIds = favorite ? (ids.includes(nftId) ? ids : [...ids, nftId]) : ids.filter((id) => id !== nftId)
      queryClient.setQueryData<Favorites>(key, { nftIds })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      // `previous` indefinido = ainda não havia lista no cache: descarta a otimista e refaz a consulta.
      if (context?.previous) queryClient.setQueryData(key, context.previous)
      else queryClient.removeQueries({ queryKey: key, exact: true })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
