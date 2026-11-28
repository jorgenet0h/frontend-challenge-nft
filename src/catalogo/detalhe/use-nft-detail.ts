import { useQuery } from '@tanstack/react-query'
import { getNft, listNfts } from '@/api/endpoints'
import { isApiError } from '@/api/errors'
import { queryKeys } from '@/lib/query-keys'

/** Detalhe do NFT (chave pública `['nfts','detail',id]`); 404 não é repetido. */
export function useNftDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.nfts.detail(id),
    queryFn: ({ signal }) => getNft(id, { signal }),
    retry: (count, error) => !(isApiError(error) && error.status === 404) && count < 1,
  })
}

/** Outros NFTs da mesma coleção ("Mais desta coleção"); falha não bloqueia a página. */
export function useCollectionNfts(collection: string | undefined, excludeId: string) {
  const params = { collection, pageSize: 6 } as const
  const query = useQuery({
    queryKey: queryKeys.nfts.list(params),
    queryFn: ({ signal }) => listNfts(params, { signal }),
    enabled: Boolean(collection),
  })
  return { ...query, items: (query.data?.items ?? []).filter((n) => n.id !== excludeId).slice(0, 5) }
}
