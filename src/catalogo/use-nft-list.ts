import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getNftFacets, listNfts } from '@/api/endpoints'
import { queryKeys } from '@/lib/query-keys'
import { listQueryKey, sameListQuery, toListQuery, type CatalogoSearch } from './search'

/**
 * Listagem dos parâmetros atuais (ADR-0001 D2): `signal` repassado ao Axios, chave normalizada e
 * `keepPreviousData`. `data` só traz resposta cujo eco `query` bate com os parâmetros atuais;
 * `previous` é a grade anterior mantida durante a troca.
 */
export function useNftList(search: CatalogoSearch) {
  const params = toListQuery(search)
  const query = useQuery({
    queryKey: listQueryKey(search),
    queryFn: ({ signal }) => listNfts(params, { signal }),
    placeholderData: keepPreviousData,
  })
  const current = query.data && !query.isPlaceholderData && sameListQuery(query.data.query, params) ? query.data : undefined
  const previous = query.isPlaceholderData ? query.data : undefined
  return {
    data: current,
    previous,
    error: query.isError && !current ? query.error : null,
    isLoading: !current && !previous && !query.isError,
    isUpdating: query.isFetching && Boolean(current ?? previous),
    refetch: () => void query.refetch(),
  }
}

/** Facetas dos filtros; a falha não bloqueia a listagem (os grupos somem). */
export function useNftFacets() {
  return useQuery({
    queryKey: queryKeys.nfts.facets(),
    queryFn: ({ signal }) => getNftFacets({ signal }),
    staleTime: 5 * 60_000,
  })
}
