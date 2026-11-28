import { useQuery } from '@tanstack/react-query'
import { listNfts } from '@/api/endpoints'
import type { NftListParams } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'

/** Quantidade de NFTs em destaque no hero (um por "ponto" do indicador). */
export const DESTAQUES_COUNT = 3

const PARAMS: NftListParams = { tab: 'trending', sort: 'recent', page: 1, pageSize: DESTAQUES_COUNT }

/** Destaques = primeiros NFTs "Em alta" da API (dados reais, nada fictício na UI). */
export function useDestaques() {
  return useQuery({
    queryKey: queryKeys.nfts.list(PARAMS),
    queryFn: ({ signal }) => listNfts(PARAMS, { signal }),
    staleTime: 30_000,
  })
}
