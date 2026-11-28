// Aplicação dos eventos do servidor no cache do TanStack Query e observação das versões vistas via REST.
// Nada aqui "simula" evento: as funções só recebem o que o socket.io-client entregou (após o EventGate).
import type { Query, QueryClient } from '@tanstack/react-query'
import type { Nft, NftListResponse, NftUpdatedEvent, Quote, QuoteInput } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'
import type { EventGate } from './event-gate'

export interface NftChange {
  /** Nome para exibir nos avisos (cache de detalhe/lista/cotação) ou o id do NFT. */
  name: string
  /** O NFT está numa cotação (carrinho/checkout) em uso agora. */
  inCart: boolean
  /** O detalhe do NFT está aberto agora. */
  viewing: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function quoteHasNft(queryKey: readonly unknown[], nftId: string): boolean {
  const input = queryKey[2] as QuoteInput | undefined
  return Boolean(input?.items?.some((item) => item.nftId === nftId))
}

/** Mesmo formato do nome nas cotações e nos cards: "Emerald Ape #042". */
function displayName(nft: Nft | undefined): string | undefined {
  return nft ? `${nft.name} #${String(nft.number).padStart(3, '0')}` : undefined
}

function patchNft(nft: Nft, event: NftUpdatedEvent): Nft {
  if (nft.id !== event.data.nftId || event.version <= nft.version) return nft
  return {
    ...nft,
    priceEth: event.data.priceEth,
    oldPriceEth: event.data.oldPriceEth,
    version: event.version,
    editions: nft.editions.map((edition) => {
      const next = event.data.editions.find((e) => e.editionId === edition.id)
      return next ? { ...edition, available: next.available } : edition
    }),
  }
}

/**
 * `nft.updated`: atualiza listas e detalhe no cache, e invalida (REST) essas consultas e as cotações
 * que contêm o NFT, para que o resumo do carrinho/checkout seja recalculado pela API.
 */
export function applyNftUpdated(queryClient: QueryClient, event: NftUpdatedEvent): NftChange {
  const { nftId } = event.data
  const detailKey = queryKeys.nfts.detail(nftId)
  const cache = queryClient.getQueryCache()

  const quotes = cache.findAll({ queryKey: ['quote'], predicate: (q) => quoteHasNft(q.queryKey, nftId) })
  const quoted = quotes
    .map((q) => (q.state.data as Quote | undefined)?.items.find((item) => item.nftId === nftId)?.name)
    .find(Boolean)
  const cached = queryClient.getQueryData<Nft>(detailKey)
  const fromList = queryClient
    .getQueriesData<NftListResponse>({ queryKey: ['nfts', 'list'] })
    .flatMap(([, data]) => data?.items ?? [])
    .find((n) => n.id === nftId)

  const change: NftChange = {
    name: quoted ?? displayName(cached ?? fromList) ?? nftId,
    inCart: quotes.some((q) => q.getObserversCount() > 0),
    viewing: (cache.find({ queryKey: detailKey })?.getObserversCount() ?? 0) > 0,
  }

  queryClient.setQueriesData<NftListResponse>({ queryKey: ['nfts', 'list'] }, (data) =>
    data ? { ...data, items: data.items.map((nft) => patchNft(nft, event)) } : data,
  )
  queryClient.setQueryData<Nft>(detailKey, (nft) => (nft ? patchNft(nft, event) : nft))

  void queryClient.invalidateQueries({ queryKey: ['nfts', 'list'] })
  void queryClient.invalidateQueries({ queryKey: detailKey })
  void queryClient.invalidateQueries({ queryKey: ['quote'], predicate: (q) => quoteHasNft(q.queryKey, nftId) })
  return change
}

/** Reconciliação após reconexão: refaz por REST as consultas ATIVAS que o tempo real mantém. */
export function reconcileActiveQueries(queryClient: QueryClient) {
  const roots = ['nfts', 'cart', 'quote', 'orders', 'favorites']
  void queryClient.invalidateQueries({
    predicate: (q) => typeof q.queryKey[0] === 'string' && roots.includes(q.queryKey[0]),
    refetchType: 'active',
  })
}

/**
 * Observador de versões: sempre que uma resposta REST chega ao cache (listNfts, getNft, getOrder),
 * registra a versão do recurso no gate, para descartar eventos anteriores ao que a tela já mostra.
 */
export function observeVersions(gate: EventGate, query: Query) {
  const data: unknown = query.state.data
  const [root, second, , fourth] = query.queryKey
  if (!isRecord(data)) return
  if (root === 'nfts' && second === 'list' && Array.isArray(data.items)) {
    for (const item of data.items) {
      if (isRecord(item) && typeof item.id === 'string' && typeof item.version === 'number') gate.observe('nft', item.id, item.version)
    }
  } else if (root === 'nfts' && second === 'detail' && typeof data.id === 'string' && typeof data.version === 'number') {
    gate.observe('nft', data.id, data.version)
  } else if (root === 'orders' && fourth !== undefined && typeof data.id === 'string' && typeof data.version === 'number') {
    gate.observe('order', data.id, data.version)
  }
}
